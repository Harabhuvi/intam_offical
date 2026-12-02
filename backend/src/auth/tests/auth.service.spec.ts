import { Test } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UnauthorizedException } from '@nestjs/common';
import { AuthService } from '../auth.service';
import { UsersService } from '../../users/users.service';
import { InMemoryTokenStore } from '../dsa/token-blacklist.service';
import { PASSWORD_HASHER } from '../security/password-hasher.interface';
import type { IPasswordHasher } from '../security/password-hasher.interface';

// ── Stubs ────────────────────────────────────────────────────────────────────
const mockUser = {
  id: 'user-uuid',
  email: 'test@intam.com',
  firstName: 'Test',
  lastName: 'User',
  role: 'viewer',
  isActive: true,
  avatar: undefined,
  password: 'hashed_password',
  createdAt: new Date(),
  updatedAt: new Date(),
};

const mockUsersService = {
  findByEmailWithPassword: jest.fn(),
  findByIdWithPassword:    jest.fn(),
  findById:                jest.fn(),
  create:                  jest.fn(),
  updatePassword:          jest.fn(),
};

const mockJwtService = {
  sign:   jest.fn().mockReturnValue('mock_jwt_token'),
  verify: jest.fn(),
  decode: jest.fn(),
};

const mockConfigService = {
  get: jest.fn().mockReturnValue('mock_secret'),
};

const mockPasswordHasher: IPasswordHasher = {
  hash:    jest.fn().mockResolvedValue('hashed_password'),
  compare: jest.fn(),
};

const mockTokenStore = {
  trackSession:  jest.fn(),
  removeSession: jest.fn(),
  revoke:        jest.fn(),
  isRevoked:     jest.fn().mockReturnValue(false),
};

// ── Helper: build AuthService with optional overrides ───────────────────────
async function buildService(overrides: Record<string, unknown> = {}) {
  const module = await Test.createTestingModule({
    providers: [
      AuthService,
      { provide: UsersService,         useValue: { ...mockUsersService, ...overrides } },
      { provide: JwtService,           useValue: mockJwtService },
      { provide: ConfigService,        useValue: mockConfigService },
      { provide: InMemoryTokenStore,   useValue: mockTokenStore },
      { provide: PASSWORD_HASHER,      useValue: mockPasswordHasher },
    ],
  }).compile();
  return module.get(AuthService);
}

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(async () => {
    service = await buildService();
    jest.clearAllMocks();
  });

  // ── validateUser ──────────────────────────────────────────────────────────
  describe('validateUser', () => {
    it('should return public user when credentials are valid', async () => {
      mockUsersService.findByEmailWithPassword.mockResolvedValue(mockUser);
      (mockPasswordHasher.compare as jest.Mock).mockResolvedValue(true);

      const result = await service.validateUser('test@intam.com', 'password');

      expect(result).not.toHaveProperty('password');
      expect(result.email).toBe('test@intam.com');
      expect(result.fullName).toBe('Test User');
    });

    it('should throw UnauthorizedException when user not found', async () => {
      mockUsersService.findByEmailWithPassword.mockResolvedValue(null);
      await expect(service.validateUser('x@x.com', 'pw')).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException when account is deactivated', async () => {
      mockUsersService.findByEmailWithPassword.mockResolvedValue({ ...mockUser, isActive: false });
      await expect(service.validateUser('test@intam.com', 'pw')).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException when password is wrong', async () => {
      mockUsersService.findByEmailWithPassword.mockResolvedValue(mockUser);
      (mockPasswordHasher.compare as jest.Mock).mockResolvedValue(false);
      await expect(service.validateUser('test@intam.com', 'wrong')).rejects.toThrow(UnauthorizedException);
    });
  });

  // ── login ─────────────────────────────────────────────────────────────────
  describe('login', () => {
    it('should return tokens and public user', async () => {
      mockUsersService.findByEmailWithPassword.mockResolvedValue(mockUser);
      (mockPasswordHasher.compare as jest.Mock).mockResolvedValue(true);

      const result = await service.login({ email: 'test@intam.com', password: 'pw' });

      expect(result.tokens.accessToken).toBe('mock_jwt_token');
      expect(result.tokens.expiresIn).toBe(900);
      expect(result.user).not.toHaveProperty('password');
    });

    it('should track session on successful login', async () => {
      mockUsersService.findByEmailWithPassword.mockResolvedValue(mockUser);
      (mockPasswordHasher.compare as jest.Mock).mockResolvedValue(true);

      await service.login({ email: 'test@intam.com', password: 'pw' });

      expect(mockTokenStore.trackSession).toHaveBeenCalledWith(mockUser.id);
    });

    it('should embed explicit token types and unique JTIs for access and refresh tokens', async () => {
      mockUsersService.findByEmailWithPassword.mockResolvedValue(mockUser);
      (mockPasswordHasher.compare as jest.Mock).mockResolvedValue(true);

      await service.login({ email: 'test@intam.com', password: 'pw' });

      expect(mockJwtService.sign).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({ sub: mockUser.id, type: 'access', jti: expect.any(String) }),
        expect.any(Object),
      );
      expect(mockJwtService.sign).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({ sub: mockUser.id, type: 'refresh', jti: expect.any(String) }),
        expect.any(Object),
      );
      const accessJti = mockJwtService.sign.mock.calls[0][0].jti;
      const refreshJti = mockJwtService.sign.mock.calls[1][0].jti;
      expect(accessJti).not.toBe(refreshJti);
    });
  });

  // ── register ──────────────────────────────────────────────────────────────
  describe('register', () => {
    it('should hash the password and create user, then return tokens', async () => {
      mockUsersService.create.mockResolvedValue(mockUser);
      (mockPasswordHasher.hash as jest.Mock).mockResolvedValue('hashed_pw');

      const result = await service.register({
        firstName: 'Test', lastName: 'User',
        email: 'test@intam.com', password: 'plaintext',
      });

      expect(mockPasswordHasher.hash).toHaveBeenCalledWith('plaintext');
      expect(mockUsersService.create).toHaveBeenCalledWith(
        expect.objectContaining({ password: 'hashed_pw' }),
      );
      expect(result.tokens).toBeDefined();
    });
  });

  // ── refreshTokens ─────────────────────────────────────────────────────────
  describe('refreshTokens', () => {
    it('should rotate tokens and revoke the consumed refresh JTI', async () => {
      const fakeExp = Math.floor(Date.now() / 1000) + 3600;
      mockJwtService.verify.mockReturnValue({
        sub: mockUser.id,
        type: 'refresh',
        jti: 'refresh-jti-1',
        exp: fakeExp,
      });
      mockTokenStore.isRevoked.mockReturnValue(false);
      mockUsersService.findById.mockResolvedValue(mockUser);

      const rotated = await service.refreshTokens('valid.refresh.token');

      expect(rotated.accessToken).toBe('mock_jwt_token');
      expect(mockTokenStore.revoke).toHaveBeenCalledWith('refresh-jti-1', expect.any(Date));
    });

    it('should reject a revoked refresh token with UnauthorizedException', async () => {
      mockJwtService.verify.mockReturnValue({
        sub: mockUser.id,
        type: 'refresh',
        jti: 'revoked-jti',
        exp: 9999999999,
      });
      mockTokenStore.isRevoked.mockReturnValueOnce(true);

      await expect(service.refreshTokens('revoked.refresh.token')).rejects.toThrow(UnauthorizedException);
      expect(mockUsersService.findById).not.toHaveBeenCalled();
    });

    it('should reject an access token or token missing type/jti', async () => {
      mockJwtService.verify.mockReturnValue({
        sub: mockUser.id,
        type: 'access',
        jti: 'access-jti-1',
        exp: 9999999999,
      });

      await expect(service.refreshTokens('access.token.used.for.refresh')).rejects.toThrow(UnauthorizedException);
      expect(mockUsersService.findById).not.toHaveBeenCalled();
    });
  });

  // ── logout ────────────────────────────────────────────────────────────────
  describe('logout', () => {
    it('should decode the token and revoke the JTI if present', async () => {
      const fakeExp = Math.floor(Date.now() / 1000) + 900;
      mockJwtService.decode.mockReturnValue({ jti: 'test-jti', exp: fakeExp });

      const result = await service.logout('user-uuid', 'some.jwt.token');

      expect(mockJwtService.decode).toHaveBeenCalledWith('some.jwt.token');
      expect(mockTokenStore.revoke).toHaveBeenCalledWith(
        'test-jti',
        expect.any(Date),
      );
      expect(mockTokenStore.removeSession).toHaveBeenCalledWith('user-uuid');
      expect(result.message).toBe('Logged out successfully');
    });

    it('should still succeed even when token decode returns no jti', async () => {
      mockJwtService.decode.mockReturnValue({});

      const result = await service.logout('user-uuid', 'malformed');

      expect(mockTokenStore.revoke).not.toHaveBeenCalled();
      expect(result.message).toBe('Logged out successfully');
    });
  });

  // ── changePassword ────────────────────────────────────────────────────────
  describe('changePassword', () => {
    it('should update password when current password is correct', async () => {
      mockUsersService.findByIdWithPassword.mockResolvedValue(mockUser);
      (mockPasswordHasher.compare as jest.Mock).mockResolvedValue(true);
      (mockPasswordHasher.hash as jest.Mock).mockResolvedValue('new_hashed');
      mockUsersService.updatePassword.mockResolvedValue(undefined);

      const result = await service.changePassword('user-uuid', {
        currentPassword: 'old_pw',
        newPassword:     'new_pw',
      });

      expect(mockPasswordHasher.compare).toHaveBeenCalledWith('old_pw', 'hashed_password');
      expect(mockPasswordHasher.hash).toHaveBeenCalledWith('new_pw');
      expect(mockUsersService.updatePassword).toHaveBeenCalledWith('user-uuid', 'new_hashed');
      expect(result.message).toBe('Password changed successfully');
    });

    it('should throw UnauthorizedException when current password is wrong', async () => {
      mockUsersService.findByIdWithPassword.mockResolvedValue(mockUser);
      (mockPasswordHasher.compare as jest.Mock).mockResolvedValue(false);

      await expect(
        service.changePassword('user-uuid', { currentPassword: 'wrong', newPassword: 'new' }),
      ).rejects.toThrow(UnauthorizedException);

      expect(mockUsersService.updatePassword).not.toHaveBeenCalled();
    });

    it('should throw UnauthorizedException when user not found', async () => {
      mockUsersService.findByIdWithPassword.mockResolvedValue(null);

      await expect(
        service.changePassword('ghost', { currentPassword: 'any', newPassword: 'new' }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  // ── Polymorphism contract ─────────────────────────────────────────────────
  describe('OOP contract — IPasswordHasher polymorphism', () => {
    it('should work with any IPasswordHasher implementation', async () => {
      const argon2Hasher: IPasswordHasher = {
        hash:    jest.fn().mockResolvedValue('argon2_hash'),
        compare: jest.fn().mockResolvedValue(true),
      };

      const module = await Test.createTestingModule({
        providers: [
          AuthService,
          { provide: UsersService,       useValue: mockUsersService },
          { provide: JwtService,         useValue: mockJwtService },
          { provide: ConfigService,      useValue: mockConfigService },
          { provide: InMemoryTokenStore, useValue: mockTokenStore },
          { provide: PASSWORD_HASHER,    useValue: argon2Hasher },
        ],
      }).compile();

      const authService = module.get(AuthService);
      mockUsersService.findByEmailWithPassword.mockResolvedValue(mockUser);

      const result = await authService.validateUser('test@intam.com', 'pw');
      expect(argon2Hasher.compare).toHaveBeenCalled();
      expect(result.email).toBe('test@intam.com');
    });
  });
});
