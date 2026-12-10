import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { PermissionEnum } from '@model-stacker/data';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ManufacturerAdminService } from './manufacturer-admin.service';
import { ManufacturerSearchService, type ListManufacturersDto } from './manufacturer-search.service';

@Controller('admin/manufacturers')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(PermissionEnum.ADMIN)
export class ManufacturerAdminController {
  constructor(private readonly admin: ManufacturerAdminService, private readonly catalog: ManufacturerSearchService) {}

  @Get()
  list(@Query() query: ListManufacturersDto) {
    return this.catalog.list(query, false);
  }

  @Get(':id')
  getById(@Param('id', ParseIntPipe) id: number) {
    return this.admin.getById(id);
  }

  @Post()
  create(@Body() body: unknown) {
    return this.admin.create(body);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() body: unknown) {
    return this.admin.update(id, body);
  }

  @Delete(':id')
  delete(@Param('id', ParseIntPipe) id: number) {
    return this.admin.delete(id);
  }
}
