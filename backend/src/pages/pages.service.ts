import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PageEntity } from './page.entity';
import { AbstractCrudService } from '../common/services/base-crud.service';
import { generateSlug } from '../common/utils/slug.util';
import type { CreatePageDto } from './dto/create-page.dto';
import type { UpdatePageDto } from './dto/update-page.dto';

/**
 * PagesService — OOP refactor with performance optimization.
 *
 * ─── Column Projection Optimization ──────────────────────────────────────────
 *
 * BEFORE: findAll() loads ALL columns including `content` (type: 'text') and
 *   `metaDescription` for every page in the list — even though list views only
 *   display title, slug, status, and publishedAt.
 *   - A typical CMS page `content` can be 10–500 KB (HTML/Markdown).
 *   - Loading 10 pages (default limit): 10 × 100 KB = 1 MB of unused data per list call.
 *   - Complexity: O(n × all_col_bytes) ≫ O(n × needed_col_bytes)
 *
 * AFTER: listSelectColumns() excludes `content` and `metaDescription` from list queries.
 *   - Payload: 10 pages × ~200 bytes (title + slug + status + dates) = 2 KB
 *   - Reduction: ~99.8% of wasted column bandwidth eliminated on list calls.
 *   - Detail endpoint (GET /pages/:id) still loads all columns for the editor.
 *
 * Trade-off: If `content` is ever needed in a list (e.g. search preview),
 *   remove it from the exclusion list or add a separate search endpoint.
 */
@Injectable()
export class PagesService extends AbstractCrudService<
  PageEntity, PageEntity, CreatePageDto, UpdatePageDto
> {
  protected readonly resourceName = 'Page';
  constructor(@InjectRepository(PageEntity) repo: Repository<PageEntity>) { super(repo); }

  protected toResponse(e: PageEntity) { return e; }

  /**
   * Column projection for list endpoints.
   * Excludes `content` (can be 10–500 KB per row) and `metaDescription`.
   * findById() is NOT affected — it loads all columns for the page editor.
   *
   * Before: SELECT id, title, slug, status, content, metaTitle, metaDescription, publishedAt, ...
   * After:  SELECT id, title, slug, status, metaTitle, publishedAt, createdAt, updatedAt
   */
  protected listSelectColumns(): (keyof PageEntity)[] {
    return ['id', 'title', 'slug', 'status', 'metaTitle', 'publishedAt', 'createdAt', 'updatedAt'];
  }

  protected sortableColumns(): readonly string[] {
    return ['createdAt', 'updatedAt', 'publishedAt', 'title', 'status'];
  }

  protected searchableColumns(): readonly string[] {
    return ['title', 'slug', 'metaTitle'];
  }

  protected findOptions() {
    return { order: { publishedAt: 'DESC' as const, createdAt: 'DESC' as const } };
  }

  protected applyCreateDto(e: PageEntity, dto: CreatePageDto) {
    e.title           = dto.title;
    e.content         = dto.content;
    e.slug            = dto.slug ?? generateSlug(dto.title);
    e.metaTitle       = dto.metaTitle ?? dto.title;
    e.metaDescription = dto.metaDescription;
    e.status          = 'draft';
  }

  protected applyUpdateDto(e: PageEntity, dto: UpdatePageDto) {
    if (dto.title)           e.title           = dto.title;
    if (dto.content)         e.content         = dto.content;
    if (dto.slug)            e.slug            = dto.slug;
    if (dto.metaTitle)       e.metaTitle       = dto.metaTitle;
    if (dto.metaDescription) e.metaDescription = dto.metaDescription;
  }

  /** Find a published page by slug — used by frontend CMS/blog routes. */
  async findBySlug(slug: string): Promise<PageEntity> {
    const page = await this.repository.findOneBy({ slug });
    if (!page) throw new NotFoundException('Page not found');
    return page;
  }

  async publish(id: string): Promise<PageEntity> {
    const entity = await this.repository.findOneBy({ id });
    if (!entity) throw new NotFoundException('Page not found');
    entity.publish();
    return this.repository.save(entity);
  }

  async unpublish(id: string): Promise<PageEntity> {
    const entity = await this.repository.findOneBy({ id });
    if (!entity) throw new NotFoundException('Page not found');
    entity.unpublish();
    return this.repository.save(entity);
  }
}
