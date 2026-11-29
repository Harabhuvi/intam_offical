import { BadRequestException, HttpException, HttpStatus } from '@nestjs/common';
import { QueryFailedError } from 'typeorm';
import { escapeLike, resolveOrder, buildWhere, resolvePaging } from '../utils/list-query.util';
import { RolesGuard } from '../guards/roles.guard';
import { GlobalExceptionFilter } from '../filters/http-exception.filter';

describe('API Hardening Utilities & Guards', () => {
  // ── list-query.util ───────────────────────────────────────────────────────
  describe('list-query.util', () => {
    it('escapes SQL LIKE wildcards', () => {
      expect(escapeLike('100%_test\\x')).toBe('100\\%\\_test\\\\x');
    });

    it('accepts allow-listed sortBy and appends id tie-breaker', () => {
      const order = resolveOrder({ sortBy: 'title', order: 'DESC' }, ['title', 'createdAt'], { createdAt: 'DESC' });
      expect(order).toEqual({ title: 'DESC', id: 'ASC' });
    });

    it('rejects non-allow-listed sortBy with BadRequestException', () => {
      expect(() => resolveOrder({ sortBy: 'password' }, ['title', 'createdAt'], { createdAt: 'DESC' }))
        .toThrow(BadRequestException);
    });

    it('builds OR-ed ILIKE clauses combined with base filters', () => {
      const where = buildWhere({ status: 'published' }, ['title', 'slug'], 'intam');
      expect(Array.isArray(where)).toBe(true);
      expect(where).toHaveLength(2);
    });

    it('caps limit at maxLimit and floors page at 1', () => {
      expect(resolvePaging({ page: -5, limit: 999 }, 10, 100)).toEqual({ page: 1, limit: 100, skip: 0 });
    });
  });

  // ── RolesGuard ────────────────────────────────────────────────────────────
  describe('RolesGuard', () => {
    const makeCtx = (user: any) => ({
      getHandler: () => ({}),
      getClass:   () => ({}),
      switchToHttp: () => ({ getRequest: () => ({ user }) }),
    }) as any;

    it('allows @Public() routes without a user', () => {
      const reflector = { getAllAndOverride: jest.fn().mockReturnValueOnce(true) } as any;
      expect(new RolesGuard(reflector).canActivate(makeCtx(undefined))).toBe(true);
    });

    it('allows when no roles are required', () => {
      const reflector = { getAllAndOverride: jest.fn().mockReturnValueOnce(false).mockReturnValueOnce([]) } as any;
      expect(new RolesGuard(reflector).canActivate(makeCtx({ role: 'viewer' }))).toBe(true);
    });

    it('denies viewer on admin-only route', () => {
      const reflector = { getAllAndOverride: jest.fn().mockReturnValueOnce(false).mockReturnValueOnce(['admin']) } as any;
      expect(new RolesGuard(reflector).canActivate(makeCtx({ role: 'viewer' }))).toBe(false);
    });

    it('allows admin on admin-only route', () => {
      const reflector = { getAllAndOverride: jest.fn().mockReturnValueOnce(false).mockReturnValueOnce(['admin']) } as any;
      expect(new RolesGuard(reflector).canActivate(makeCtx({ role: 'admin' }))).toBe(true);
    });
  });

  // ── GlobalExceptionFilter ─────────────────────────────────────────────────
  describe('GlobalExceptionFilter', () => {
    const makeHost = () => {
      const json   = jest.fn();
      const status = jest.fn().mockReturnValue({ json });
      const host   = {
        switchToHttp: () => ({
          getResponse: () => ({ status }),
          getRequest:  () => ({ method: 'GET', url: '/api/v1/test' }),
        }),
      } as any;
      return { host, status, json };
    };

    it('maps PostgreSQL 23505 unique violation to 409 Conflict', () => {
      const { host, status, json } = makeHost();
      const err = new QueryFailedError('INSERT', [], { code: '23505' } as any);
      new GlobalExceptionFilter().catch(err, host);
      expect(status).toHaveBeenCalledWith(HttpStatus.CONFLICT);
      expect(json).toHaveBeenCalledWith(expect.objectContaining({ success: false, statusCode: 409 }));
    });

    it('maps PostgreSQL 22P02 invalid UUID to 400 Bad Request', () => {
      const { host, status } = makeHost();
      const err = new QueryFailedError('SELECT', [], { code: '22P02' } as any);
      new GlobalExceptionFilter().catch(err, host);
      expect(status).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    });

    it('normalizes HttpException into consistent error envelope', () => {
      const { host, status, json } = makeHost();
      new GlobalExceptionFilter().catch(new HttpException('Forbidden', HttpStatus.FORBIDDEN), host);
      expect(status).toHaveBeenCalledWith(403);
      expect(json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        statusCode: 403,
        message: 'Forbidden',
        path: '/api/v1/test',
      }));
    });
  });
});
