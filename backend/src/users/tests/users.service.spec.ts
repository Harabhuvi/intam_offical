import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException, ConflictException } from '@nestjs/common';
import { UsersService } from '../users.service';
import { User } from '../user.entity';

const mockUser: User = {
  id: 'user-uuid',
  email: 'test@intam.com',
  firstName: 'Test',
  lastName: 'User',
  role: 'viewer',
  password: 'hashed',
  isActive: true,
  avatar: undefined,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const mockRepo = {
  findAndCount: jest.fn().mockResolvedValue([[mockUser], 1]),
  findOneBy:    jest.fn(),
  createQueryBuilder: jest.fn().mockReturnValue({
    addSelect: jest.fn().mockReturnThis(),
    where:     jest.fn().mockReturnThis(),
    getOne:    jest.fn().mockResolvedValue(mockUser),
  }),
  create: jest.fn().mockReturnValue(mockUser),
  save:   jest.fn().mockResolvedValue(mockUser),
  update: jest.fn().mockResolvedValue({ affected: 1 }),
  remove: jest.fn().mockResolvedValue(undefined),
};

describe('UsersService', () => {
  let service: UsersService;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: getRepositoryToken(User), useValue: mockRepo },
      ],
    }).compile();
    service = module.get(UsersService);
    jest.clearAllMocks();
  });

  // ── findAll ───────────────────────────────────────────────────────────────
  describe('findAll', () => {
    it('should return paginated public users (no passwords)', async () => {
      mockRepo.findAndCount.mockResolvedValue([[mockUser], 1]);
      const result = await service.findAll({ page: 1, limit: 10 });
      expect(result.data).toHaveLength(1);
      expect(result.data[0]).not.toHaveProperty('password');
      expect(result.data[0]).toHaveProperty('fullName');
    });

    it('should apply role, isActive, search, and sortBy filters', async () => {
      mockRepo.findAndCount.mockResolvedValue([[mockUser], 1]);
      const result = await service.findAll({
        role: 'admin',
        isActive: true,
        search: 'test',
        sortBy: 'email',
        order: 'ASC',
      });
      expect(result.total).toBe(1);
    });
  });

  // ── findById ──────────────────────────────────────────────────────────────
  describe('findById', () => {
    it('should return user when found', async () => {
      mockRepo.findOneBy.mockResolvedValue(mockUser);
      const result = await service.findById('user-uuid');
      expect(result.id).toBe('user-uuid');
    });

    it('should throw NotFoundException when user is missing', async () => {
      mockRepo.findOneBy.mockResolvedValue(null);
      await expect(service.findById('missing')).rejects.toThrow(NotFoundException);
    });
  });

  // ── create ────────────────────────────────────────────────────────────────
  describe('create', () => {
    it('should throw ConflictException if email is already taken (PG unique violation)', async () => {
      mockRepo.create.mockReturnValue(mockUser);
      mockRepo.save.mockRejectedValue({ code: '23505' });
      await expect(
        service.create({ email: 'test@intam.com', password: 'x' } as any),
      ).rejects.toThrow(ConflictException);
    });

    it('should rethrow non-23505 errors from save', async () => {
      mockRepo.create.mockReturnValue(mockUser);
      mockRepo.save.mockRejectedValue(new Error('DB connection lost'));
      await expect(
        service.create({ email: 'new@intam.com', password: 'hashed' } as any),
      ).rejects.toThrow('DB connection lost');
    });

    it('should create and return a user when email is free', async () => {
      mockRepo.create.mockReturnValue(mockUser);
      mockRepo.save.mockResolvedValue(mockUser);

      const result = await service.create({ email: 'new@intam.com', password: 'hashed' } as any);
      expect(result.email).toBe('test@intam.com');
    });
  });

  // ── findByIdWithPassword ──────────────────────────────────────────────────
  describe('findByIdWithPassword', () => {
    it('should return user WITH password column using QueryBuilder', async () => {
      const qb = {
        addSelect: jest.fn().mockReturnThis(),
        where:     jest.fn().mockReturnThis(),
        getOne:    jest.fn().mockResolvedValue(mockUser),
      };
      mockRepo.createQueryBuilder.mockReturnValue(qb);

      const result = await service.findByIdWithPassword('user-uuid');

      expect(mockRepo.createQueryBuilder).toHaveBeenCalled();
      // addSelect is called with 'user.password' (single arg, no alias)
      expect(qb.addSelect).toHaveBeenCalledWith(
        expect.stringContaining('password'),
      );
      expect(result?.id).toBe('user-uuid');
      expect(result?.password).toBe('hashed');
    });

    it('should return null when user does not exist', async () => {
      const qb = {
        addSelect: jest.fn().mockReturnThis(),
        where:     jest.fn().mockReturnThis(),
        getOne:    jest.fn().mockResolvedValue(null),
      };
      mockRepo.createQueryBuilder.mockReturnValue(qb);

      const result = await service.findByIdWithPassword('ghost');
      expect(result).toBeNull();
    });
  });

  // ── updatePassword ────────────────────────────────────────────────────────
  describe('updatePassword', () => {
    it('should call repo.update with the new hashed password', async () => {
      mockRepo.update.mockResolvedValue({ affected: 1 });

      await service.updatePassword('user-uuid', 'new_hashed');

      expect(mockRepo.update).toHaveBeenCalledWith('user-uuid', { password: 'new_hashed' });
    });
  });

  // ── deactivate ────────────────────────────────────────────────────────────
  describe('deactivate', () => {
    it('should set isActive to false (Encapsulation: controlled state change)', async () => {
      const active = { ...mockUser, isActive: true };
      mockRepo.findOneBy.mockResolvedValue(active);
      mockRepo.save.mockResolvedValue({ ...active, isActive: false });

      const result = await service.deactivate('user-uuid');
      expect(result.isActive).toBe(false);
    });
  });

  // ── activate ──────────────────────────────────────────────────────────────
  describe('activate', () => {
    it('should set isActive to true', async () => {
      const inactive = { ...mockUser, isActive: false };
      mockRepo.findOneBy.mockResolvedValue(inactive);
      mockRepo.save.mockResolvedValue({ ...inactive, isActive: true });

      const result = await service.activate('user-uuid');
      expect(result.isActive).toBe(true);
    });
  });

  // ── update, remove & findByEmailWithPassword ──────────────────────────────
  describe('update, remove & findByEmailWithPassword', () => {
    it('loads user with password by email and supports update/remove', async () => {
      const qb = { addSelect: jest.fn().mockReturnThis(), where: jest.fn().mockReturnThis(), getOne: jest.fn().mockResolvedValue(mockUser) };
      mockRepo.createQueryBuilder.mockReturnValue(qb);
      expect((await service.findByEmailWithPassword('test@intam.com'))?.email).toBe('test@intam.com');

      mockRepo.findOneBy.mockResolvedValue(mockUser);
      mockRepo.save.mockResolvedValue({ ...mockUser, firstName: 'Updated' });
      const updated = await service.update('user-uuid', { firstName: 'Updated' });
      expect(updated.firstName).toBe('Updated');

      await service.remove('user-uuid');
      expect(mockRepo.remove).toHaveBeenCalledWith(mockUser);
    });
  });
});
