import {
  Controller, Get, Post, Delete, Param,
  UseInterceptors, UploadedFile,
  Query, Body, HttpCode, HttpStatus, ParseUUIDPipe,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiConsumes, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { MediaService } from './media.service';
import type { MediaType } from './media.entity';
import { UploadMediaDto } from './dto/upload-media.dto';
import { ListQueryDto } from '../common/dto/list-query.dto';
import { Auth, ApiCommonErrors } from '../common/decorators';

export class ListMediaQueryDto extends ListQueryDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(50) folder?: string;
  @ApiPropertyOptional({ enum: ['image', 'document', 'video', 'other'] })
  @IsOptional() @IsEnum(['image', 'document', 'video', 'other']) mediaType?: MediaType;
}

@ApiTags('Media')
@ApiCommonErrors()
@Auth('admin', 'editor')
@Controller('media')
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Get()
  @ApiOperation({ summary: 'List uploaded media (admin/editor, paginated/filtered/sorted)' })
  findAll(@Query() query: ListMediaQueryDto) { return this.mediaService.findAll(query); }

  @Get(':id')
  @ApiOperation({ summary: 'Get media metadata by ID' })
  findOne(@Param('id', ParseUUIDPipe) id: string) { return this.mediaService.findById(id); }

  @Post('upload')
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload a file (max 10 MB, validated MIME)' })
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 10 * 1024 * 1024 } }))
  upload(
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: UploadMediaDto,
  ) {
    return this.mediaService.upload(file as any, dto.folder);
  }

  @Auth('admin')
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete media asset (admin)' })
  remove(@Param('id', ParseUUIDPipe) id: string) { return this.mediaService.remove(id); }
}
