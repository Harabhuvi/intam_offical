import { StatsAggregatorService } from '../stats-aggregator.service';

describe('StatsAggregatorService', () => {
  const svc = new StatsAggregatorService();

  it('computes status breakdown including empty array', () => {
    const items = [
      { status: 'published' },
      { status: 'published' },
      { status: 'draft' },
    ];
    const res = svc.computeStatusBreakdown(items, 'products');
    expect(res[0]).toEqual({ status: 'published', count: 2, pct: 67 });
    expect(res[1]).toEqual({ status: 'draft', count: 1, pct: 33 });

    expect(svc.computeStatusBreakdown([], 'products')).toEqual([]);
  });

  it('computes chronological activity timeline', () => {
    const res = svc.computeActivityTimeline(
      [
        { createdAt: new Date('2026-01-05T10:00:00Z') },
        { createdAt: new Date('2026-01-02T10:00:00Z') },
        { createdAt: new Date('2026-01-05T12:00:00Z') },
      ],
      'enquiries',
    );
    expect(res).toEqual([
      { date: '2026-01-02', count: 1, module: 'enquiries' },
      { date: '2026-01-05', count: 2, module: 'enquiries' },
    ]);
  });

  it('counts unique active users, computes enquiry distribution, sorts dashboard, and builds id index', () => {
    expect(svc.countUniqueActiveUsers(['u1', 'u2', 'u1'])).toBe(2);

    const dist = svc.computeEnquiryDistribution([
      { serviceType: 'CCTV' },
      { serviceType: 'CCTV' },
      { serviceType: undefined },
      { serviceType: 'Cloud' },
    ]);
    expect(dist).toEqual([
      { serviceType: 'CCTV', count: 2 },
      { serviceType: 'Cloud', count: 1 },
    ]);

    const sorted = svc.sortForDashboard([
      { id: '1', status: 'read', createdAt: new Date('2026-01-01') },
      { id: '2', status: 'new', createdAt: new Date('2026-01-02') },
      { id: '3', status: 'new', createdAt: new Date('2026-01-05') },
    ]);
    expect(sorted.map((i) => i.id)).toEqual(['3', '2', '1']);

    const idx = svc.buildIdIndex([{ id: 'a' }, { id: 'b' }]);
    expect(idx.get('a')).toEqual({ id: 'a' });
  });
});
