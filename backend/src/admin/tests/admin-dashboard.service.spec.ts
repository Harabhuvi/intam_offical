import { AdminDashboardService } from '../admin-dashboard.service';

function makeCountRepo(tableName: string, row: Record<string, string> | null, managerQuery?: jest.Mock) {
  const qb = {
    select: jest.fn().mockReturnThis(),
    addSelect: jest.fn().mockReturnThis(),
    getRawOne: jest.fn().mockResolvedValue(row),
  };
  return {
    metadata: { tableName },
    createQueryBuilder: jest.fn().mockReturnValue(qb),
    ...(managerQuery ? { manager: { query: managerQuery } } : {}),
  } as any;
}

describe('AdminDashboardService', () => {
  it('aggregates all platform counts from the 5 parallel queries', async () => {
    const query = jest.fn().mockResolvedValue([
      { products: '12', projects: '8', services: '6', pages: '10', media: '24' },
    ]);

    const service = new AdminDashboardService(
      makeCountRepo('users', { total: '15', active: '13' }),
      makeCountRepo('products', null, query),
      makeCountRepo('projects', null),
      makeCountRepo('services', null),
      makeCountRepo('enquiries', { total: '31', newCount: '5' }),
      makeCountRepo('careers', { total: '7', openCount: '4' }),
      makeCountRepo('pages', null),
      makeCountRepo('media', null),
      makeCountRepo('notifications', { total: '19', unreadCount: '3' }),
    );

    const stats = await service.getStats();

    expect(stats).toEqual({
      users: 15,
      activeUsers: 13,
      products: 12,
      projects: 8,
      services: 6,
      pages: 10,
      mediaFiles: 24,
      enquiries: 31,
      newEnquiries: 5,
      careers: 7,
      openCareers: 4,
      notifications: 19,
      unreadNotifications: 3,
    });
    expect(query).toHaveBeenCalledTimes(1);
    expect(query.mock.calls[0][0]).toContain('"products"');
  });

  it('defaults missing or empty query rows safely to zero', async () => {
    const query = jest.fn().mockResolvedValue([]);
    const service = new AdminDashboardService(
      makeCountRepo('users', null),
      makeCountRepo('products', null, query),
      makeCountRepo('projects', null),
      makeCountRepo('services', null),
      makeCountRepo('enquiries', null),
      makeCountRepo('careers', null),
      makeCountRepo('pages', null),
      makeCountRepo('media', null),
      makeCountRepo('notifications', null),
    );

    const stats = await service.getStats();

    expect(Object.values(stats).every((v) => v === 0)).toBe(true);
  });
});
