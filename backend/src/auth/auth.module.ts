import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigService } from '@nestjs/config';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtStrategy } from './strategies/jwt.strategy';
import { LocalStrategy } from './strategies/local.strategy';
import { UsersModule } from '../users/users.module';
import { BcryptPasswordHasher } from '../common/security/bcrypt-password-hasher';
import { PASSWORD_HASHER } from '../common/security/password-hasher.interface';
import { AUTH_SERVICE } from './interfaces/auth-service.interface';
import { InMemoryTokenStore, LoginRateLimiter } from './dsa/token-blacklist.service';

/**
 * DIP wiring: AuthModule binds the PASSWORD_HASHER token to BcryptPasswordHasher.
 * To switch to Argon2, change this binding — AuthService stays untouched.
 *
 * DSA wiring:
 *  - InMemoryTokenStore: Map-based JWT blacklist + Set-based session registry (O(1) lookups).
 *  - LoginRateLimiter:   Sliding-window Map for per-IP brute-force protection.
 */
@Module({
  imports: [
    UsersModule,
    PassportModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret:      config.get('app.jwt.secret'),
        signOptions: { expiresIn: config.get('app.jwt.expiresIn', '15m') },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    { provide: PASSWORD_HASHER, useClass: BcryptPasswordHasher },
    { provide: AUTH_SERVICE,    useClass: AuthService },
    JwtStrategy,
    LocalStrategy,
    InMemoryTokenStore,
    LoginRateLimiter,
  ],
  exports: [AuthService, AUTH_SERVICE, InMemoryTokenStore, LoginRateLimiter],
})
export class AuthModule {}
