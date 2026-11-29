import { Injectable } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import type { IPasswordHasher } from './password-hasher.interface';

/**
 * Concrete implementation of IPasswordHasher using bcrypt.
 * Encapsulation: SALT_ROUNDS is private; callers never touch it.
 * OCP: To use argon2, create Argon2PasswordHasher; nothing else changes.
 */
@Injectable()
export class BcryptPasswordHasher implements IPasswordHasher {
  private readonly SALT_ROUNDS = 10;

  hash(plain: string): Promise<string> {
    return bcrypt.hash(plain, this.SALT_ROUNDS);
  }

  compare(plain: string, hashed: string): Promise<boolean> {
    return bcrypt.compare(plain, hashed);
  }
}
