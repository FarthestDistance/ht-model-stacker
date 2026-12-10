import type { ProductRelationTypeEnum } from '../enums/relation';
import type { ReviewStatusEnum } from '../enums/common';
import type { MaterialEnum, ModelScaleEnum, ModelTypeEnum, ProductKindEnum, ProductStatusEnum, ToolTypeEnum } from '../enums/product';
import type { DataSource, DateString, DateTimeString, Id, Image, PageQuery, ReviewFields, TimestampFields } from './common';

/** 资料库中的正式产品 */
export interface Product extends TimestampFields, ReviewFields {
  id: Id;
  /** 厂家 ID */
  manufacturerId: Id;
  /** 产品名称 */
  name: string;
  /** 产品官方名称（外盒 / 说明书上的标准原文，如进口模型的外语原名） */
  officialName?: string;
  /** 货号 / 型号 */
  modelNo?: string;
  /** 种类：模型 / 工具辅料 */
  kind: ProductKindEnum;
  /**
   * 模型子类标签（历史字段，分类信息已迁移到产品分类树 `themeId`）。
   * @deprecated 新数据不要再写入，分类请使用 `themeId`。
   */
  modelTypes: ModelTypeEnum[];
  /**
   * 工具辅料子类（历史字段，分类信息已迁移到产品分类树 `themeId`）。
   * @deprecated 新数据不要再写入，分类请使用 `themeId`。
   */
  toolType?: ToolTypeEnum;
  /** 主体材质 */
  material?: MaterialEnum;
  /** 配件（材质枚举数组） */
  accessoryMaterials: MaterialEnum[];
  /** 比例 */
  scale?: ModelScaleEnum | string;
  /** 发售年份 */
  year?: number;
  /** 发售日期，格式 `YYYY-MM-DD` */
  releaseDate?: DateString;
  /** 简介 */
  description?: string;
  /** 说明书图片地址列表 */
  manuals: Image[];
  /** 照片地址列表 */
  photos: Image[];
  /** 所属产品分类节点 ID（分类树见 Theme） */
  themeId?: Id;
  /** 产品分类树之外的标签（品牌、年代、竞品等检索维度） */
  tags: string[];
  status: ProductStatusEnum;
  /** 数据来源（格式：来源类型|备注） */
  dataSource?: DataSource;
  /** 说明书来源（格式：来源类型|备注，多个地址用半角逗号分隔） */
  manualsSource?: DataSource;
  /** 照片来源（格式：来源类型|备注，多个地址用半角逗号分隔） */
  photosSource?: DataSource;
  /** 数据更新时间（时间，格式 `YYYY-MM-DD HH:mm:ss`，用于展示资料是否过期） */
  dataUpdatedAt?: DateTimeString;
}

/** 产品查询参数（部分筛选字段为预留） */
export interface ProductQuery extends PageQuery {
  keyword?: string;
  kind?: ProductKindEnum;
  /** @deprecated 历史子类标签，新代码请按 `themeId` 筛选 */
  modelTypes?: ModelTypeEnum[];
  /** 按主体材质筛选 */
  material?: MaterialEnum;
  manufacturerId?: Id;
  /** 按产品分类节点筛选（预留；子树筛选后续再实现） */
  themeId?: Id;
  status?: ProductStatusEnum;
  reviewStatus?: ReviewStatusEnum;
  tags?: string[];
  year?: number;
}

/** 用户端资料库筛选，多个选项通过重复查询参数传递 */
export interface ProductCatalogQuery extends PageQuery {
  keyword?: string;
  kinds?: ProductKindEnum[];
  statuses?: ProductStatusEnum[];
  manufacturerIds?: Id[];
  modelTypes?: ModelTypeEnum[];
  toolTypes?: ToolTypeEnum[];
}

export interface ProductCatalogItem extends Pick<Product,
  'id' | 'name' | 'officialName' | 'modelNo' | 'kind' | 'status' | 'modelTypes' | 'toolType' | 'scale'
> {
  manufacturerName?: string;
}

export interface ProductCatalogDetail extends Product {
  manufacturerName?: string;
  themeName?: string;
  competitors: Pick<Product, 'id' | 'name'>[];
}

/** 产品关联（对应 Prisma `ProductRelation`，类型先于实现，API 尚未开发） */
export interface ProductRelation {
  id: Id;
  /** 关联起点产品 ID */
  productId: Id;
  /** 关联目标产品 ID */
  relatedProductId: Id;
  /** 关联类型 */
  relationType: ProductRelationTypeEnum;
  note?: string;
  /** 创建时间（时间，格式 `YYYY-MM-DD HH:mm:ss`；schema 无 updatedAt） */
  createdAt: DateTimeString;
}

/** 产品关联查询参数（预留） */
export interface ProductRelationQuery extends PageQuery {
  productId?: Id;
  relatedProductId?: Id;
  relationType?: ProductRelationTypeEnum;
}
