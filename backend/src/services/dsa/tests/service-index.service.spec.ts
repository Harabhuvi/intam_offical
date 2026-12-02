import { ServiceIndexService } from '../service-index.service';
import type { ServiceEntity } from '../../service.entity';

describe('ServiceIndexService', () => {
  const makeService = (id: string, slug: string, sortOrder: number, status = 'active'): ServiceEntity =>
    ({
      id,
      name: `Service ${id}`,
      slug,
      sortOrder,
      status,
    }) as unknown as ServiceEntity;

  it('indexes services in sorted order, looks up by id/slug/sortOrder, groups, and invalidates', () => {
    const svc = new ServiceIndexService();
    const s2 = makeService('s2', 'cloud', 20, 'active');
    const s1 = makeService('s1', 'security', 10, 'inactive');
    const s3 = makeService('s3', 'devops', 30, 'active');

    svc.indexAll([s2, s1, s3]);
    expect(svc.count).toBe(3);
    expect(svc.findById('s1')).toBe(s1);
    expect(svc.findBySlug('cloud')).toBe(s2);
    expect(svc.findBySlug('missing')).toBeUndefined();

    expect(svc.listSorted().map((s) => s.sortOrder)).toEqual([10, 20, 30]);
    expect(svc.findBySortOrder(20)?.id).toBe('s2');
    expect(svc.findBySortOrder(999)).toBeUndefined();

    // Updating sortOrder on an already indexed service re-inserts at new position
    const updatedS1 = makeService('s1', 'security', 25, 'active');
    svc.index(updatedS1);
    expect(svc.listSorted().map((s) => s.id)).toEqual(['s2', 's1', 's3']);

    const grouped = svc.groupByStatus();
    expect(grouped.get('active')).toHaveLength(3);

    svc.invalidate('s2');
    expect(svc.count).toBe(2);
    expect(svc.findBySlug('cloud')).toBeUndefined();
    svc.invalidate('unknown');
  });
});
