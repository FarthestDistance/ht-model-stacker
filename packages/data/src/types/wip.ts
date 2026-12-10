import type { WipStageEnum, WipStatusEnum } from '../enums/wip';
import type { DateString, Id, Image, PageQuery, TimestampFields } from './common';

/**
 * 烂尾记录（开封但未完成）。
 * 类型先于实现：服务端 Wip 模块与 schema 尚未同步，以下结构为预留。
 */
export interface Wip extends TimestampFields {
  id: Id;
  userId: Id;
  /** 来源堆积 ID（必填，Wip 由某条堆积转为烂尾） */
  stackId: Id;
  /** 关联的资料库产品 ID（不强绑定；未关联时为自由文本物品） */
  productId?: Id;
  /** 未关联资料库产品时的自由文本品名（可由来源堆积派生） */
  itemName?: string;
  /** 未关联资料库厂家时的自由文本厂家名（可由来源堆积派生） */
  manufacturerName?: string;
  /** 开工日期，格式 `YYYY-MM-DD` */
  startedAt: DateString;
  /** 完工日期，格式 `YYYY-MM-DD`（最终完成时填写） */
  finishedAt?: DateString;
  /** 制作阶段（进度量化困难，用阶段表达当前进度） */
  stage: WipStageEnum;
  /** 烂尾照片 */
  photos: Image[];
  status: WipStatusEnum;
  notes?: string;
}

/** 烂尾查询参数（预留） */
export interface WipQuery extends PageQuery {
  /** 不传表示查询当前登录用户 */
  userId?: Id;
  /** 按来源堆积筛选 */
  stackId?: Id;
  status?: WipStatusEnum;
  /** 按制作阶段筛选 */
  stage?: WipStageEnum;
  /** 是否只查已完工记录 */
  onlyFinished?: boolean;
}
