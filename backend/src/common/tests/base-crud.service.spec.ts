import { NotFoundException } from '@nestjs/common';
import { AbstractCrudService } from '../services/base-crud.service';

// ── Minimal entity stub ──────────────────────────────────────────────────────
interface StubEntity { id: string; name: string; status: string; }
type StubCreate = { name: string };
type StubUpdate = { name?: string };

// ── Concrete test double extending the abstract base ─────────────────────────
class StubCrudService extends AbstractCrudService<StubEntity, StubEntity, StubCreate, StubUpdate> {
  protected readonly resourceName = 'Stub';
  protected toResponse(e: StubEntity) { return e; }
  protected applyCreateDto(e: StubEntity, dto: StubCreate) { e.name = dto.name; }
  protected applyUpdateDto(e: StubEntity, dto: StubUpdate) { if (dto.name) e.name = dto.name; }
}

function makeRepoMock(data: StubEntity[] = []) {
  return {
    findAndCount: jest.fn().mockResolvedValue([data, data.length]),
    findOne:      jest.fn().mockImplementation(({ where }: any) =>
      Promise.resolve(data.find((d) => d.id === where.id) ?? null)),
    create:       jest.fn().mockReturnValue({ id: '', name: '', status: 'active' }),
    save:         jest.fn().mockImplementation((e: StubEntity) => Promise.resolve(e)),
    remove:       jest.fn().mockResolvedValue(undefined),
  };
}

describe('AbstractCrudService', () => {
  let service: StubCrudService;
  let repoMock: ReturnType<typeof makeRepoMock>;

  const existing: StubEntity = { id: 'uuid-1', name: 'Item A', status: 'active' };

  beforeEach(() => {
    repoMock = makeRepoMock([existing]);
    service  = new StubCrudService(repoMock as any);
  });

  describe('findAll', () => {
    it('should return paginated results', async () => {
      const result = await service.findAll({ page: 1, limit: 10 });
      expect(result.data).toHaveLength(1);
      expect(result.total).toBe(1);
      expect(result.totalPages).toBe(1);
    });

    it('should cap limit at 100', async () => {
      await service.findAll({ page: 1, limit: 999 });
      expect(repoMock.findAndCount).toHaveBeenCalledWith(
        expect.objectContaining({ take: 100 }),
      );
    });
  });

  describe('findById', () => {
    it('should return the entity when found', async () => {
      const result = await service.findById('uuid-1');
      expect(result.name).toBe('Item A');
    });

    it('should throw NotFoundException when not found', async () => {
      repoMock.findOne.mockResolvedValueOnce(null);
      await expect(service.findById('missing')).rejects.toThrow(NotFoundException);
    });
  });

  describe('create', () => {
    it('should apply the DTO and save a new entity', async () => {
      repoMock.save.mockResolvedValueOnce({ id: 'uuid-2', name: 'Item B', status: 'draft' });
      const result = await service.create({ name: 'Item B' });
      expect(result.name).toBe('Item B');
      expect(repoMock.save).toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('should update and return the entity', async () => {
      repoMock.findOne.mockResolvedValue(existing);
      repoMock.save.mockResolvedValueOnce({ ...existing, name: 'Updated' });
      const result = await service.update('uuid-1', { name: 'Updated' });
      expect(result.name).toBe('Updated');
    });

    it('should throw NotFoundException when entity missing', async () => {
      repoMock.findOne.mockResolvedValueOnce(null);
      await expect(service.update('missing', { name: 'X' })).rejects.toThrow(NotFoundException);
    });
    it('applies default sortableColumns on sortBy', async () => {
      await service.findAll({ page: 1, limit: 10, sortBy: 'createdAt', order: 'ASC' });
      expect(repoMock.findAndCount).toHaveBeenCalledWith(
        expect.objectContaining({ order: expect.objectContaining({ createdAt: 'ASC' }) }),
      );
    });
  });

  describe('remove', () => {
    it('should remove an existing entity', async () => {
      repoMock.findOne.mockResolvedValueOnce(existing);
      await service.remove('uuid-1');
      expect(repoMock.remove).toHaveBeenCalledWith(existing);
    });

    it('should throw NotFoundException when entity missing', async () => {
      repoMock.findOne.mockResolvedValueOnce(null);
      await expect(service.remove('missing')).rejects.toThrow(NotFoundException);
    });
  });
});
