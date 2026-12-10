import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
  CommonStatusEnum, ModelTypeEnum, ProductKindEnum, ProductRelationTypeEnum,
  ProductStatusEnum, ReviewStatusEnum, ToolTypeEnum,
  type Image, type Pagination, type ProductCatalogDetail, type ProductCatalogItem, type ProductCatalogQuery,
} from '@model-stacker/data';
import type { Prisma } from '@prisma/client';
import { formatDateTime } from '../common/date';
import { parsePage } from '../common/page-query';
import { PrismaService } from '../prisma/prisma.service';

/** 简单的搜索结果项（仅含 id 和 name，供前端下拉使用） */
interface SearchItem {
  id: number;
  name: string;
  modelNo?: string | null;
}

type FilterKey = 'kinds' | 'statuses' | 'manufacturerIds' | 'modelTypes' | 'toolTypes';
type QueryValues = string | string[] | undefined;
export type ListProductsDto = Omit<ProductCatalogQuery, FilterKey> & Partial<Record<FilterKey, QueryValues>>;

const approved = ReviewStatusEnum.APPROVED;
const productListSelect = {
  id: true, name: true, officialName: true, modelNo: true, kind: true, status: true,
  modelTypes: true, toolType: true, scale: true,
  manufacturer: { select: { name: true, reviewStatus: true } },
} satisfies Prisma.ProductSelect;

function values(value: QueryValues): string[] {
  return [value ?? []].flat().filter(Boolean);
}

function enumFilter(value: QueryValues, allowed: readonly string[], label: string): string[] {
  const selected = values(value);
  if (selected.some((entry) => !allowed.includes(entry))) throw new BadRequestException(`${label}无效`);
  return selected;
}

function readArray(value: string | null): unknown[] {
  try {
    const decoded: unknown = JSON.parse(value ?? '[]');
    return Array.isArray(decoded) ? decoded : [];
  } catch {
    return [];
  }
}

function readStrings(value: string | null): string[] {
  return readArray(value).filter((entry): entry is string => typeof entry === 'string');
}

function isWebUrl(value: unknown): value is string {
  return typeof value === 'string' && URL.canParse(value) && ['http:', 'https:'].includes(new URL(value).protocol);
}

function readImages(value: string | null): Image[] {
  return readArray(value).flatMap((entry) => {
    if (typeof entry !== 'object' || !entry || !('url' in entry) || !isWebUrl(entry.url)) return [];
    return [{
      url: entry.url,
      thumbnailUrl: 'thumbnailUrl' in entry && isWebUrl(entry.thumbnailUrl) ? entry.thumbnailUrl : undefined,
      alt: 'alt' in entry && typeof entry.alt === 'string' ? entry.alt : undefined,
    }];
  });
}

function mapListItem(row: Prisma.ProductGetPayload<{ select: typeof productListSelect }>): ProductCatalogItem {
  return {
    id: row.id,
    name: row.name,
    officialName: row.officialName ?? undefined,
    modelNo: row.modelNo ?? undefined,
    manufacturerName: row.manufacturer.reviewStatus === approved ? row.manufacturer.name : undefined,
    kind: row.kind as ProductKindEnum,
    status: row.status as ProductStatusEnum,
    modelTypes: readStrings(row.modelTypes) as ModelTypeEnum[],
    toolType: (row.toolType ?? undefined) as ToolTypeEnum | undefined,
    scale: row.scale ?? undefined,
  };
}

@Injectable()
export class ProductSearchService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: ListProductsDto): Promise<Pagination<ProductCatalogItem>> {
    const { page, pageSize, skip } = parsePage(query);
    const kinds = enumFilter(query.kinds, Object.values(ProductKindEnum), '产品种类');
    const statuses = enumFilter(query.statuses, Object.values(ProductStatusEnum), '产品状态');
    const modelTypes = enumFilter(query.modelTypes, Object.values(ModelTypeEnum), '模型子类');
    const toolTypes = enumFilter(query.toolTypes, Object.values(ToolTypeEnum), '工具子类');
    const manufacturerIds = values(query.manufacturerIds).map(Number);
    if (manufacturerIds.some((id) => !Number.isSafeInteger(id) || id < 1)) {
      throw new BadRequestException('厂家 ID 无效');
    }

    const where: Prisma.ProductWhereInput = { reviewStatus: approved };
    if (kinds.length) where.kind = { in: kinds };
    if (statuses.length) where.status = { in: statuses };
    if (manufacturerIds.length) {
      where.manufacturer = { is: { id: { in: manufacturerIds }, reviewStatus: approved } };
    }
    const subtypes: Prisma.ProductWhereInput[] = modelTypes.map((type) => ({
      kind: ProductKindEnum.MODEL,
      modelTypes: { contains: JSON.stringify(type) },
    }));
    if (toolTypes.length) subtypes.push({ kind: ProductKindEnum.TOOL_SUPPLY, toolType: { in: toolTypes } });
    if (subtypes.length) where.AND = { OR: subtypes };

    const keyword = typeof query.keyword === 'string' ? query.keyword.trim() : '';
    if (keyword) {
      where.OR = [
        { name: { contains: keyword } },
        { officialName: { contains: keyword } },
        { modelNo: { contains: keyword } },
        { manufacturer: { is: { reviewStatus: approved, OR: [
          { name: { contains: keyword } }, { fullName: { contains: keyword } },
        ] } } },
      ];
    }

    const [rows, total] = await this.prisma.$transaction([
      this.prisma.product.findMany({
        where, skip, take: pageSize, select: productListSelect, orderBy: [{ name: 'asc' }, { id: 'asc' }],
      }),
      this.prisma.product.count({ where }),
    ]);
    return { items: rows.map(mapListItem), total, page, pageSize };
  }

  async getById(id: number): Promise<ProductCatalogDetail> {
    const [row, relations] = await this.prisma.$transaction([
      this.prisma.product.findUnique({
        where: { id, reviewStatus: approved },
        include: { manufacturer: productListSelect.manufacturer, theme: { select: { name: true, status: true } } },
      }),
      this.prisma.productRelation.findMany({
        where: {
          relationType: ProductRelationTypeEnum.COMPETITOR,
          OR: [{ productId: id }, { relatedProductId: id }],
          product: { reviewStatus: approved },
          relatedProduct: { reviewStatus: approved },
        },
        select: { product: { select: { id: true, name: true } }, relatedProduct: { select: { id: true, name: true } } },
        orderBy: { id: 'asc' },
      }),
    ]);
    if (!row) throw new NotFoundException('产品资料不存在');
    const competitors = new Map<number, { id: number; name: string }>();
    for (const relation of relations) {
      const competitor = relation.product.id === id ? relation.relatedProduct : relation.product;
      if (competitor.id !== id) competitors.set(competitor.id, competitor);
    }
    return {
      ...mapListItem(row),
      manufacturerId: row.manufacturerId,
      material: (row.material ?? undefined) as ProductCatalogDetail['material'],
      accessoryMaterials: readStrings(row.accessoryMaterials) as ProductCatalogDetail['accessoryMaterials'],
      year: row.year ?? undefined,
      releaseDate: row.releaseDate?.toISOString().slice(0, 10),
      description: row.description ?? undefined,
      manuals: readImages(row.manuals),
      photos: readImages(row.photos),
      tags: readStrings(row.tags),
      themeId: row.themeId ?? undefined,
      themeName: row.theme?.status === CommonStatusEnum.ACTIVE ? row.theme.name : undefined,
      dataSource: (row.dataSource ?? undefined) as ProductCatalogDetail['dataSource'],
      manualsSource: (row.manualsSource ?? undefined) as ProductCatalogDetail['manualsSource'],
      photosSource: (row.photosSource ?? undefined) as ProductCatalogDetail['photosSource'],
      dataUpdatedAt: formatDateTime(row.dataUpdatedAt),
      reviewStatus: approved,
      createdAt: formatDateTime(row.createdAt)!,
      updatedAt: formatDateTime(row.updatedAt)!,
      competitors: [...competitors.values()],
    };
  }

  /** 按名称模糊搜索已审核通过的产品（供前端远程搜索下拉使用） */
  async search(keyword: string, pageSize = 20): Promise<SearchItem[]> {
    const kw = keyword.trim();
    if (!kw) return [];
    return this.prisma.product.findMany({
      where: {
        reviewStatus: approved,
        name: { contains: kw },
      },
      select: { id: true, name: true, modelNo: true },
      take: pageSize,
    });
  }
}
