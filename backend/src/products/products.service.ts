import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ProductEntity } from './product.entity';
import { AbstractCrudService } from '../common/services/base-crud.service';
import { generateSlug } from '../common/utils/slug.util';
import type { CreateProductDto } from './dto/create-product.dto';
import type { UpdateProductDto } from './dto/update-product.dto';

/**
 * Inheritance: Extends AbstractCrudService — gets findAll (paginated),
 *   findById, create, update, remove for free. Only implements domain specifics.
 *
 * OOP Pillars:
 *  - Inheritance  : AbstractCrudService<ProductEntity, ProductEntity, C, U>
 *  - Abstraction  : Controllers depend on the base ICrudService contract.
 *  - Encapsulation: Slug generation is hidden in applyCreateDto.
 *  - SRP          : Only handles Product-specific mapping; infra is in base.
 *  - OCP          : New query types → override findOptions(), not re-implement CRUD.
 *  - LSP          : ProductsService is a valid ICrudService<ProductEntity, ...>.
 */
@Injectable()
export class ProductsService extends AbstractCrudService<
  ProductEntity,
  ProductEntity,
  CreateProductDto,
  UpdateProductDto
> {
  protected readonly resourceName = 'Product';

  constructor(
    @InjectRepository(ProductEntity)
    repo: Repository<ProductEntity>,
  ) {
    super(repo);
  }

  protected toResponse(entity: ProductEntity): ProductEntity {
    return entity;
  }

  protected applyCreateDto(entity: ProductEntity, dto: CreateProductDto): void {
    entity.name             = dto.name;
    entity.description      = dto.description;
    entity.shortDescription = dto.shortDescription;
    entity.slug             = dto.slug ?? generateSlug(dto.name);
    entity.features         = dto.features ?? [];
    entity.imageUrl         = dto.imageUrl;
    entity.sortOrder        = dto.sortOrder ?? 0;
    entity.status           = 'draft';
  }

  protected applyUpdateDto(entity: ProductEntity, dto: UpdateProductDto): void {
    if (dto.name)             entity.name             = dto.name;
    if (dto.description)      entity.description      = dto.description;
    if (dto.shortDescription) entity.shortDescription = dto.shortDescription;
    if (dto.slug)             entity.slug             = dto.slug;
    if (dto.features)         entity.features         = dto.features;
    if (dto.imageUrl)         entity.imageUrl         = dto.imageUrl;
    if (dto.sortOrder !== undefined) entity.sortOrder = dto.sortOrder;
  }

  /**
   * Column projection for list endpoints.
   *
   * BEFORE: SELECT * — includes `description` (up to ~2 KB per row) and `features` jsonb.
   * AFTER:  Only summary columns needed for the product listing card.
   * findById() still loads all columns for the product detail page.
   *
   * Excluded from list: `description` (long text), `features` (jsonb array).
   */
  protected listSelectColumns(): (keyof ProductEntity)[] {
    return ['id', 'name', 'slug', 'shortDescription', 'imageUrl', 'sortOrder', 'status', 'createdAt', 'updatedAt'];
  }

  protected sortableColumns(): readonly string[] {
    return ['sortOrder', 'name', 'createdAt', 'updatedAt', 'publishedAt', 'status'];
  }

  protected searchableColumns(): readonly string[] {
    return ['name', 'slug', 'shortDescription'];
  }

  protected findOptions() {
    return { order: { sortOrder: 'ASC' as const, createdAt: 'DESC' as const } };
  }

  async findBySlug(slug: string): Promise<ProductEntity> {
    const product = await this.repository.findOneBy({ slug });
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  async publish(id: string): Promise<ProductEntity> {
    const entity = await this.repository.findOneBy({ id });
    if (!entity) throw new NotFoundException('Product not found');
    entity.publish();   // Encapsulation: state change via domain method
    return this.repository.save(entity);
  }

  async unpublish(id: string): Promise<ProductEntity> {
    const entity = await this.repository.findOneBy({ id });
    if (!entity) throw new NotFoundException('Product not found');
    entity.unpublish();
    return this.repository.save(entity);
  }
}
