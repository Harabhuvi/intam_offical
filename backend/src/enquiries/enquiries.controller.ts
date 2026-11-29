import {
  Controller, Post, Get, Body, Param, Patch, Delete,
  HttpCode, HttpStatus, Query, Inject, ParseUUIDPipe,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { ENQUIRY_SERVICE } from './interfaces/enquiry-service.interface';
import type { IEnquiryManager } from './interfaces/enquiry-service.interface';
import { CreateEnquiryDto } from './dto/create-enquiry.dto';
import { ListQueryDto } from '../common/dto/list-query.dto';
import { Public, Auth, ApiCommonErrors } from '../common/decorators';

@ApiTags('Enquiries')
@ApiCommonErrors()
@Controller('enquiries')
export class EnquiriesController {
  constructor(@Inject(ENQUIRY_SERVICE) private readonly svc: IEnquiryManager) {}

  @Public()
  @Throttle({ default: { ttl: 60_000, limit: 5 } })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Submit an enquiry (public, 5 req/min)' })
  submit(@Body() dto: CreateEnquiryDto) { return this.svc.submit(dto); }

  @Auth('admin', 'editor')
  @Get()
  @ApiOperation({ summary: 'List enquiries (admin/editor, paginated/filtered/sorted)' })
  findAll(@Query() query: ListQueryDto) { return this.svc.findAll(query); }

  @Auth('admin', 'editor')
  @Get(':id')
  @ApiOperation({ summary: 'Get enquiry details by ID (admin/editor)' })
  findOne(@Param('id', ParseUUIDPipe) id: string) { return this.svc.findById(id); }

  @Auth('admin', 'editor')
  @Patch(':id/read') @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark enquiry as read (admin/editor)' })
  markRead(@Param('id', ParseUUIDPipe) id: string) { return this.svc.markRead(id); }

  @Auth('admin', 'editor')
  @Patch(':id/replied') @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark enquiry as replied (admin/editor)' })
  markReplied(@Param('id', ParseUUIDPipe) id: string) { return this.svc.markReplied(id); }

  @Auth('admin', 'editor')
  @Patch(':id/archive') @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Archive enquiry (admin/editor)' })
  archive(@Param('id', ParseUUIDPipe) id: string) { return this.svc.archive(id); }

  @Auth('admin')
  @Delete(':id') @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete enquiry (admin)' })
  remove(@Param('id', ParseUUIDPipe) id: string) { return this.svc.remove(id); }
}
