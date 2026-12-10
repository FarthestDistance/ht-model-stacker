import type { CommonStatusEnum, ReviewStatusEnum } from '../enums/common';
import type { DataSource, DateTimeString, Id, PageQuery, ReviewFields, TimestampFields } from './common';

/** 产品厂家 / 品牌 */
export interface Manufacturer extends TimestampFields, ReviewFields {
  id: Id;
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
  status: CommonStatusEnum;
  /** 数据来源（格式：来源类型|备注） */
  dataSource?: DataSource;
  /** 数据更新时间（时间，格式 `YYYY-MM-DD HH:mm:ss`，用于展示资料是否过期） */
  dataUpdatedAt?: DateTimeString;
}

/** 厂家查询参数（部分筛选字段为预留） */
export interface ManufacturerQuery extends PageQuery {
  keyword?: string;
  country?: string;
  status?: CommonStatusEnum;
  reviewStatus?: ReviewStatusEnum;
}

/** 后台直接维护厂家。可选文本传 null 时清空对应字段。 */
export interface ManufacturerWriteInput {
  name: string;
  fullName?: string | null;
  country?: string | null;
  website?: string | null;
  description?: string | null;
  logoUrl?: string | null;
  status?: CommonStatusEnum;
}
