import { NotFoundException } from '@nestjs/common';
import { CareersService } from '../careers.service';
import { CareerEntity } from '../career.entity';

describe('CareersService', () => {
  const makeRepo = () =>
    ({
      create: jest.fn(() => new CareerEntity()),
      save: jest.fn(async (e: CareerEntity) => ({ ...e, id: e.id ?? 'car-1' })),
      findOneBy: jest.fn(),
      findOne: jest.fn(),
      find: jest.fn(),
      findAndCount: jest.fn(),
    }) as any;

  it('creates active job postings and supports filtered listing + open query', async () => {
    const repo = makeRepo();
    const service = new CareersService(repo);

    const created = await service.create({
      title: 'Field Technician',
      department: 'Operations',
      location: 'Coimbatore',
      type: 'full-time',
    } as any);

    expect(created.status).toBe('active');
    expect(created.isRemote).toBe(false);

    repo.findAndCount.mockResolvedValue([[created], 1]);
    repo.find.mockResolvedValue([created]);

    const filtered = await service.findAll({ department: 'Operations', isRemote: false } as any);
    const open = await service.findOpen();

    expect(filtered.total).toBe(1);
    expect(repo.findAndCount).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ department: 'Operations', isRemote: false }),
      }),
    );
    expect(open).toHaveLength(1);
  });

  it('updates career fields and filters by type + sortBy', async () => {
    const repo = makeRepo();
    const service = new CareersService(repo);
    const existing = Object.assign(new CareerEntity(), { id: 'car-1', title: 'Tech', status: 'active' });
    repo.findOne.mockResolvedValueOnce(existing);
    repo.findAndCount.mockResolvedValueOnce([[existing], 1]);

    const updated = await service.update('car-1', {
      title: 'Lead Tech',
      department: 'Engineering',
      location: 'Chennai',
      type: 'contract',
      description: 'Desc',
      requirements: ['Node'],
      salary: '12 LPA',
      isRemote: true,
    });
    expect(updated.title).toBe('Lead Tech');
    expect(updated.isRemote).toBe(true);

    await service.findAll({ type: 'contract', sortBy: 'title', order: 'ASC' } as any);
    expect(repo.findAndCount).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ type: 'contract' }),
        order: expect.objectContaining({ title: 'ASC' }),
      }),
    );
  });

  it('transitions career status between closed and active and throws when absent', async () => {
    const repo = makeRepo();
    const service = new CareersService(repo);
    const entity = Object.assign(new CareerEntity(), { id: 'car-1', status: 'active' });

    repo.findOneBy.mockResolvedValue(entity);
    expect((await service.closePosting('car-1')).status).toBe('closed');
    expect((await service.reopenPosting('car-1')).status).toBe('active');

    repo.findOneBy.mockResolvedValue(null);
    await expect(service.closePosting('missing')).rejects.toThrow(NotFoundException);
    await expect(service.reopenPosting('missing')).rejects.toThrow(NotFoundException);
  });
});
