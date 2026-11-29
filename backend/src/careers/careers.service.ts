import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CareerEntity } from './career.entity';
import { AbstractCrudService } from '../common/services/base-crud.service';
import type { CreateCareerDto } from './dto/create-career.dto';
import type { UpdateCareerDto } from './dto/update-career.dto';

@Injectable()
export class CareersService extends AbstractCrudService<
  CareerEntity, CareerEntity, CreateCareerDto, UpdateCareerDto
> {
  protected readonly resourceName = 'Career posting';

  constructor(@InjectRepository(CareerEntity) repo: Repository<CareerEntity>) { super(repo); }

  protected toResponse(e: CareerEntity) { return e; }

  protected applyCreateDto(e: CareerEntity, dto: CreateCareerDto) {
    e.title        = dto.title;
    e.department   = dto.department;
    e.location     = dto.location;
    e.type         = dto.type;
    e.description  = dto.description;
    e.requirements = dto.requirements ?? [];
    e.salary       = dto.salary;
    e.isRemote     = dto.isRemote ?? false;
    e.status       = 'active';
  }

  protected applyUpdateDto(e: CareerEntity, dto: UpdateCareerDto) {
    if (dto.title)        e.title        = dto.title;
    if (dto.department)   e.department   = dto.department;
    if (dto.location)     e.location     = dto.location;
    if (dto.type)         e.type         = dto.type;
    if (dto.description)  e.description  = dto.description;
    if (dto.requirements) e.requirements = dto.requirements;
    if (dto.salary)       e.salary       = dto.salary;
    if (dto.isRemote !== undefined) e.isRemote = dto.isRemote;
  }

  protected sortableColumns(): readonly string[] {
    return ['createdAt', 'updatedAt', 'title', 'department', 'type', 'status'];
  }

  protected searchableColumns(): readonly string[] {
    return ['title', 'department', 'location'];
  }

  protected extraFilters(options?: Record<string, any>): Record<string, unknown> {
    return {
      ...(options?.department ? { department: options.department } : {}),
      ...(options?.type ? { type: options.type } : {}),
      ...(options?.isRemote !== undefined ? { isRemote: options.isRemote } : {}),
    };
  }

  /** Encapsulation: State transition via domain method on the entity. */
  async closePosting(id: string): Promise<CareerEntity> {
    const entity = await this.repository.findOneBy({ id });
    if (!entity) throw new NotFoundException('Career posting not found');
    entity.close();
    return this.repository.save(entity);
  }

  async reopenPosting(id: string): Promise<CareerEntity> {
    const entity = await this.repository.findOneBy({ id });
    if (!entity) throw new NotFoundException('Career posting not found');
    entity.reopen();
    return this.repository.save(entity);
  }

  /** Uses composite index (status, department) → O(log n + k). */
  async findOpen(): Promise<CareerEntity[]> {
    return this.repository.find({
      where: { status: 'active' },
      order: { createdAt: 'DESC' },
      take: 100,
    });
  }
}
