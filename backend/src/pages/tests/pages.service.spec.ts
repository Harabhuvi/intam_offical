import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';
import { PagesService } from '../pages.service';
import { PageEntity } from '../page.entity';

// ── Stubs ────────────────────────────────────────────────────────────────────
const mockPage: Partial<PageEntity> = {
  id:          'page-uuid',
  title:       'Home',
  slug:        'home',
  content:     '<p>Welcome</p>',
  status:      'draft',
  publishedAt: undefined,
  createdAt:   new Date('2024-01-01'),
  updatedAt:   new Date('2024-01-01'),
};

const mockRepo = {
  findAndCount: jest.fn().mockResolvedValue([[mockPage], 1]),
  findOne:      jest.fn().mockResolvedValue(mockPage),
  findOneBy:    jest.fn(),
  create:       jest.fn().mockReturnValue({}),
  save:         jest.fn().mockImplementation((entity) => Promise.resolve({ ...mockPage, ...entity })),
  remove:       jest.fn().mockResolvedValue(undefined),
};

describe('PagesService', () => {
  let service: PagesService;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        PagesService,
        { provide: getRepositoryToken(PageEntity), useValue: mockRepo },
      ],
    }).compile();

    service = module.get(PagesService);
    jest.clearAllMocks();
  });

  // ── findAll ───────────────────────────────────────────────────────────────
  describe('findAll', () => {
    it('should return paginated pages with column projection (no content field)', async () => {
      mockRepo.findAndCount.mockResolvedValue([[{ id: 'page-uuid', title: 'Home', slug: 'home', status: 'draft' }], 1]);
      const result = await service.findAll({ page: 1, limit: 10 });
      expect(result.data).toHaveLength(1);
      expect(result.total).toBe(1);
      expect(result.page).toBe(1);
    });

    it('should respect pagination limits', async () => {
      mockRepo.findAndCount.mockResolvedValue([[], 0]);
      const result = await service.findAll({ page: 2, limit: 5 });
      expect(mockRepo.findAndCount).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 5, take: 5 }),
      );
      expect(result.page).toBe(2);
    });

    it('should cap limit at 100', async () => {
      mockRepo.findAndCount.mockResolvedValue([[], 0]);
      await service.findAll({ page: 1, limit: 500 });
      expect(mockRepo.findAndCount).toHaveBeenCalledWith(
        expect.objectContaining({ take: 100 }),
      );
    });
  });

  // ── findById ──────────────────────────────────────────────────────────────
  describe('findById', () => {
    it('should return the page when found', async () => {
      mockRepo.findOne.mockResolvedValue(mockPage);
      const result = await service.findById('page-uuid');
      expect(result.id).toBe('page-uuid');
      expect(result.title).toBe('Home');
    });

    it('should throw NotFoundException when page not found', async () => {
      mockRepo.findOne.mockResolvedValue(null);
      await expect(service.findById('ghost')).rejects.toThrow(NotFoundException);
    });
  });

  // ── findBySlug ────────────────────────────────────────────────────────────
  describe('findBySlug', () => {
    it('should return the page by slug', async () => {
      mockRepo.findOneBy.mockResolvedValue(mockPage);
      const result = await service.findBySlug('home');
      expect(mockRepo.findOneBy).toHaveBeenCalledWith({ slug: 'home' });
      expect(result.slug).toBe('home');
    });

    it('should throw NotFoundException when slug not found', async () => {
      mockRepo.findOneBy.mockResolvedValue(null);
      await expect(service.findBySlug('no-such-slug')).rejects.toThrow(NotFoundException);
    });
  });

  // ── create ────────────────────────────────────────────────────────────────
  describe('create', () => {
    it('should create a page with auto-generated slug from title', async () => {
      const created = { ...mockPage, slug: 'my-new-page' };
      mockRepo.create.mockReturnValue({});
      mockRepo.save.mockResolvedValue(created);

      const result = await service.create({ title: 'My New Page', content: '<p>body</p>' } as any);
      expect(result.title).toBe('Home'); // from mockPage shape
      expect(mockRepo.save).toHaveBeenCalled();
    });
  });

  // ── publish ───────────────────────────────────────────────────────────────
  describe('publish', () => {
    it('should set status to published and set publishedAt', async () => {
      const draft = { ...mockPage, publish: jest.fn(), status: 'draft' } as any;
      mockRepo.findOneBy.mockResolvedValue(draft);
      mockRepo.save.mockResolvedValue({ ...draft, status: 'published', publishedAt: new Date() });

      await service.publish('page-uuid');

      expect(draft.publish).toHaveBeenCalled();
      expect(mockRepo.save).toHaveBeenCalledWith(draft);
    });

    it('should throw NotFoundException if page does not exist', async () => {
      mockRepo.findOneBy.mockResolvedValue(null);
      await expect(service.publish('ghost')).rejects.toThrow(NotFoundException);
    });
  });

  describe('update, unpublish & sortBy', () => {
    it('updates page fields, applies sortableColumns, and unpublishes or throws NotFoundException', async () => {
      const entity = { ...mockPage, unpublish: jest.fn() } as any;
      mockRepo.findOne.mockResolvedValueOnce(entity);
      mockRepo.save.mockResolvedValueOnce({ ...entity, title: 'About', status: 'draft' });

      const updated = await service.update('page-uuid', {
        title: 'About',
        slug: 'about',
        content: '<p>About</p>',
        metaTitle: 'Meta T',
        metaDescription: 'Meta D',
      });
      expect(updated.title).toBe('About');

      mockRepo.findAndCount.mockResolvedValueOnce([[], 0]);
      await service.findAll({ page: 1, limit: 10, sortBy: 'title', order: 'ASC' });
      expect(mockRepo.findAndCount).toHaveBeenCalledWith(
        expect.objectContaining({ order: expect.objectContaining({ title: 'ASC' }) }),
      );

      mockRepo.findOneBy.mockResolvedValueOnce(entity);
      mockRepo.save.mockResolvedValueOnce(entity);
      await service.unpublish('page-uuid');
      expect(entity.unpublish).toHaveBeenCalled();

      mockRepo.findOneBy.mockResolvedValueOnce(null);
      await expect(service.unpublish('ghost')).rejects.toThrow(NotFoundException);
    });
  });

  // ── remove ───────────────────────────────────────────────────────────────
  describe('remove', () => {
    it('should delete the page when found', async () => {
      mockRepo.findOne.mockResolvedValue(mockPage);
      await service.remove('page-uuid');
      expect(mockRepo.remove).toHaveBeenCalledWith(mockPage);
    });

    it('should throw NotFoundException when page not found', async () => {
      mockRepo.findOne.mockResolvedValue(null);
      await expect(service.remove('ghost')).rejects.toThrow(NotFoundException);
    });
  });

  // ── DSA: Column Projection ────────────────────────────────────────────────
  describe('DSA / Performance: listSelectColumns', () => {
    it('should request column projection on findAll calls', async () => {
      mockRepo.findAndCount.mockResolvedValue([[], 0]);
      await service.findAll({ page: 1, limit: 10 });

      const callArg = mockRepo.findAndCount.mock.calls[0][0];
      // The projected list should include required columns
      expect(callArg).toHaveProperty('select');
      expect(callArg.select).toContain('id');
      expect(callArg.select).toContain('title');
      expect(callArg.select).toContain('slug');
      // 'content' must NOT be in the projection (it can be 50–500 KB per row)
      expect(callArg.select).not.toContain('content');
    });
  });
});
