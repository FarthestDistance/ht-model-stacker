import type { ReviewStatusEnum } from '../enums/common';
import type { MaterialEnum, ModelScaleEnum, ModelTypeEnum, ProductKindEnum, ToolTypeEnum } from '../enums/product';
import type { DataSource, DateString, Id, Image, PageQuery, ReviewFields, TimestampFields } from './common';

/**
 * 厂家提交（用户提交 / 管理员审核）。
 *
 * 方案B：用户提交的厂家资料先落在独立「提交箱」，管理员审核通过后
 * 合并进正式资料库，并回填 linkedManufacturerId。
 * 资料库数据可通过①后台直接维护、②用户提交经审核、③用户申请补充条目三种形式入库；
 * 与 DataSupplementRequest（堆积一键补库申请）不同，这里是完整的厂家资料条目。
 */
export interface ManufacturerSubmission extends TimestampFields, ReviewFields {
  id: Id;
  /** 提交人 ID（查询本人的提交数据时，按 userId 直接过滤） */
  userId: Id;
  /** 厂家 / 品牌简称 */
  name: string;
  /** 厂家全称 */
  fullName?: string;
  /** 国家 / 地区 */
  country?: string;
  /** 官网地址 */
  website?: string;
  /** 简介 */
  description?: string;
  /** Logo 图片地址 */
  logoUrl?: string;
  /** 数据来源（格式：来源类型|备注） */
  dataSource?: DataSource;
  /** 提交人补充说明 */
  note?: string;
  /** 审核通过并建库后回填：关联的正式厂家 ID */
  linkedManufacturerId?: Id;
}

/** 厂家提交查询参数 */
export interface ManufacturerSubmissionQuery extends PageQuery {
  /** 提交人 */
  userId?: Id;
  reviewStatus?: ReviewStatusEnum;
  /** 按名称 / 简介模糊搜索 */
  keyword?: string;
}

/** 厂家提交入参（用户填写内容） */
export type ManufacturerSubmissionInput = Pick<
  ManufacturerSubmission,
  'name' | 'fullName' | 'country' | 'website' | 'description' | 'logoUrl' | 'dataSource' | 'note'
>;

/**
 * 产品提交（用户提交 / 管理员审核）。
 *
 * 方案B：用户提交的产品资料先落在独立「提交箱」，管理员审核通过后
 * 合并进正式资料库。
 * 提交产品不强制关联已有厂家：有则填 manufacturerId，没有可填
 * manufacturerName 自由文本（审核建库 / 建厂家后回填关联）。
 */
export interface ProductSubmission extends TimestampFields, ReviewFields {
  id: Id;
  /** 提交人 ID */
  userId: Id;
  /** 关联的已有厂家 ID（可选，不强绑定） */
  manufacturerId?: Id;
  /** 厂家名（未关联已有厂家时填写，作为厂家匹配 / 新建依据） */
  manufacturerName?: string;
  /** 所属产品分类节点 ID（可选） */
  themeId?: Id;
  /** 产品名称 */
  name: string;
  /** 产品官方名称 */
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
  /** 说明书图片（与正式产品统一为 Image[]） */
  manuals: Image[];
  /** 照片（与正式产品统一为 Image[]） */
  photos: Image[];
  /** 产品分类树之外的标签（品牌、年代、竞品等） */
  tags: string[];
  dataSource?: DataSource;
  manualsSource?: DataSource;
  photosSource?: DataSource;
  /** 提交人补充说明 */
  note?: string;
  /** 审核通过并建库后回填：关联的正式产品 ID */
  linkedProductId?: Id;
  /** 审核通过并建库后回填：关联的正式厂家 ID */
  linkedManufacturerId?: Id;
}

/** 产品提交查询参数 */
export interface ProductSubmissionQuery extends PageQuery {
  /** 提交人 */
  userId?: Id;
  kind?: ProductKindEnum;
  manufacturerId?: Id;
  reviewStatus?: ReviewStatusEnum;
  /** 按名称 / 备注模糊搜索 */
  keyword?: string;
}

/** 产品提交入参（仅用户可填写内容，显式定义避免误带审核 / 回填字段） */
export interface ProductSubmissionInput {
  manufacturerId?: Id;
  manufacturerName?: string;
  themeId?: Id;
  name: string;
  officialName?: string;
  modelNo?: string;
  kind: ProductKindEnum;
  /** @deprecated 分类请使用 `themeId` */
  modelTypes?: ModelTypeEnum[];
  /** @deprecated 分类请使用 `themeId` */
  toolType?: ToolTypeEnum;
  material?: MaterialEnum;
  accessoryMaterials?: MaterialEnum[];
  scale?: ModelScaleEnum | string;
  year?: number;
  /** 发售日期，格式 `YYYY-MM-DD` */
  releaseDate?: DateString;
  description?: string;
  manuals?: Image[];
  photos?: Image[];
  tags?: string[];
  dataSource?: DataSource;
  manualsSource?: DataSource;
  photosSource?: DataSource;
  note?: string;
}
