import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ProjectEntity } from './project.entity';
import { AbstractCrudService } from '../common/services/base-crud.service';
import { generateSlug } from '../common/utils/slug.util';
import type { CreateProjectDto } from './dto/create-project.dto';
import type { UpdateProjectDto } from './dto/update-project.dto';

@Injectable()
export class ProjectsService extends AbstractCrudService<
  ProjectEntity, ProjectEntity, CreateProjectDto, UpdateProjectDto
> {
  protected readonly resourceName = 'Project';

  constructor(@InjectRepository(ProjectEntity) repo: Repository<ProjectEntity>) {
    super(repo);
  }

  protected toResponse(e: ProjectEntity) { return e; }

  protected applyCreateDto(e: ProjectEntity, dto: CreateProjectDto) {
    e.title        = dto.title;
    e.client       = dto.client;
    e.description  = dto.description;
    e.slug         = dto.slug ?? generateSlug(dto.title);
    e.technologies = dto.technologies ?? [];
    e.imageUrl     = dto.imageUrl;
    // ISO string from DTO → Date for the timestamptz column
    e.startDate    = dto.startDate ? new Date(dto.startDate) : undefined;
    e.endDate      = dto.endDate   ? new Date(dto.endDate)   : undefined;
    e.isFeatured   = dto.isFeatured ?? false;
    e.status       = 'draft';
  }

  protected applyUpdateDto(e: ProjectEntity, dto: UpdateProjectDto) {
    if (dto.title)        e.title        = dto.title;
    if (dto.client)       e.client       = dto.client;
    if (dto.description)  e.description  = dto.description;
    if (dto.slug)         e.slug         = dto.slug;
    if (dto.technologies) e.technologies = dto.technologies;
    if (dto.imageUrl)     e.imageUrl     = dto.imageUrl;
    // ISO string from DTO → Date for the timestamptz column
    if (dto.startDate !== undefined) e.startDate = dto.startDate ? new Date(dto.startDate) : undefined;
    if (dto.endDate   !== undefined) e.endDate   = dto.endDate   ? new Date(dto.endDate)   : undefined;
    if (dto.isFeatured !== undefined) e.isFeatured = dto.isFeatured;
  }

  /**
   * Column projection for list endpoints.
   *
   * BEFORE: SELECT * — includes `description` (long text) for every row in the list.
   * AFTER:  Only project card fields returned on list; detail endpoint loads all columns.
   *
   * Excluded from list: `description` (can be several KB of project narrative).
   */
  protected listSelectColumns(): (keyof ProjectEntity)[] {
    return ['id', 'title', 'slug', 'client', 'imageUrl', 'isFeatured', 'technologies', 'startDate', 'endDate', 'status', 'createdAt', 'updatedAt'];
  }

  protected sortableColumns(): readonly string[] {
    return ['createdAt', 'updatedAt', 'publishedAt', 'title', 'status', 'isFeatured'];
  }

  protected searchableColumns(): readonly string[] {
    return ['title', 'slug', 'client'];
  }

  protected extraFilters(options?: Record<string, any>): Record<string, unknown> {
    return options?.isFeatured !== undefined ? { isFeatured: options.isFeatured } : {};
  }

  protected findOptions() {
    return { order: { createdAt: 'DESC' as const } };
  }

  /**
   * Uses composite index (status, isFeatured) → O(log n + k).
   * Only returns published featured projects on the public showcase.
   */
  async findFeatured(): Promise<ProjectEntity[]> {
    return this.repository.find({
      where: { status: 'published', isFeatured: true },
      order: { publishedAt: 'DESC', createdAt: 'DESC' },
      take: 12,
    });
  }

  async publish(id: string): Promise<ProjectEntity> {
    const entity = await this.repository.findOneBy({ id });
    if (!entity) throw new NotFoundException('Project not found');
    entity.publish();
    return this.repository.save(entity);
  }

  async unpublish(id: string): Promise<ProjectEntity> {
    const entity = await this.repository.findOneBy({ id });
    if (!entity) throw new NotFoundException('Project not found');
    entity.unpublish();
    return this.repository.save(entity);
  }
}
