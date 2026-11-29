import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './user.entity';
import { serialiseUser, PublicUser } from '../common/serialisers/user.serialiser';
import type { IUsersService, UserListOptions } from './interfaces/users-service.interface';
import type { UpdateUserDto } from './dto/update-user.dto';
import type { PaginatedResult } from '../common/interfaces';
import { buildWhere, resolveOrder, resolvePaging } from '../common/utils/list-query.util';

/**
 * UsersService — OOP refactor with performance optimization.
 *
 * OOP Pillars:
 *  - Encapsulation  : findByEmailWithPassword is a private-ish method (no decorator
 *                     needed but only called by AuthService). Password never leaks.
 *  - Abstraction    : Implements IUsersService. Callers depend on interface.
 *  - SRP            : Only handles User CRUD; password hashing stays in AuthService.
 *  - OCP            : New user queries add methods without changing existing ones.
 *
 * ─── Performance Optimizations ───────────────────────────────────────────────
 *
 * 1. create() — eliminated redundant DB hit:
 *    BEFORE: findOneBy(email) → save(user) = 2 DB round-trips on the happy path.
 *    AFTER:  Attempt save() first; catch unique-constraint violation (PostgreSQL
 *            error code 23505) and throw ConflictException.
 *    - Happy path: 1 DB round-trip (down from 2).
 *    - Error path: 1 DB round-trip + constraint error (same as before on conflict).
 *    - Trade-off: Relies on the UNIQUE constraint on `email` (already present).
 *      This is correct — the DB enforces uniqueness anyway, so the pre-check
 *      was always redundant and only guarded against a race condition it didn't
 *      actually prevent (two concurrent creates could still both pass the check).
 *
 * 2. findAll() — column projection:
 *    BEFORE: SELECT * FROM users  (loads `password` even though select:false
 *            on the column should exclude it, and loads all other cols too).
 *    AFTER:  Explicit select(['id','firstName','lastName','email','role',
 *            'avatar','isActive','createdAt','updatedAt']) — never loads password,
 *            clear and intentional.
 *
 * 3. findById() — still loads the full user (needed for update/deactivate/activate).
 *    No projection here; callers that only need PublicUser receive serialiseUser(result).
 */
@Injectable()
export class UsersService implements IUsersService {
  constructor(
    @InjectRepository(User) private readonly repo: Repository<User>,
  ) {}

  private static readonly SORTABLE = ['createdAt', 'updatedAt', 'email', 'firstName', 'role'] as const;

  async findAll(options?: UserListOptions): Promise<PaginatedResult<PublicUser>> {
    const { page, limit, skip } = resolvePaging(options, 10, 100);

    const where = buildWhere<User>(
      {
        ...(options?.role !== undefined ? { role: options.role } : {}),
        ...(options?.isActive !== undefined ? { isActive: options.isActive } : {}),
      },
      ['email', 'firstName', 'lastName'],
      options?.search,
    );
    const hasWhere = Array.isArray(where) ? where.length > 0 : Object.keys(where).length > 0;
    const order    = options?.sortBy
      ? resolveOrder<User>(options, UsersService.SORTABLE, { createdAt: 'DESC' })
      : { createdAt: 'DESC' as const };

    /**
     * Explicit column projection — O(n × needed_cols) instead of O(n × all_cols).
     * Excludes the `password` column. Uses composite index (role, isActive) when filtered.
     */
    const [users, total] = await this.repo.findAndCount({
      select: ['id', 'firstName', 'lastName', 'email', 'role', 'avatar', 'isActive', 'createdAt', 'updatedAt'],
      ...(hasWhere ? { where } : {}),
      skip,
      take: limit,
      order,
    });

    return {
      data:       users.map(serialiseUser),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findById(id: string): Promise<User> {
    const user = await this.repo.findOneBy({ id });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async findByEmailWithPassword(email: string): Promise<User | null> {
    return this.repo
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('user.email = :email', { email })
      .getOne();
  }

  /** Used by AuthService.changePassword — loads password for verification. */
  async findByIdWithPassword(id: string): Promise<User | null> {
    return this.repo
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('user.id = :id', { id })
      .getOne();
  }

  /** Used by AuthService.changePassword — raw update without loading full entity. */
  async updatePassword(id: string, hashedPassword: string): Promise<void> {
    await this.repo.update(id, { password: hashedPassword } as any);
  }

  /**
   * BEFORE: findOneBy(email) check + save = 2 DB round-trips.
   * AFTER: attempt save() directly; catch PG unique violation (23505) → ConflictException.
   * Happy-path cost: 1 round-trip (down from 2). Atomically correct.
   */
  async create(data: Partial<User>): Promise<User> {
    try {
      const user = this.repo.create(data);
      return await this.repo.save(user);
    } catch (err: unknown) {
      // PostgreSQL unique violation error code
      const pgErr = err as { code?: string };
      if (pgErr?.code === '23505') {
        throw new ConflictException('Email already in use');
      }
      throw err;
    }
  }

  async update(id: string, dto: UpdateUserDto): Promise<PublicUser> {
    const user = await this.findById(id);
    Object.assign(user, dto);
    const saved = await this.repo.save(user);
    return serialiseUser(saved);
  }

  async remove(id: string): Promise<void> {
    const user = await this.findById(id);
    await this.repo.remove(user);
  }

  // ── Encapsulation: domain state-change methods ───────────────────────────
  async deactivate(id: string): Promise<PublicUser> {
    const user = await this.findById(id);
    user.isActive = false;
    return serialiseUser(await this.repo.save(user));
  }

  async activate(id: string): Promise<PublicUser> {
    const user = await this.findById(id);
    user.isActive = true;
    return serialiseUser(await this.repo.save(user));
  }
}
