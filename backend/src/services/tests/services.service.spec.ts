import { NotFoundException } from '@nestjs/common';
import { ServicesService } from '../services.service';
import { ServiceEntity } from '../service.entity';

describe('ServicesService', () => {
  const makeRepo = () =>
    ({
      create: jest.fn(() => new ServiceEntity()),
      save: jest.fn(async (e: ServiceEntity) => ({ ...e, id: e.id ?? 'svc-1' })),
      findOneBy: jest.fn(),
      findOne: jest.fn(),
      findAndCount: jest.fn(),
      softDelete: jest.fn(),
    }) as any;

  it('creates an active service with generated slug and default sortOrder', async () => {
    const repo = makeRepo();
    const service = new ServicesService(repo);

    const created = await service.create({
      name: 'Access Control Systems',
      description: 'Biometric turnstiles & smart locks',
      icon: '🔒',
    });

    expect(created.slug).toBe('access-control-systems');
    expect(created.sortOrder).toBe(0);
    expect(created.status).toBe('active');
  });

  it('lists and updates existing services and rejects unknown ids', async () => {
    const repo = makeRepo();
    const service = new ServicesService(repo);
    const existing = Object.assign(new ServiceEntity(), {
      id: 'svc-1',
      name: 'Old Name',
      sortOrder: 1,
    });

    repo.findAndCount.mockResolvedValue([[existing], 1]);
    repo.findOne.mockResolvedValue(existing);
    repo.findOneBy.mockResolvedValue(existing);

    const list = await service.findAll({ page: 1, limit: 10, search: 'Old', sortBy: 'name', order: 'ASC' });
    const updated = await service.update('svc-1', { name: 'New Name', description: 'D', slug: 'new-name', icon: 'x', sortOrder: 3 });

    expect(list.total).toBe(1);
    expect(updated.name).toBe('New Name');
    expect(updated.sortOrder).toBe(3);

    repo.findOne.mockResolvedValue(null);
    repo.findOneBy.mockResolvedValue(null);
    await expect(service.findById('missing')).rejects.toThrow(NotFoundException);
  });
});
