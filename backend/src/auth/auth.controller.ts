import {
  Controller, Post, Body, Get, Request,
  HttpCode, HttpStatus, Inject, Patch,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { AUTH_SERVICE } from './interfaces/auth-service.interface';
import type { IAuthService } from './interfaces/auth-service.interface';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { Public, Auth, CurrentUser, ApiCommonErrors } from '../common/decorators';

@ApiTags('Authentication')
@ApiCommonErrors()
@Controller('auth')
export class AuthController {
  constructor(
    @Inject(AUTH_SERVICE) private readonly authService: IAuthService,
  ) {}

  @Public()
  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Authenticate with email and password (10 req/min)' })
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Public()
  @Throttle({ default: { ttl: 60_000, limit: 5 } })
  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Register a new user account (5 req/min)' })
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Public()
  @Throttle({ default: { ttl: 60_000, limit: 20 } })
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Rotate tokens using a valid refresh token' })
  refresh(@Body() dto: RefreshTokenDto) {
    return this.authService.refreshTokens(dto.refreshToken);
  }

  @Auth()
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Logout and revoke current session' })
  logout(@CurrentUser() user: any, @Request() req: any) {
    const authHeader = (req.headers.authorization as string) ?? '';
    const token = authHeader.replace(/^Bearer\s+/i, '').trim();
    return this.authService.logout(user.id, token);
  }

  @Auth()
  @Get('profile')
  @ApiOperation({ summary: 'Get authenticated user profile' })
  profile(@CurrentUser() user: any) {
    return user;
  }

  @Auth()
  @Throttle({ default: { ttl: 60_000, limit: 5 } })
  @Patch('change-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Change password (requires current password)' })
  changePassword(@CurrentUser() user: any, @Body() dto: ChangePasswordDto) {
    return this.authService.changePassword(user.id, dto);
  }
}
