import {
  Controller, Get, Post, Patch, Delete, Body, Param,
  Query, HttpCode, HttpStatus, ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ListQueryDto } from '../common/dto/list-query.dto';
import { Public, Auth, ApiCommonErrors } from '../common/decorators';

@ApiTags('Products')
@ApiCommonErrors()
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Public() @Get()
  @ApiOperation({ summary: 'List products (paginated, filterable, sortable)' })
  findAll(@Query() query: ListQueryDto) {
    return this.productsService.findAll(query);
  }

  @Public() @Get('slug/:slug')
  @ApiOperation({ summary: 'Get product by unique slug' })
  findBySlug(@Param('slug') slug: string) {
    return this.productsService.findBySlug(slug);
  }

  @Public() @Get(':id')
  @ApiOperation({ summary: 'Get product by ID' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.productsService.findById(id);
  }

  @Auth('admin', 'editor') @Post() @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create product (admin/editor)' })
  create(@Body() dto: CreateProductDto) {
    return this.productsService.create(dto);
  }

  @Auth('admin', 'editor') @Patch(':id')
  @ApiOperation({ summary: 'Update product (admin/editor)' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateProductDto) {
    return this.productsService.update(id, dto);
  }

  @Auth('admin', 'editor') @Post(':id/publish') @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Publish a product (admin/editor)' })
  publish(@Param('id', ParseUUIDPipe) id: string) {
    return this.productsService.publish(id);
  }

  @Auth('admin', 'editor') @Post(':id/unpublish') @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Unpublish a product back to draft (admin/editor)' })
  unpublish(@Param('id', ParseUUIDPipe) id: string) {
    return this.productsService.unpublish(id);
  }

  @Auth('admin') @Delete(':id') @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete product (admin)' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.productsService.remove(id);
  }
}
