import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CommonStatusEnum, ReviewStatusEnum, type DataSource, type Manufacturer, type ManufacturerQuery, type Pagination } from '@model-stacker/data';
import type { Manufacturer as ManufacturerRow, Prisma } from '@prisma/client';
import { formatDateTime } from '../common/date';
import { parsePage } from '../common/page-query';
import { PrismaService } from '../prisma/prisma.service';

/** 简单的搜索结果项（仅含 id 和 name，供前端下拉使用） */
interface SearchItem {
  id: number;
  name: string;
}

export interface ListManufacturersDto extends ManufacturerQuery {
  countries?: string | string[];
  statuses?: string | string[];
}

function queryValues(value: string | string[] | undefined): string[] {
  return [value ?? []].flat().filter((entry) => entry.trim().length > 0);
}

export function publicWebsite(value: string | null): string | undefined {
  if (!value || !URL.canParse(value)) return undefined;
  const url = new URL(value);
  return ['https:', 'http:'].includes(url.protocol) ? url.href : undefined;
}

export function mapManufacturer(row: ManufacturerRow): Manufacturer {
  return {
    id: row.id,
    name: row.name,
    fullName: row.fullName ?? undefined,
    country: row.country ?? undefined,
    website: publicWebsite(row.website),
    description: row.description ?? undefined,
    logoUrl: row.logoUrl ?? undefined,
    status: row.status as CommonStatusEnum,
    dataSource: (row.dataSource ?? undefined) as DataSource | undefined,
    dataUpdatedAt: formatDateTime(row.dataUpdatedAt),
    reviewStatus: row.reviewStatus as ReviewStatusEnum,
    createdAt: formatDateTime(row.createdAt)!,
    updatedAt: formatDateTime(row.updatedAt)!,
  };
}

@Injectable()
export class ManufacturerSearchService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: ListManufacturersDto, approvedOnly = true): Promise<Pagination<Manufacturer>> {
    const { page, pageSize, skip } = parsePage(query);

    const countries = queryValues(query.countries ?? query.country);
    const statuses = queryValues(query.statuses ?? query.status);
    if (statuses.some((status) => !Object.values(CommonStatusEnum).includes(status as CommonStatusEnum))) {
      throw new BadRequestException('厂家状态无效');
    }
    const keyword = typeof query.keyword === 'string' ? query.keyword.trim() : '';
    if (!approvedOnly && query.reviewStatus && !Object.values(ReviewStatusEnum).includes(query.reviewStatus)) {
      throw new BadRequestException('审核状态无效');
    }
    const where: Prisma.ManufacturerWhereInput = {
      reviewStatus: approvedOnly ? ReviewStatusEnum.APPROVED : query.reviewStatus || undefined,
    };
    if (countries.length) where.country = { in: countries };
    if (statuses.length) where.status = { in: statuses };
    if (keyword) {
      where.OR = [
        { name: { contains: keyword } },
        { fullName: { contains: keyword } },
        { country: { contains: keyword } },
        { description: { contains: keyword } },
      ];
    }

    const [rows, total] = await this.prisma.$transaction([
      this.prisma.manufacturer.findMany({ where, skip, take: pageSize, orderBy: { name: 'asc' } }),
      this.prisma.manufacturer.count({ where }),
    ]);
    return { items: rows.map(mapManufacturer), total, page, pageSize };
  }

  async getById(id: number): Promise<Manufacturer> {
    const row = await this.prisma.manufacturer.findUnique({ where: { id, reviewStatus: ReviewStatusEnum.APPROVED } });
    if (!row) throw new NotFoundException('厂家资料不存在');
    return mapManufacturer(row);
  }

  async countries(): Promise<string[]> {
    const rows = await this.prisma.manufacturer.groupBy({
      by: ['country'],
      where: { reviewStatus: ReviewStatusEnum.APPROVED, country: { not: null } },
      orderBy: { country: 'asc' },
    });
    return rows.flatMap(({ country }) => country?.trim() ? [country] : []);
  }

  /** 按名称模糊搜索已审核通过的厂家（供前端远程搜索下拉使用） */
  async search(keyword: string, pageSize = 20): Promise<SearchItem[]> {
    const kw = keyword.trim();
    if (!kw) return [];
    return this.prisma.manufacturer.findMany({
      where: {
        reviewStatus: ReviewStatusEnum.APPROVED,
        name: { contains: kw },
      },
      select: { id: true, name: true },
      take: pageSize,
    });
  }
}
