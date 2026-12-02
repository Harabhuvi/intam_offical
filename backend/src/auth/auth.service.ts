import {
  Injectable,
  UnauthorizedException,
  Inject,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../users/users.service';
import { AuthTokensVO } from './value-objects/auth-tokens.vo';
import { serialiseUser } from '../common/serialisers/user.serialiser';
import { PASSWORD_HASHER } from './security/password-hasher.interface';
import type { IPasswordHasher } from './security/password-hasher.interface';
import type { IAuthService, AuthResult } from './interfaces/auth-service.interface';
import type { LoginDto } from './dto/login.dto';
import type { RegisterDto } from './dto/register.dto';
import type { ChangePasswordDto } from './dto/change-password.dto';
import type { PublicUser } from '../common/serialisers/user.serialiser';
import { InMemoryTokenStore } from './dsa/token-blacklist.service';

/**
 * AuthService — Module 1: Authentication (complete implementation)
 *
 * OOP Pillars:
 *  - Encapsulation   : Token-signing details (secrets, TTLs) are private methods.
 *                      Callers receive AuthTokensVO — a sealed immutable object.
 *  - Abstraction     : Depends on IPasswordHasher (not bcrypt) and IAuthService.
 *  - Polymorphism    : Any IPasswordHasher implementation works here.
 *  - DIP             : Depends on IPasswordHasher abstraction via injection token.
 *
 * SOLID:
 *  - SRP: Only handles authentication logic (not hashing, not user CRUD).
 *  - OCP: New auth providers extend the interface; this class stays closed.
 *  - LSP: Implements IAuthService fully; can substitute any IAuthService.
 *  - DIP: Injected IPasswordHasher; not coupled to bcrypt.
 *
 * DSA:
 *  - InMemoryTokenStore: Map<jti, expiry> for token blacklist (O(1) lookups).
 *  - LoginRateLimiter: sliding-window Map for brute-force protection.
 *
 * REST Endpoints:
 *   POST   /auth/login             → returns { tokens, user }
 *   POST   /auth/register          → returns { tokens, user }
 *   POST   /auth/refresh           → returns { accessToken, refreshToken, expiresIn }
 *   POST   /auth/logout            → revokes token, returns { message }
 *   GET    /auth/profile           → returns PublicUser
 *   PATCH  /auth/change-password   → returns { message }
 *
 * Complexity:
 *   - validateUser: O(log n) DB lookup by email (indexed) + O(1) bcrypt compare
 *   - login/register: O(log n) + O(1) JWT signing
 *   - logout: O(1) token blacklist insertion
 *   - isRevoked check in JWT strategy: O(1) Map.has()
 */
@Injectable()
export class AuthService implements IAuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly tokenStore: InMemoryTokenStore,
    @Inject(PASSWORD_HASHER)
    private readonly passwordHasher: IPasswordHasher,
  ) {}

  async validateUser(email: string, password: string): Promise<PublicUser> {
    const user = await this.usersService.findByEmailWithPassword(email);
    if (!user) throw new UnauthorizedException('Invalid credentials');
    if (!user.isActive) throw new UnauthorizedException('Account is deactivated');

    const isValid = await this.passwordHasher.compare(password, user.password);
    if (!isValid) throw new UnauthorizedException('Invalid credentials');

    return serialiseUser(user);
  }

  async login(dto: LoginDto): Promise<AuthResult> {
    const publicUser = await this.validateUser(dto.email, dto.password);
    const tokens = this.generateTokens(publicUser);
    this.tokenStore.trackSession(publicUser.id);
    return { tokens, user: publicUser };
  }

  async register(dto: RegisterDto): Promise<AuthResult> {
    const hashed = await this.passwordHasher.hash(dto.password);
    const user = await this.usersService.create({ ...dto, password: hashed });
    const publicUser = serialiseUser(user);
    const tokens = this.generateTokens(publicUser);
    this.tokenStore.trackSession(publicUser.id);
    return { tokens, user: publicUser };
  }

  async refreshTokens(refreshToken: string): Promise<AuthTokensVO> {
    try {
      const payload = this.jwtService.verify(refreshToken, {
        secret: this.config.get<string>('app.jwt.refreshSecret'),
      }) as { sub: string; type?: string; jti?: string; exp?: number };

      if (payload.type !== 'refresh' || !payload.jti) {
        throw new UnauthorizedException('Invalid refresh token');
      }

      if (this.tokenStore.isRevoked(payload.jti)) {
        throw new UnauthorizedException('Refresh token has been revoked');
      }

      const user = await this.usersService.findById(payload.sub);
      if (!user.isActive) throw new UnauthorizedException('Account is deactivated');

      const expiresAt = payload.exp
        ? new Date(payload.exp * 1000)
        : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      this.tokenStore.revoke(payload.jti, expiresAt);

      return this.generateTokens(serialiseUser(user));
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
  }

  async logout(userId: string, token: string): Promise<{ message: string }> {
    // Decode without verification to extract JTI and expiry for blacklisting
    try {
      const decoded = this.jwtService.decode(token) as { jti?: string; exp?: number };
      if (decoded?.jti && decoded?.exp) {
        this.tokenStore.revoke(decoded.jti, new Date(decoded.exp * 1000));
      }
    } catch { /* ignore decode errors */ }
    this.tokenStore.removeSession(userId);
    return { message: 'Logged out successfully' };
  }

  async changePassword(
    userId: string,
    dto: ChangePasswordDto,
  ): Promise<{ message: string }> {
    const user = await this.usersService.findByIdWithPassword(userId);
    if (!user) throw new UnauthorizedException('User not found');

    const isValid = await this.passwordHasher.compare(dto.currentPassword, user.password);
    if (!isValid) throw new UnauthorizedException('Current password is incorrect');

    const hashed = await this.passwordHasher.hash(dto.newPassword);
    await this.usersService.updatePassword(userId, hashed);
    return { message: 'Password changed successfully' };
  }

  // ── Encapsulation: private token-building — no consumer touches this ──────
  private generateTokens(user: PublicUser): AuthTokensVO {
    const base    = { sub: user.id, email: user.email, role: user.role };
    const access  = this.signAccess({ ...base, type: 'access', jti: randomUUID() });
    const refresh = this.signRefresh({ ...base, type: 'refresh', jti: randomUUID() });
    return new AuthTokensVO(access, refresh, 900);
  }

  private signAccess(payload: object): string {
    return this.jwtService.sign(payload, {
      secret:    this.config.get<string>('app.jwt.secret'),
      expiresIn: this.config.get<string>('app.jwt.expiresIn', '15m'),
    });
  }

  private signRefresh(payload: object): string {
    return this.jwtService.sign(payload, {
      secret:    this.config.get<string>('app.jwt.refreshSecret'),
      expiresIn: this.config.get<string>('app.jwt.refreshExpires', '7d'),
    });
  }
}
