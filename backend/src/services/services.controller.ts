import {
  Controller, Get, Post, Patch, Delete, Body, Param,
  Query, HttpCode, HttpStatus, ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { ServicesService } from './services.service';
import { CreateServiceDto } from './dto/create-service.dto';
import { UpdateServiceDto } from './dto/update-service.dto';
import { ListQueryDto } from '../common/dto/list-query.dto';
import { Public, Auth, ApiCommonErrors } from '../common/decorators';

@ApiTags('Services')
@ApiCommonErrors()
@Controller('services')
export class ServicesController {
  constructor(private readonly servicesService: ServicesService) {}

  @Public() @Get()
  @ApiOperation({ summary: 'List services (paginated, filterable, sortable)' })
  findAll(@Query() query: ListQueryDto) { return this.servicesService.findAll(query); }

  @Public() @Get(':id')
  @ApiOperation({ summary: 'Get service by ID' })
  findOne(@Param('id', ParseUUIDPipe) id: string) { return this.servicesService.findById(id); }

  @Auth('admin', 'editor') @Post() @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create service (admin/editor)' })
  create(@Body() dto: CreateServiceDto) { return this.servicesService.create(dto); }

  @Auth('admin', 'editor') @Patch(':id')
  @ApiOperation({ summary: 'Update service (admin/editor)' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateServiceDto) { return this.servicesService.update(id, dto); }

  @Auth('admin') @Delete(':id') @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete service (admin)' })
  remove(@Param('id', ParseUUIDPipe) id: string) { return this.servicesService.remove(id); }
}
