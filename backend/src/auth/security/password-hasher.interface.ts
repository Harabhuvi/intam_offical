/**
 * DIP: AuthService depends on this abstraction, not on bcrypt directly.
 * Polymorphism: We can swap bcrypt for argon2 without touching AuthService.
 */
export interface IPasswordHasher {
  hash(plain: string): Promise<string>;
  compare(plain: string, hashed: string): Promise<boolean>;
}

export const PASSWORD_HASHER = Symbol('IPasswordHasher');
