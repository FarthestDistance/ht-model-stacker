import { SourceTypeEnum } from '../enums/common';
import type { ReviewStatusEnum } from '../enums/common';

/** 主键 ID（SQLite 自增整数） */
export type Id = number;

/** 日期字符串，Day.js 格式 `YYYY-MM-DD`，仅包含年月日 */
export type DateString = string;

/** 时间字符串，Day.js 格式 `YYYY-MM-DD HH:mm:ss`，包含年月日时分秒 */
export type DateTimeString = string;

/** 图片资源（原图 + 可选缩略图） */
export interface Image {
  /** 原图地址 */
  url: string;
  /** 缩略图地址（可由后端 / CDN 生成，未提供时留空） */
  thumbnailUrl?: string;
  /** 图片说明 */
  alt?: string;
}

/** 日期范围（用于筛选 / 统计） */
export interface TimeRange {
  /** 开始日期，格式 `YYYY-MM-DD` */
  start: DateString;
  /** 结束日期，格式 `YYYY-MM-DD` */
  end: DateString;
}

/** 分页查询参数 */
export interface PageQuery {
  page?: number;
  pageSize?: number;
}

/** 分页结果 */
export interface Pagination<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

/** 统一接口响应结构 */
export interface ApiResponse<T = unknown> {
  code: number;
  message: string;
  data: T;
}

/** 基础时间字段：均为时间，格式 `YYYY-MM-DD HH:mm:ss` */
export interface TimestampFields {
  createdAt: DateTimeString;
  updatedAt: DateTimeString;
}

/** 审核相关字段 */
export interface ReviewFields {
  /** 审核状态（有默认值，始终返回） */
  reviewStatus: ReviewStatusEnum;
  /** 审核时间，格式 `YYYY-MM-DD HH:mm:ss` */
  reviewDate?: DateTimeString;
  /** 审核人 ID */
  reviewerId?: Id;
  /** 审核备注 */
  reviewNote?: string;
}

/**
 * 数据来源，格式 `来源类型|备注`：
 * - `ORIGINAL`：无备注；
 * - `OFFICIAL` / `EXTERNAL`：备注为 URL，多个地址用半角逗号分隔；
 * - 备注中禁止出现 `|`。
 */
export type DataSource =
  | SourceTypeEnum.ORIGINAL
  | `${SourceTypeEnum.OFFICIAL}|${string}`
  | `${SourceTypeEnum.EXTERNAL}|${string}`;

/** 数据来源解析结果 */
export interface ParsedDataSource {
  type?: SourceTypeEnum;
  note?: string;
}

function isSourceType(value: string): value is SourceTypeEnum {
  return (Object.values(SourceTypeEnum) as string[]).includes(value);
}

/** 解析数据来源字符串；非法来源类型返回空对象 */
export function parseDataSource(value?: string): ParsedDataSource {
  if (!value) return {};
  const sep = value.indexOf('|');
  const rawType = sep === -1 ? value : value.substring(0, sep);
  if (!isSourceType(rawType)) return {};
  const note = sep === -1 ? undefined : value.substring(sep + 1) || undefined;
  if (rawType === SourceTypeEnum.ORIGINAL) return { type: rawType };
  return { type: rawType, note };
}

/** 构造数据来源字符串；备注中包含 `|` 时抛出错误 */
export function buildDataSource(type: SourceTypeEnum, note?: string): DataSource {
  if (type === SourceTypeEnum.ORIGINAL) return SourceTypeEnum.ORIGINAL;
  if (note?.includes('|')) {
    throw new Error('数据来源备注禁止包含 |');
  }
  return `${type}|${note ?? ''}` as DataSource;
}
