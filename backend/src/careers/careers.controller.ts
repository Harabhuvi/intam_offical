import {
  Controller, Get, Post, Patch, Delete, Body, Param,
  Query, HttpCode, HttpStatus, ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { Transform } from 'class-transformer';
import { CareersService } from './careers.service';
import type { JobType } from './career.entity';
import { CreateCareerDto } from './dto/create-career.dto';
import { UpdateCareerDto } from './dto/update-career.dto';
import { ListQueryDto } from '../common/dto/list-query.dto';
import { Public, Auth, ApiCommonErrors } from '../common/decorators';

export class ListCareersQueryDto extends ListQueryDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(80) department?: string;
  @ApiPropertyOptional({ enum: ['full-time', 'part-time', 'contract', 'remote'] })
  @IsOptional() @IsEnum(['full-time', 'part-time', 'contract', 'remote']) type?: JobType;
  @ApiPropertyOptional({ type: Boolean })
  @IsOptional()
  @Transform(({ value }) => (value === 'true' ? true : value === 'false' ? false : value))
  @IsBoolean() isRemote?: boolean;
}

@ApiTags('Careers')
@ApiCommonErrors()
@Controller('careers')
export class CareersController {
  constructor(private readonly careersService: CareersService) {}

  @Public() @Get()
  @ApiOperation({ summary: 'List career postings (paginated, filterable, sortable)' })
  findAll(@Query() query: ListCareersQueryDto) { return this.careersService.findAll(query); }

  @Public() @Get('open')
  @ApiOperation({ summary: 'List open career postings' })
  openPositions() { return this.careersService.findOpen(); }

  @Public() @Get(':id')
  @ApiOperation({ summary: 'Get career posting by ID' })
  findOne(@Param('id', ParseUUIDPipe) id: string) { return this.careersService.findById(id); }

  @Auth('admin', 'editor') @Post() @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create career posting (admin/editor)' })
  create(@Body() dto: CreateCareerDto) { return this.careersService.create(dto); }

  @Auth('admin', 'editor') @Patch(':id')
  @ApiOperation({ summary: 'Update career posting (admin/editor)' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateCareerDto) { return this.careersService.update(id, dto); }

  @Auth('admin', 'editor') @Post(':id/close') @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Close career posting (admin/editor)' })
  close(@Param('id', ParseUUIDPipe) id: string) { return this.careersService.closePosting(id); }

  @Auth('admin', 'editor') @Post(':id/reopen') @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reopen career posting (admin/editor)' })
  reopen(@Param('id', ParseUUIDPipe) id: string) { return this.careersService.reopenPosting(id); }

  @Auth('admin') @Delete(':id') @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete career posting (admin)' })
  remove(@Param('id', ParseUUIDPipe) id: string) { return this.careersService.remove(id); }
}
