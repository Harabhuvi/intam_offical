import {
  Controller, Get, Post, Patch, Delete, Body, Param,
  Query, HttpCode, HttpStatus, ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { PagesService } from './pages.service';
import { CreatePageDto } from './dto/create-page.dto';
import { UpdatePageDto } from './dto/update-page.dto';
import { ListQueryDto } from '../common/dto/list-query.dto';
import { Public, Auth, ApiCommonErrors } from '../common/decorators';

@ApiTags('Pages')
@ApiCommonErrors()
@Controller('pages')
export class PagesController {
  constructor(private readonly pagesService: PagesService) {}

  @Public() @Get()
  @ApiOperation({ summary: 'List pages (paginated, projected, filterable, sortable)' })
  findAll(@Query() query: ListQueryDto) { return this.pagesService.findAll(query); }

  /** Must be before :id to avoid route shadowing */
  @Public() @Get('slug/:slug')
  @ApiOperation({ summary: 'Find page by unique slug' })
  findBySlug(@Param('slug') slug: string) { return this.pagesService.findBySlug(slug); }

  @Public() @Get(':id')
  @ApiOperation({ summary: 'Get full page by ID' })
  findOne(@Param('id', ParseUUIDPipe) id: string) { return this.pagesService.findById(id); }

  @Auth('admin', 'editor') @Post() @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create CMS page (admin/editor)' })
  create(@Body() dto: CreatePageDto) { return this.pagesService.create(dto); }

  @Auth('admin', 'editor') @Patch(':id')
  @ApiOperation({ summary: 'Update CMS page (admin/editor)' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdatePageDto) { return this.pagesService.update(id, dto); }

  @Auth('admin', 'editor') @Post(':id/publish') @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Publish CMS page (admin/editor)' })
  publish(@Param('id', ParseUUIDPipe) id: string) { return this.pagesService.publish(id); }

  @Auth('admin', 'editor') @Post(':id/unpublish') @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Unpublish CMS page back to draft (admin/editor)' })
  unpublish(@Param('id', ParseUUIDPipe) id: string) { return this.pagesService.unpublish(id); }

  @Auth('admin') @Delete(':id') @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete CMS page (admin)' })
  remove(@Param('id', ParseUUIDPipe) id: string) { return this.pagesService.remove(id); }
}
