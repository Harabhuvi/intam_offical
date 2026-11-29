import type { User } from '../user.entity';
import type { PublicUser } from '../../common/serialisers/user.serialiser';
import type { CreateUserDto } from '../dto/create-user.dto';
import type { UpdateUserDto } from '../dto/update-user.dto';
import type { PaginatedResult, ListOptions } from '../../common/interfaces';

export interface UserListOptions extends ListOptions {
  role?: 'admin' | 'editor' | 'viewer';
  isActive?: boolean;
}

/**
 * ISP: Split into read and write interfaces so callers import only what they need.
 * DIP: AuthService imports IUserReader; UsersController imports IUsersService.
 */
export interface IUserReader {
  findAll(options?: UserListOptions): Promise<PaginatedResult<PublicUser>>;
  findById(id: string): Promise<User>;
  findByEmailWithPassword(email: string): Promise<User | null>;
}

export interface IUsersService extends IUserReader {
  create(dto: CreateUserDto & { password: string }): Promise<User>;
  update(id: string, dto: UpdateUserDto): Promise<PublicUser>;
  remove(id: string): Promise<void>;
  deactivate(id: string): Promise<PublicUser>;
  activate(id: string): Promise<PublicUser>;
  /** Used by AuthService.changePassword — retrieves user WITH hashed password column */
  findByIdWithPassword(id: string): Promise<User | null>;
  /** Used by AuthService.changePassword — persists a new pre-hashed password */
  updatePassword(id: string, hashedPassword: string): Promise<void>;
}

export const USERS_SERVICE = Symbol('IUsersService');
