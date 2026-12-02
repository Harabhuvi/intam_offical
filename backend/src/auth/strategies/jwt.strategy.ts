import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../../users/users.service';
import { InMemoryTokenStore } from '../dsa/token-blacklist.service';
import { serialiseUser } from '../../common/serialisers/user.serialiser';

export interface JwtPayload {
  sub: string;
  email: string;
  role: string;
  type?: 'access' | 'refresh';
  jti?: string;
  exp?: number;
}

/**
 * JwtStrategy — validates Bearer JWTs on every protected route.
 *
 * Security checks:
 *  1. Rejects revoked tokens via InMemoryTokenStore.isRevoked(jti) — O(1) Map lookup.
 *  2. Verifies user still exists and isActive === true — O(log n) PK index lookup.
 *  3. Attaches serialised PublicUser to req.user (never exposes password hash).
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    private readonly usersService: UsersService,
    private readonly tokenStore: InMemoryTokenStore,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get('app.jwt.secret'),
    });
  }

  async validate(payload: JwtPayload) {
    if (payload.type !== 'access') {
      throw new UnauthorizedException('Invalid token type');
    }

    if (payload.jti && this.tokenStore.isRevoked(payload.jti)) {
      throw new UnauthorizedException('Token has been revoked');
    }

    const user = await this.usersService.findById(payload.sub).catch(() => null);
    if (!user || !user.isActive) {
      throw new UnauthorizedException('Account is inactive or no longer exists');
    }
    return serialiseUser(user);
  }
}
