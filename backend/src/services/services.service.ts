import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ServiceEntity } from './service.entity';
import { AbstractCrudService } from '../common/services/base-crud.service';
import { generateSlug } from '../common/utils/slug.util';
import type { CreateServiceDto } from './dto/create-service.dto';
import type { UpdateServiceDto } from './dto/update-service.dto';

@Injectable()
export class ServicesService extends AbstractCrudService<
  ServiceEntity, ServiceEntity, CreateServiceDto, UpdateServiceDto
> {
  protected readonly resourceName = 'Service';

  constructor(@InjectRepository(ServiceEntity) repo: Repository<ServiceEntity>) { super(repo); }

  protected toResponse(e: ServiceEntity) { return e; }

  protected applyCreateDto(e: ServiceEntity, dto: CreateServiceDto) {
    e.name        = dto.name;
    e.description = dto.description;
    e.slug        = dto.slug ?? generateSlug(dto.name);
    e.icon        = dto.icon;
    e.sortOrder   = dto.sortOrder ?? 0;
    e.status      = 'active';
  }

  protected applyUpdateDto(e: ServiceEntity, dto: UpdateServiceDto) {
    if (dto.name)        e.name        = dto.name;
    if (dto.description) e.description = dto.description;
    if (dto.slug)        e.slug        = dto.slug;
    if (dto.icon)        e.icon        = dto.icon;
    if (dto.sortOrder !== undefined) e.sortOrder = dto.sortOrder;
  }

  /**
   * Column projection for list endpoints.
   *
   * BEFORE: SELECT * — includes `description` (long text) on every list row.
   * AFTER:  Only service card fields (name, slug, icon, sortOrder, status).
   * findById() still loads all columns including `description`.
   */
  protected listSelectColumns(): (keyof ServiceEntity)[] {
    return ['id', 'name', 'slug', 'icon', 'sortOrder', 'status', 'createdAt', 'updatedAt'];
  }

  protected sortableColumns(): readonly string[] {
    return ['sortOrder', 'name', 'createdAt', 'updatedAt', 'status'];
  }

  protected searchableColumns(): readonly string[] {
    return ['name', 'slug', 'description'];
  }

  protected findOptions() {
    return { order: { sortOrder: 'ASC' as const } };
  }
}
