import type { CurrencyEnum } from '../enums/price';
import type { ProductKindEnum } from '../enums/product';
import type { PurchaseChannelEnum, StackStatusEnum } from '../enums/stack';
import type { TimeGranularityEnum } from '../enums/stat';
import type { WipStageEnum } from '../enums/wip';
import type { DateString, DateTimeString, Id, PageQuery, TimestampFields } from './common';

/**
 * 堆积记录：已购买的物品，不限于模型、工具，
 * 可包含各种日用品、五金等内容。
 *
 * 堆积与资料库不强绑定：
 * - 资料库中有对应产品时，通过 productId 建立关联，`itemDisplayName` 取产品名；
 * - 资料库中没有时，直接填写 `itemName` / `manufacturerName` 等自由信息，
 *   并可创建 DataSupplementRequest 一键申请补充资料，审核建库后自动回填绑定；
 * - 购买店铺同理：资料库有对应店铺时通过 shopId 关联，否则直接保存 shopName 自由文本。
 */
export type StackLiking = 1 | 2 | 3 | 4 | 5;

export interface Stack extends TimestampFields {
  id: Id;
  userId: Id;
  /** 关联的资料库产品 ID（不强绑定；资料库无对应产品时留空） */
  productId?: Id;
  /** 关联产品的种类（仅当关联资料库产品时返回，用于前端按模型/工具辅料筛选） */
  kind?: ProductKindEnum;
  /** 关联的资料库厂家 ID（不强绑定；不关联产品时可单独选厂家） */
  manufacturerId?: Id;
  /** 所属产品分类 ID（可选，关联 Theme 节点） */
  categoryId?: Id;
  /** 自由文本品名原值（未关联资料库产品时填写；关联产品后可为空） */
  itemName?: string;
  /** 后端派生展示名：优先取关联产品名，否则回退 `itemName` */
  itemDisplayName: string;
  /** 厂家 / 品牌名（未关联资料库厂家时为自由文本；展示可由后端回填） */
  manufacturerName?: string;
  /** 货号 / 型号（不强绑定；不关联产品时可直接输入） */
  modelNo?: string;
  /** 订单号 */
  orderNo?: string;
  /** 购买时间（时间，格式 `YYYY-MM-DD HH:mm:ss`） */
  purchasedAt?: DateTimeString;
  /** 购买价格 */
  purchasePrice?: number;
  currency: CurrencyEnum;
  /** 发货时间（时间，格式 `YYYY-MM-DD HH:mm:ss`） */
  shippedAt?: DateTimeString;
  /** 收货时间（时间，格式 `YYYY-MM-DD HH:mm:ss`） */
  receivedAt?: DateTimeString;
  /** 快递公司 */
  expressCompany?: string;
  /** 快递单号 */
  trackingNo?: string;
  /** 购买店铺：关联的资料库店铺 ID（不强绑定；资料库无对应店铺时留空） */
  shopId?: Id;
  /** 购买店铺名（关联店铺时取店铺名，否则为自由文本） */
  shopName?: string;
  channel?: PurchaseChannelEnum;
  status: StackStatusEnum;
  /** 喜爱程度（1-5，星标评分） */
  likeness?: StackLiking;
  /** 完成进度（阶段，开工后填写，枚举同 WipStageEnum） */
  stage?: WipStageEnum;
  /** 关联的烂尾记录 ID（该堆积烂尾后对应 Wip） */
  wipId?: Id;
  /** 堆积位置 */
  location?: string;
  /** 备注 */
  notes?: string;
}

/**
 * 堆积查询参数。
 * `userId` 不传表示查询当前登录用户；`stage` / `onlyWithWip` / `onlyWithProduct` 为预留字段。
 */
export interface StackQuery extends PageQuery {
  userId?: Id;
  status?: StackStatusEnum;
  /** 按完成进度（阶段）筛选（预留） */
  stage?: WipStageEnum;
  /** 是否只查已关联烂尾的堆积（预留） */
  onlyWithWip?: boolean;
  /** 是否只查已关联资料库产品的堆积（预留） */
  onlyWithProduct?: boolean;
  /** 按购买日期过滤，格式 `YYYY-MM-DD` */
  startDate?: DateString;
  /** 按购买日期过滤，格式 `YYYY-MM-DD` */
  endDate?: DateString;
  /** 按自由文本品名筛选（预留） */
  itemName?: string;
  /** 按派生展示名筛选（预留） */
  itemDisplayName?: string;
  /** 按品名 / 展示名 / 厂家 / 货号模糊搜索 */
  keyword?: string;
}

/** 单段统计结果 */
export interface SpendingByPeriod {
  /** 时间段标识，如 2025-01 / 2025Q1 / 2025 */
  period: string;
  /** 花销合计（按统计目标币种换算后） */
  total: number;
  /** 笔数 */
  count: number;
}

/** 花销统计结果（预留；按汇率换算后统计的逻辑后续实现） */
export interface SpendingStats {
  /** 总花销（按统计目标币种换算后） */
  total: number;
  /** 统计目标币种 */
  currency: CurrencyEnum;
  /** 分时间段统计 */
  byPeriod: SpendingByPeriod[];
}

/** 花销统计查询参数（预留） */
export interface SpendingStatsQuery {
  /** 统计目标币种，默认人民币 */
  currency: CurrencyEnum;
  /** 统计粒度 */
  granularity: TimeGranularityEnum;
  /** 起始日期，格式 `YYYY-MM-DD` */
  startDate?: DateString;
  /** 结束日期，格式 `YYYY-MM-DD` */
  endDate?: DateString;
}
