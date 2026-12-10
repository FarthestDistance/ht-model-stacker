import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { CommonStatusEnum, ReviewStatusEnum, type ManufacturerWriteInput } from '@model-stacker/data';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { mapManufacturer, publicWebsite } from './manufacturer-search.service';

const textFields = ['fullName', 'country', 'description', 'website', 'logoUrl'] as const;

function manufacturerFields(body: unknown): Partial<ManufacturerWriteInput> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new BadRequestException('厂家资料格式无效');
  const input = body as Record<string, unknown>;
  const changes: Partial<ManufacturerWriteInput> = {};
  if (input.name !== undefined) {
    if (typeof input.name !== 'string' || !input.name.trim()) throw new BadRequestException('请输入厂家简称');
    changes.name = input.name.trim();
  }
  if (input.status !== undefined) {
    if (!Object.values(CommonStatusEnum).includes(input.status as CommonStatusEnum)) {
      throw new BadRequestException('厂家状态无效');
    }
    changes.status = input.status as CommonStatusEnum;
  }
  for (const field of textFields) {
    const value = input[field];
    if (value === undefined) continue;
    if (value !== null && typeof value !== 'string') throw new BadRequestException('厂家资料的文本字段格式无效');
    const text = value?.trim() || null;
    if (text && (field === 'website' || field === 'logoUrl') && !publicWebsite(text)) {
      throw new BadRequestException('官网和图标地址须使用 HTTP 或 HTTPS');
    }
    changes[field] = text;
  }
  return changes;
}

function handleWriteError(error: unknown): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') throw new ConflictException('已存在同名厂家');
    if (error.code === 'P2003') throw new ConflictException('该厂家仍有关联资料，无法删除');
    if (error.code === 'P2025') throw new NotFoundException('厂家资料不存在');
  }
  throw error;
}

@Injectable()
export class ManufacturerAdminService {
  constructor(private readonly prisma: PrismaService) {}

  async getById(id: number) {
    const row = await this.prisma.manufacturer.findUnique({ where: { id } });
    if (!row) throw new NotFoundException('厂家资料不存在');
    return mapManufacturer(row);
  }

  async create(body: unknown) {
    const { name, ...fields } = manufacturerFields(body);
    if (!name) throw new BadRequestException('请输入厂家简称');
    try {
      const row = await this.prisma.manufacturer.create({
        data: { ...fields, name, reviewStatus: ReviewStatusEnum.APPROVED, dataUpdatedAt: new Date() },
      });
      return mapManufacturer(row);
    } catch (error) {
      return handleWriteError(error);
    }
  }

  async update(id: number, body: unknown) {
    const fields = manufacturerFields(body);
    if (!Object.keys(fields).length) return this.getById(id);
    try {
      const row = await this.prisma.manufacturer.update({
        where: { id }, data: { ...fields, dataUpdatedAt: new Date() },
      });
      return mapManufacturer(row);
    } catch (error) {
      return handleWriteError(error);
    }
  }

  async delete(id: number) {
    try {
      await this.prisma.$transaction(async (tx) => {
        const row = await tx.manufacturer.findUnique({
          where: { id }, select: { _count: { select: { products: true, stacks: true, articles: true } } },
        });
        if (!row) throw new NotFoundException('厂家资料不存在');
        const [manufacturerSubmission, productSubmission, supplement] = await Promise.all([
          tx.manufacturerSubmission.findFirst({ where: { linkedManufacturerId: id }, select: { id: true } }),
          tx.productSubmission.findFirst({
            where: { OR: [{ manufacturerId: id }, { linkedManufacturerId: id }] }, select: { id: true },
          }),
          tx.dataSupplementRequest.findFirst({ where: { linkedManufacturerId: id }, select: { id: true } }),
        ]);
        if (Object.values(row._count).some((count) => count > 0) || manufacturerSubmission || productSubmission || supplement) {
          throw new ConflictException('该厂家仍有关联资料，无法删除');
        }
        await tx.manufacturer.delete({ where: { id } });
      });
      return { id };
    } catch (error) {
      return handleWriteError(error);
    }
  }
}
