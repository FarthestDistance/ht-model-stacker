import { Controller, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import { ProductSearchService, type ListProductsDto } from './product-search.service';

@Controller('products')
export class ProductSearchController {
  constructor(private readonly searchService: ProductSearchService) {}

  @Get()
  list(@Query() query: ListProductsDto) {
    return this.searchService.list(query);
  }

  /** 按名称模糊搜索已审核通过的产品，供前端远程搜索下拉使用 */
  @Get('search')
  search(@Query('keyword') keyword: string, @Query('pageSize') pageSize: string) {
    return this.searchService.search(keyword ?? '', Number(pageSize) || 20);
  }

  @Get(':id')
  getById(@Param('id', ParseIntPipe) id: number) {
    return this.searchService.getById(id);
  }
}
