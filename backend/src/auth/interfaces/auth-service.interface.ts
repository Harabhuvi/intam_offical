import type { LoginDto } from '../dto/login.dto';
import type { RegisterDto } from '../dto/register.dto';
import type { ChangePasswordDto } from '../dto/change-password.dto';
import type { AuthTokensVO } from '../../common/value-objects/auth-tokens.vo';
import type { PublicUser } from '../../common/serialisers/user.serialiser';

/**
 * Abstraction: The auth controller depends on this interface, not the concrete service.
 * DIP: High-level auth controller → low-level concrete AuthService.
 * Polymorphism: Future OAuth or SSO service implements IAuthService identically.
 */
export interface AuthResult {
  tokens: AuthTokensVO;
  user:   PublicUser;
}

export interface IAuthService {
  login(dto: LoginDto): Promise<AuthResult>;
  register(dto: RegisterDto): Promise<AuthResult>;
  validateUser(email: string, password: string): Promise<PublicUser>;
  refreshTokens(refreshToken: string): Promise<AuthTokensVO>;
  logout(userId: string, token: string): Promise<{ message: string }>;
  changePassword(userId: string, dto: ChangePasswordDto): Promise<{ message: string }>;
}

export const AUTH_SERVICE = Symbol('IAuthService');
