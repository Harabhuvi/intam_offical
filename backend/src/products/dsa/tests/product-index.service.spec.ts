import { ProductIndexService } from '../product-index.service';
import type { ProductEntity } from '../../product.entity';

describe('ProductIndexService', () => {
  const makeProduct = (id: string, slug: string, status: string, features?: string[]): ProductEntity =>
    ({
      id,
      name: `Product ${id}`,
      slug,
      status,
      sortOrder: id === 'p1' ? 2 : 1,
      features,
    }) as unknown as ProductEntity;

  it('indexes products, looks up by id/slug, sorts, groups, collects unique features, and invalidates', () => {
    const svc = new ProductIndexService();
    const p1 = makeProduct('p1', 'smart-lock', 'published', [' WiFi ', 'Biometric']);
    const p2 = makeProduct('p2', 'access-hub', 'draft', ['wifi', 'PoE']);
    const p3 = makeProduct('p3', 'gate-ctrl', 'published', undefined);

    svc.indexAll([p1, p2, p3]);
    expect(svc.cacheSize).toBe(3);
    expect(svc.findById('p1')).toBe(p1);
    expect(svc.findBySlug('access-hub')).toBe(p2);
    expect(svc.findBySlug('missing')).toBeUndefined();

    const sorted = svc.sortProducts([p1, p2], [{ key: (p) => p.sortOrder, order: 'asc' }]);
    expect(sorted.map((p) => p.id)).toEqual(['p2', 'p1']);

    const grouped = svc.groupByStatus([p1, p2, p3]);
    expect(grouped.get('published')).toHaveLength(2);
    expect(grouped.get('draft')).toHaveLength(1);

    const uniqueFeatures = svc.collectUniqueFeatures([p1, p2, p3]);
    expect(Array.from(uniqueFeatures)).toEqual(['wifi', 'biometric', 'poe']);

    svc.invalidate('p2');
    expect(svc.findBySlug('access-hub')).toBeUndefined();
    expect(svc.cacheSize).toBe(2);
    svc.invalidate('unknown');
  });
});
