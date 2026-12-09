import type { CurrencyEnum, PriceSourceEnum } from '../enums/price';
import type { DateString, DateTimeString, Id, PageQuery, TimestampFields } from './common';

/** 产品价格记录（用于价格走向、历史最低价） */
export interface PriceRecord extends TimestampFields {
  id: Id;
  productId: Id;
  /** 价格 */
  price: number;
  currency: CurrencyEnum;
  source: PriceSourceEnum;
  /** 来源链接 */
  sourceUrl?: string;
  /** 记录时间（时间，格式 `YYYY-MM-DD HH:mm:ss`，价格对应的时间点） */
  recordedAt: DateTimeString;
  note?: string;
}

/** 价格记录查询参数（预留） */
export interface PriceRecordQuery extends PageQuery {
  productId?: Id;
  currency?: CurrencyEnum;
  source?: PriceSourceEnum;
  /** 按记录时间过滤（日期，格式 `YYYY-MM-DD`） */
  startDate?: DateString;
  endDate?: DateString;
}

/** 价格走向图上的单个数据点（按日期聚合） */
export interface PriceTrendPoint {
  /** 趋势点对应日期，格式 `YYYY-MM-DD` */
  recordedAt: DateString;
  price: number;
  currency: CurrencyEnum;
  source: PriceSourceEnum;
}

/**
 * 产品价格汇总。
 * 类型先于实现：价格模块尚未开发；`currency` 为统计 / 换算目标币种，
 * 按汇率换算后统计的逻辑后续再实现。
 */
export interface PriceSummary {
  /** 统计 / 换算目标币种 */
  currency: CurrencyEnum;
  /** 历史最低价 */
  lowest: PriceTrendPoint | null;
  /** 历史最高价 */
  highest: PriceTrendPoint | null;
  /** 最近一次价格 */
  latest: PriceTrendPoint | null;
  /** 趋势点列表 */
  trend: PriceTrendPoint[];
}

/** 价格汇总查询参数（预留；换算逻辑暂不实现） */
export interface PriceSummaryQuery {
  /** 统计目标币种，默认人民币 */
  currency: CurrencyEnum;
  /** 趋势起始日期，格式 `YYYY-MM-DD` */
  startDate?: DateString;
  /** 趋势结束日期，格式 `YYYY-MM-DD` */
  endDate?: DateString;
}
