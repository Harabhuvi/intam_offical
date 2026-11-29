import { Injectable } from '@nestjs/common';
import { LRUCache } from '../../common/dsa/lru-cache';
import { mergeSort, multiSort, groupBy, type SortKey } from '../../common/dsa/sort-search';
import type { ProductEntity } from '../product.entity';

/**
 * ProductIndexService — in-memory Map/Set index over the product catalog.
 *
 * DSA:
 *   Structure  : LRUCache<id, entity>  — O(1) id lookup
 *                Map<slug, id>         — O(1) slug → id translation
 *                Set<string>           — O(1) duplicate feature deduplication
 *   findBySlug : O(1) — Map lookup
 *   findById   : O(1) — LRU lookup
 *   sort       : O(n log n) — mergeSort (stable)
 *   groupBy    : O(n) — single pass Map grouping
 *
 * Why: Products are listed on every page load. Slug-based lookups
 *   are the hot path (product detail pages). With the slug→id Map +
 *   LRU cache, we avoid a DB query for recently accessed products.
 *
 * Cache invalidation: On create/update/delete, invalidate the relevant
 *   cache entry. The DB remains the source of truth.
 */
@Injectable()
export class ProductIndexService {
  private readonly cache    = new LRUCache<string, ProductEntity>(200);
  private readonly slugIndex = new Map<string, string>();  // slug → id

  index(product: ProductEntity): void {
    this.cache.set(product.id, product);
    this.slugIndex.set(product.slug, product.id);
  }

  indexAll(products: ProductEntity[]): void {
    for (const p of products) this.index(p);
  }

  /** O(1) */
  findById(id: string): ProductEntity | undefined {
    return this.cache.get(id);
  }

  /** O(1) — slug → id → LRU lookup */
  findBySlug(slug: string): ProductEntity | undefined {
    const id = this.slugIndex.get(slug);
    return id ? this.cache.get(id) : undefined;
  }

  invalidate(id: string): void {
    const product = this.cache.get(id);
    if (product) this.slugIndex.delete(product.slug);
    this.cache.delete(id);
  }

  /**
   * O(n log n) — stable multi-key sort of products.
   * Avoids repeated Array.sort() calls with unstable native comparators.
   */
  sortProducts(
    products: ProductEntity[],
    keys: SortKey<ProductEntity>[],
  ): ProductEntity[] {
    return multiSort(products, keys);
  }

  /**
   * O(n) — group products by status using Map.
   * Replaces: products.filter(p => p.status === 'published') called multiple times.
   */
  groupByStatus(products: ProductEntity[]): Map<string, ProductEntity[]> {
    return groupBy(products, (p) => p.status);
  }

  /**
   * Set deduplication — collect unique feature tags across all products.
   * O(n × f) where f = average features per product.
   */
  collectUniqueFeatures(products: ProductEntity[]): Set<string> {
    const features = new Set<string>();
    for (const product of products) {
      (product.features ?? []).forEach((f) => features.add(f.trim().toLowerCase()));
    }
    return features;
  }

  get cacheSize(): number { return this.cache.size; }
}
