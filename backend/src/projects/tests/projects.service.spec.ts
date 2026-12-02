import { NotFoundException } from '@nestjs/common';
import { ProjectsService } from '../projects.service';
import { ProjectEntity } from '../project.entity';

function createRepoMock() {
  return {
    create: jest.fn(() => new ProjectEntity()),
    save: jest.fn(async (e: ProjectEntity) => ({ ...e, id: e.id ?? 'proj-1' })),
    findOneBy: jest.fn(),
    findOne: jest.fn(),
    find: jest.fn(),
    findAndCount: jest.fn(),
    softDelete: jest.fn(),
  } as any;
}

describe('ProjectsService', () => {
  let repo: ReturnType<typeof createRepoMock>;
  let service: ProjectsService;

  beforeEach(() => {
    repo = createRepoMock();
    service = new ProjectsService(repo);
  });

  it('creates a project with generated slug, dates, and draft defaults', async () => {
    const created = await service.create({
      title: 'Enterprise CCTV Rollout',
      client: 'Apex Plant',
      startDate: '2026-01-10T00:00:00.000Z',
      isFeatured: true,
    });

    expect(created.slug).toBe('enterprise-cctv-rollout');
    expect(created.status).toBe('draft');
    expect(created.startDate).toBeInstanceOf(Date);
    expect(created.isFeatured).toBe(true);
  });

  it('filters featured and lists projects with column projection', async () => {
    repo.findAndCount.mockResolvedValue([[{ id: 'proj-1', title: 'Alpha' }], 1]);
    repo.find.mockResolvedValue([{ id: 'proj-1', isFeatured: true }]);

    const page = await service.findAll({ page: 1, limit: 10, isFeatured: true } as any);
    const featured = await service.findFeatured();

    expect(page.total).toBe(1);
    expect(repo.findAndCount).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ isFeatured: true }),
      }),
    );
    expect(featured).toHaveLength(1);
    expect(repo.find).toHaveBeenCalledWith(
      expect.objectContaining({ where: { status: 'published', isFeatured: true }, take: 12 }),
    );
  });

  it('updates project fields and supports sortBy column whitelist', async () => {
    const entity = Object.assign(new ProjectEntity(), { id: 'proj-1', title: 'Old', status: 'draft' });
    repo.findOne.mockResolvedValueOnce(entity);
    repo.findAndCount.mockResolvedValueOnce([[entity], 1]);

    const updated = await service.update('proj-1', {
      title: 'New Title',
      client: 'Client Co',
      description: 'Updated narrative',
      slug: 'new-title',
      technologies: ['NestJS'],
      imageUrl: 'https://img/p.png',
      startDate: '2026-02-01T00:00:00.000Z',
      endDate: '',
      isFeatured: false,
    });
    expect(updated.title).toBe('New Title');
    expect(updated.endDate).toBeUndefined();

    await service.findAll({ page: 1, limit: 10, sortBy: 'title', order: 'ASC' });
    expect(repo.findAndCount).toHaveBeenCalledWith(
      expect.objectContaining({ order: expect.objectContaining({ title: 'ASC' }) }),
    );
  });

  it('publishes, unpublishes, and throws NotFoundException when missing', async () => {
    const entity = Object.assign(new ProjectEntity(), { id: 'proj-1', status: 'draft' });
    repo.findOneBy.mockResolvedValue(entity);

    const pub = await service.publish('proj-1');
    expect(pub.status).toBe('published');

    const unpub = await service.unpublish('proj-1');
    expect(unpub.status).toBe('draft');

    repo.findOneBy.mockResolvedValue(null);
    await expect(service.publish('missing')).rejects.toThrow(NotFoundException);
    await expect(service.unpublish('missing')).rejects.toThrow(NotFoundException);
  });
});
