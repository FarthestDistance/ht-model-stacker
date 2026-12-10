import type { DateString, DateTimeString } from '@model-stacker/data';

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function toDate(value: Date | string | null | undefined): Date | undefined {
  if (value == null || value === '') return undefined;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

/** 日期：Day.js 格式 `YYYY-MM-DD`，仅包含年月日 */
export function formatDate(value: Date | string | null | undefined): DateString | undefined {
  const date = toDate(value);
  if (!date) return undefined;
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** 时间：Day.js 格式 `YYYY-MM-DD HH:mm:ss`，包含年月日时分秒 */
export function formatDateTime(value: Date | string | null | undefined): DateTimeString | undefined {
  const date = toDate(value);
  if (!date) return undefined;
  return `${formatDate(date)} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}
