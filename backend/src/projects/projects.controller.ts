import {
  Controller, Get, Post, Patch, Delete, Body, Param,
  Query, HttpCode, HttpStatus, ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional } from 'class-validator';
import { Transform } from 'class-transformer';
import { ProjectsService } from './projects.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { ListQueryDto } from '../common/dto/list-query.dto';
import { Public, Auth, ApiCommonErrors } from '../common/decorators';

export class ListProjectsQueryDto extends ListQueryDto {
  @ApiPropertyOptional({ type: Boolean })
  @IsOptional()
  @Transform(({ value }) => (value === 'true' ? true : value === 'false' ? false : value))
  @IsBoolean()
  isFeatured?: boolean;
}

@ApiTags('Projects')
@ApiCommonErrors()
@Controller('projects')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Public() @Get()
  @ApiOperation({ summary: 'List projects (paginated, filterable, sortable)' })
  findAll(@Query() query: ListProjectsQueryDto) { return this.projectsService.findAll(query); }

  @Public() @Get('featured')
  @ApiOperation({ summary: 'List featured published projects (max 12)' })
  featured() { return this.projectsService.findFeatured(); }

  @Public() @Get(':id')
  @ApiOperation({ summary: 'Get project by ID' })
  findOne(@Param('id', ParseUUIDPipe) id: string) { return this.projectsService.findById(id); }

  @Auth('admin', 'editor') @Post() @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create project (admin/editor)' })
  create(@Body() dto: CreateProjectDto) { return this.projectsService.create(dto); }

  @Auth('admin', 'editor') @Patch(':id')
  @ApiOperation({ summary: 'Update project (admin/editor)' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateProjectDto) { return this.projectsService.update(id, dto); }

  @Auth('admin', 'editor') @Post(':id/publish') @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Publish project (admin/editor)' })
  publish(@Param('id', ParseUUIDPipe) id: string) { return this.projectsService.publish(id); }

  @Auth('admin', 'editor') @Post(':id/unpublish') @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Unpublish project back to draft (admin/editor)' })
  unpublish(@Param('id', ParseUUIDPipe) id: string) { return this.projectsService.unpublish(id); }

  @Auth('admin') @Delete(':id') @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete project (admin)' })
  remove(@Param('id', ParseUUIDPipe) id: string) { return this.projectsService.remove(id); }
}
