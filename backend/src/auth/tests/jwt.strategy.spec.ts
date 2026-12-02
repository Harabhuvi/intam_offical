import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthGuard } from '@nestjs/passport';
import * as bcrypt from 'bcryptjs';
import { JwtStrategy } from '../strategies/jwt.strategy';
import { LocalStrategy } from '../strategies/local.strategy';
import { UsersService } from '../../users/users.service';
import { InMemoryTokenStore } from '../dsa/token-blacklist.service';
import { BcryptPasswordHasher } from '../security/bcrypt-password-hasher';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

describe('JwtStrategy & BcryptPasswordHasher Security', () => {
  const activeUser = {
    id: 'user-uuid',
    email: 'admin@intam.com',
    firstName: 'Admin',
    lastName: 'User',
    role: 'admin',
    isActive: true,
    avatar: undefined,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  let tokenStore: InMemoryTokenStore;
  let mockUsersService: { findById: jest.Mock };
  let strategy: JwtStrategy;

  beforeEach(() => {
    tokenStore = new InMemoryTokenStore();
    mockUsersService = {
      findById: jest.fn().mockResolvedValue(activeUser),
    };
    const mockConfig = {
      get: jest.fn().mockReturnValue('test-access-secret'),
    } as unknown as ConfigService;

    strategy = new JwtStrategy(
      mockConfig,
      mockUsersService as unknown as UsersService,
      tokenStore,
    );
  });

  it('accepts valid access tokens and returns serialised public user', async () => {
    const user = await strategy.validate({
      sub: activeUser.id,
      email: activeUser.email,
      role: activeUser.role,
      type: 'access',
      jti: 'access-jti-1',
    });
    expect(user.email).toBe(activeUser.email);
    expect(user).not.toHaveProperty('password');
  });

  it('rejects refresh tokens presented as bearer access tokens', async () => {
    await expect(
      strategy.validate({
        sub: activeUser.id,
        email: activeUser.email,
        role: activeUser.role,
        type: 'refresh',
        jti: 'refresh-jti-1',
      }),
    ).rejects.toThrow(UnauthorizedException);
    expect(mockUsersService.findById).not.toHaveBeenCalled();
  });

  it('rejects tokens missing an explicit token type claim', async () => {
    await expect(
      strategy.validate({
        sub: activeUser.id,
        email: activeUser.email,
        role: activeUser.role,
        jti: 'legacy-jti',
      }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('rejects revoked access token JTIs', async () => {
    tokenStore.revoke('revoked-access-jti', new Date(Date.now() + 60_000));
    await expect(
      strategy.validate({
        sub: activeUser.id,
        email: activeUser.email,
        role: activeUser.role,
        type: 'access',
        jti: 'revoked-access-jti',
      }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('hashes with bcrypt cost 12 and verifies legacy cost 10 hashes', async () => {
    const hasher = new BcryptPasswordHasher();
    const newHash = await hasher.hash('StrongPass!123');
    expect(bcrypt.getRounds(newHash)).toBe(12);
    expect(await hasher.compare('StrongPass!123', newHash)).toBe(true);

    const legacyHash = await bcrypt.hash('LegacyPass!123', 10);
    expect(bcrypt.getRounds(legacyHash)).toBe(10);
    expect(await hasher.compare('LegacyPass!123', legacyHash)).toBe(true);
  });

  it('rejects inactive or missing users in JwtStrategy', async () => {
    mockUsersService.findById.mockResolvedValueOnce({ ...activeUser, isActive: false });
    await expect(
      strategy.validate({ sub: activeUser.id, email: activeUser.email, role: 'admin', type: 'access' }),
    ).rejects.toThrow(UnauthorizedException);

    mockUsersService.findById.mockRejectedValueOnce(new Error('not found'));
    await expect(
      strategy.validate({ sub: 'ghost', email: 'g@intam.com', role: 'viewer', type: 'access' }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('validates credentials in LocalStrategy and delegates protected routes in JwtAuthGuard', async () => {
    const validateUser = jest.fn().mockResolvedValueOnce(activeUser).mockResolvedValueOnce(null);
    const local = new LocalStrategy({ validateUser } as any);

    await expect(local.validate(activeUser.email, 'pass')).resolves.toEqual(activeUser);
    await expect(local.validate(activeUser.email, 'bad')).rejects.toThrow(UnauthorizedException);

    const reflector = { getAllAndOverride: jest.fn().mockReturnValue(false) } as any;
    const superProto = Object.getPrototypeOf(JwtAuthGuard.prototype);
    const spy = jest.spyOn(superProto, 'canActivate').mockReturnValue(true);
    const guard = new JwtAuthGuard(reflector);
    expect(guard.canActivate({ getHandler: () => ({}), getClass: () => ({}) } as any)).toBe(true);
    spy.mockRestore();
  });
});
