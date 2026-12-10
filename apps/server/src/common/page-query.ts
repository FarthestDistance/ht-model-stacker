import { BadRequestException } from '@nestjs/common';
import type { PageQuery } from '@model-stacker/data';

export function parsePage(query: PageQuery) {
  const page = Number(query.page ?? 1);
  const pageSize = Number(query.pageSize ?? 20);
  const skip = (page - 1) * pageSize;
  if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(skip) ||
      !Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) {
    throw new BadRequestException('页码须为正整数，每页条数须为 1～100');
  }
  return { page, pageSize, skip };
}
