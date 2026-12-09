import type { CurrencyEnum } from '../enums/price';
import type { TimeGranularityEnum } from '../enums/stat';
import type { DateString, Id, TimestampFields } from './common';

/** 堆积人用户 */
export interface User extends TimestampFields {
  id: Id;
  nickname: string;
  avatarUrl?: string;
  email?: string;
  /** 手机号 */
  phone?: string;
  /** QQ 号 */
  qq?: string;
  /** 微信号 */
  wechat?: string;
  /** 权限列表（JSON 字符串形式的权限数组，如 '["ADMIN"]'，供后续权限配置使用） */
  permissions: string;
}

/** 单个统计周期数据点（用于折线图；类型先于实现，统计 API 尚未开发） */
export interface UserStatsPoint {
  /** 周期标识：年度如 "2025"、季度如 "2025-Q3"、月度如 "2025-08" */
  period: string;
  /** 堆积数量 */
  stackCount: number;
  /** 烂尾数量 */
  wipCount: number;
  /** 累计花费（按统计目标币种换算后） */
  totalSpent: number;
  /** 统计目标币种 */
  currency: CurrencyEnum;
}

/** 用户信息 + 统计摘要（统计部分为预留） */
export interface UserProfile extends User {
  /** 堆积数量 */
  stackCount: number;
  /** 烂尾数量 */
  wipCount: number;
  /** 累计花费（按统计目标币种换算后） */
  totalSpent: number;
  /** 统计目标币种 */
  currency: CurrencyEnum;
  /** 按年度 / 季度 / 月度统计（用于折线图展示） */
  trendStats: UserStatsPoint[];
}

/** 用户统计查询参数（预留；换算逻辑暂不实现） */
export interface UserStatsQuery {
  /** 统计目标币种，默认人民币 */
  currency: CurrencyEnum;
  /** 统计粒度 */
  granularity: TimeGranularityEnum;
  /** 起始日期，格式 `YYYY-MM-DD` */
  startDate?: DateString;
  /** 结束日期，格式 `YYYY-MM-DD` */
  endDate?: DateString;
}
