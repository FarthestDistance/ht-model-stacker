import { Controller, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import { ManufacturerSearchService, type ListManufacturersDto } from './manufacturer-search.service';

@Controller('manufacturers')
export class ManufacturerSearchController {
  constructor(private readonly searchService: ManufacturerSearchService) {}

  @Get()
  list(@Query() query: ListManufacturersDto) {
    return this.searchService.list(query);
  }

  @Get('countries')
  countries() {
    return this.searchService.countries();
  }

  /** 按名称模糊搜索已审核通过的厂家，供前端远程搜索下拉使用 */
  @Get('search')
  search(@Query('keyword') keyword: string, @Query('pageSize') pageSize: string) {
    return this.searchService.search(keyword ?? '', Number(pageSize) || 20);
  }

  @Get(':id')
  getById(@Param('id', ParseIntPipe) id: number) {
    return this.searchService.getById(id);
  }
}
