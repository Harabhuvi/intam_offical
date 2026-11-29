import { NotFoundException } from '@nestjs/common';
import { Repository, FindManyOptions } from 'typeorm';
import type { ICrudService } from '../interfaces/crud-service.interface';
import type { ListOptions, PaginatedResult } from '../interfaces/paginated.interface';
import { buildWhere, resolveOrder, resolvePaging } from '../utils/list-query.util';

/**
 * AbstractCrudService — Template Method pattern + Abstraction.
 *
 * Supports:
 *  - Bounded pagination (capped at 100 rows per page)
 *  - Allow-listed sorting with deterministic `id` tie-breaker (resolveOrder)
 *  - Status filtering + case-insensitive substring search (buildWhere)
 *  - Column projection on list queries via listSelectColumns()
 */
export abstract class AbstractCrudService<E extends { id: string }, T, C, U = Partial<C>>
  implements ICrudService<T, C, U> {

  constructor(protected readonly repository: Repository<E>) {}

  protected abstract toResponse(entity: E): T;
  protected abstract applyCreateDto(entity: E, dto: C): void;
  protected abstract applyUpdateDto(entity: E, dto: U): void;
  protected abstract readonly resourceName: string;

  /** Extra FindManyOptions (relations, default order, etc.). */
  protected findOptions(): FindManyOptions<E> { return {}; }

  /** Column projection hook — override to exclude heavy text columns from list queries. */
  protected listSelectColumns(): (keyof E)[] | undefined { return undefined; }

  /** Allow-listed columns accepted by ?sortBy=. Override in subclasses. */
  protected sortableColumns(): readonly string[] { return ['createdAt', 'updatedAt', 'status']; }

  /** Columns searched by ?search= (OR-ed ILIKE). Override in subclasses. */
  protected searchableColumns(): readonly string[] { return []; }

  /** Extra exact-match filters extracted from subclass-specific query options. */
  protected extraFilters(_options?: ListOptions): Record<string, unknown> { return {}; }

  async findAll(options?: ListOptions): Promise<PaginatedResult<T>> {
    const { page, limit, skip } = resolvePaging(options, 10, 100);
    const selectColumns         = this.listSelectColumns();
    const baseOpts              = this.findOptions();
    const defaultOrder          = (baseOpts.order as Record<string, 'ASC' | 'DESC'>) ?? { createdAt: 'DESC' };

    const where = buildWhere<E>(
      { ...(options?.status ? { status: options.status } : {}), ...this.extraFilters(options) },
      this.searchableColumns(),
      options?.search,
    );

    const hasWhere = Array.isArray(where) ? where.length > 0 : Object.keys(where).length > 0;
    const order    = options?.sortBy
      ? resolveOrder<E>(options, this.sortableColumns(), defaultOrder)
      : baseOpts.order;

    const [entities, total] = await this.repository.findAndCount({
      ...baseOpts,
      ...(hasWhere ? { where } : {}),
      ...(order ? { order } : {}),
      ...(selectColumns ? { select: selectColumns } : {}),
      skip,
      take: limit,
    });

    return {
      data:       entities.map((e) => this.toResponse(e)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findById(id: string): Promise<T> {
    const entity = await this.repository.findOne({
      where: { id } as any,
      ...this.findOptions(),
    });
    if (!entity) throw new NotFoundException(`${this.resourceName} not found`);
    return this.toResponse(entity);
  }

  async create(dto: C): Promise<T> {
    const entity = this.repository.create() as E;
    this.applyCreateDto(entity, dto);
    const saved = await this.repository.save(entity);
    return this.toResponse(saved);
  }

  async update(id: string, dto: U): Promise<T> {
    const entity = await this.repository.findOne({
      where: { id } as any,
      ...this.findOptions(),
    });
    if (!entity) throw new NotFoundException(`${this.resourceName} not found`);
    this.applyUpdateDto(entity, dto);
    const saved = await this.repository.save(entity);
    return this.toResponse(saved);
  }

  async remove(id: string): Promise<void> {
    const entity = await this.repository.findOne({
      where: { id } as any,
    });
    if (!entity) throw new NotFoundException(`${this.resourceName} not found`);
    await this.repository.remove(entity);
  }
}
