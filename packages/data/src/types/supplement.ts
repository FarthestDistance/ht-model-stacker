import type { ReviewStatusEnum } from '../enums/common';
import type { MaterialEnum, ModelScaleEnum, ProductKindEnum } from '../enums/product';
import type { SupplementTypeEnum } from '../enums/supplement';
import type { DataSource, DateString, Id, Image, PageQuery, ReviewFields, TimestampFields } from './common';

/**
 * 资料补充申请审核通过后，回填到来源堆积的结果。
 * 类型先于实现：补库审核 API 尚未开发，回填逻辑为预留。
 */
export interface DataSupplementBinding {
  /** 回填到来源堆积的产品 ID */
  stackProductId?: Id;
  /** 回填到来源堆积的厂家 ID */
  stackManufacturerId?: Id;
  /** 回填到来源堆积的展示名 */
  stackItemDisplayName?: string;
}

/**
 * 资料补充申请。
 *
 * 堆积与资料库不强绑定：当资料库中缺少对应的厂家 / 产品条目时，
 * 可一键提交补充申请；管理员审核并补充建库后，自动回填绑定到申请来源的堆积。
 */
export interface DataSupplementRequest extends TimestampFields, ReviewFields {
  id: Id;
  /** 申请人 ID */
  userId: Id;
  /** 来源堆积 ID（该申请由某个堆积发起） */
  stackId: Id;
  /** 申请类型：补充产品 / 补充厂家 */
  type: SupplementTypeEnum;
  /** 名称（产品名 / 厂家名） */
  name: string;
  /** 厂家名（type 为 PRODUCT 时补充，作为厂家匹配依据） */
  manufacturerName?: string;
  /** 申请补充的产品种类（type 为 PRODUCT 时填写） */
  kind?: ProductKindEnum;
  /** 货号 / 型号 */
  modelNo?: string;
  /** 所属产品分类节点 ID */
  themeId?: Id;
  /** 比例 */
  scale?: ModelScaleEnum | string;
  /** 主体材质 */
  material?: MaterialEnum;
  /** 发售日期，格式 `YYYY-MM-DD` */
  releaseDate?: DateString;
  /** 说明书图片 */
  manuals: Image[];
  /** 照片 */
  photos: Image[];
  dataSource?: DataSource;
  manualsSource?: DataSource;
  photosSource?: DataSource;
  /** 补充说明 / 备注 */
  note?: string;
  /** 审核通过并建库后回填：关联的资料库产品 ID */
  linkedProductId?: Id;
  /** 审核通过并建库后回填：关联的资料库厂家 ID */
  linkedManufacturerId?: Id;
  /** 审核通过后回填到来源堆积的结果（预留） */
  binding?: DataSupplementBinding;
}

/** 资料补充申请入参（`userId` 由鉴权推导，`stackId` 来自发起堆积） */
export interface DataSupplementRequestInput {
  stackId: Id;
  type: SupplementTypeEnum;
  name: string;
  manufacturerName?: string;
  kind?: ProductKindEnum;
  modelNo?: string;
  themeId?: Id;
  scale?: ModelScaleEnum | string;
  material?: MaterialEnum;
  /** 发售日期，格式 `YYYY-MM-DD` */
  releaseDate?: DateString;
  manuals?: Image[];
  photos?: Image[];
  dataSource?: DataSource;
  manualsSource?: DataSource;
  photosSource?: DataSource;
  note?: string;
}

/** 资料补充申请查询参数（预留） */
export interface DataSupplementRequestQuery extends PageQuery {
  /** 申请人 */
  userId?: Id;
  /** 按来源堆积筛选 */
  stackId?: Id;
  type?: SupplementTypeEnum;
  reviewStatus?: ReviewStatusEnum;
  /** 按名称 / 备注模糊搜索 */
  keyword?: string;
}
