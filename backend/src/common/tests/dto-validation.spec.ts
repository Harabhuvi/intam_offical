import 'reflect-metadata';
import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { HttpException, HttpStatus } from '@nestjs/common';
import { QueryFailedError } from 'typeorm';
import { LoginDto } from '../../auth/dto/login.dto';
import { RegisterDto } from '../../auth/dto/register.dto';
import { ChangePasswordDto } from '../../auth/dto/change-password.dto';
import { RefreshTokenDto } from '../../auth/dto/refresh-token.dto';
import { CreateProductDto } from '../../products/dto/create-product.dto';
import { UpdateProductDto } from '../../products/dto/update-product.dto';
import { CreateProjectDto } from '../../projects/dto/create-project.dto';
import { UpdateProjectDto } from '../../projects/dto/update-project.dto';
import { CreateEnquiryDto } from '../../enquiries/dto/create-enquiry.dto';
import { CreateCareerDto } from '../../careers/dto/create-career.dto';
import { UpdateCareerDto } from '../../careers/dto/update-career.dto';
import { CreateServiceDto } from '../../services/dto/create-service.dto';
import { UpdateServiceDto } from '../../services/dto/update-service.dto';
import { CreatePageDto } from '../../pages/dto/create-page.dto';
import { UpdatePageDto } from '../../pages/dto/update-page.dto';
import { CreateUserDto } from '../../users/dto/create-user.dto';
import { UpdateUserDto } from '../../users/dto/update-user.dto';
import { CreateNotificationDto } from '../../notifications/dto/create-notification.dto';
import { UploadMediaDto } from '../../media/dto/upload-media.dto';
import { PaginationDto } from '../dto/pagination.dto';
import { ListQueryDto } from '../dto/list-query.dto';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { GlobalExceptionFilter } from '../filters/http-exception.filter';

describe('DTO Validation, JwtAuthGuard & GlobalExceptionFilter Edge Cases', () => {
  it.each([
    [LoginDto, { email: 'admin@intam.com', password: 'StrongPassword123' }, 0],
    [LoginDto, { email: 'not-an-email', password: 'short' }, 2],
    [LoginDto, { email: 'a@b.com', password: 'x'.repeat(129) }, 1],
    [RegisterDto, { firstName: 'A', lastName: 'B', email: 'u@intam.com', password: 'ValidPass123' }, 0],
    [ChangePasswordDto, { currentPassword: 'old', newPassword: 'ValidNewPassword1' }, 0],
    [RefreshTokenDto, { refreshToken: '' }, 1],
    [CreateProductDto, { name: 'Smart Lock', sortOrder: 2 }, 0],
    [UpdateProductDto, { name: 'Updated Lock' }, 0],
    [CreateProjectDto, { title: 'Site Alpha', startDate: 'invalid-date' }, 1],
    [UpdateProjectDto, { client: 'Apex' }, 0],
    [CreateEnquiryDto, { name: 'Sam', email: 'bad-email', subject: 'Hi', message: 'Details' }, 1],
    [CreateCareerDto, { title: 'Engineer', department: 'R&D', location: 'BLR', type: 'full-time' }, 0],
    [CreateCareerDto, { title: 'Engineer', department: 'R&D', location: 'BLR', type: 'invalid' }, 1],
    [UpdateCareerDto, { isRemote: true }, 0],
    [CreateServiceDto, { name: 'CCTV Setup', sortOrder: '3' }, 0],
    [UpdateServiceDto, { icon: 'shield' }, 0],
    [CreatePageDto, { title: 'About Us', slug: 'about-us' }, 0],
    [UpdatePageDto, { metaTitle: 'About' }, 0],
    [CreateUserDto, { firstName: 'A', lastName: 'B', email: 'a@b.com', password: 'Password1', role: 'editor' }, 0],
    [UpdateUserDto, { isActive: false, role: 'viewer' }, 0],
    [CreateNotificationDto, { title: 'Hi', body: 'Msg', type: 'info' }, 0],
    [UploadMediaDto, { folder: 'banners' }, 0],
    [PaginationDto, { page: '2', limit: '25' }, 0],
    [PaginationDto, { page: '0', limit: '150' }, 2],
    [ListQueryDto, { sortBy: 'createdAt', order: 'asc', status: 'published', search: 'lock' }, 0],
    [ListQueryDto, { sortBy: 'createdAt', order: 123, page: 1 }, 1],
  ])('validates %p input payloads', async (DtoClass, payload, expectedErrors) => {
    const dto = plainToInstance(DtoClass as any, payload) as object;
    const errors = await validate(dto);
    expect(errors).toHaveLength(expectedErrors);
  });

  it('JwtAuthGuard allows @Public() routes immediately without passport invocation', () => {
    const reflector = { getAllAndOverride: jest.fn().mockReturnValue(true) } as any;
    const guard = new JwtAuthGuard(reflector);
    const ctx = { getHandler: () => ({}), getClass: () => ({}) } as any;

    expect(guard.canActivate(ctx)).toBe(true);
    expect(reflector.getAllAndOverride).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['23503', HttpStatus.BAD_REQUEST],
    ['23502', HttpStatus.BAD_REQUEST],
    ['23514', HttpStatus.UNPROCESSABLE_ENTITY],
    ['57014', HttpStatus.GATEWAY_TIMEOUT],
    ['53300', HttpStatus.SERVICE_UNAVAILABLE],
    ['40P01', HttpStatus.CONFLICT],
  ])('GlobalExceptionFilter maps PostgreSQL code %s -> HTTP %i', (code, expectedStatus) => {
    const json = jest.fn();
    const status = jest.fn().mockReturnValue({ json });
    const host = {
      switchToHttp: () => ({
        getResponse: () => ({ status }),
        getRequest: () => ({ method: 'POST', url: '/api/v1/items' }),
      }),
    } as any;

    new GlobalExceptionFilter().catch(new QueryFailedError('QUERY', [], { code } as any), host);
    expect(status).toHaveBeenCalledWith(expectedStatus);
    expect(json).toHaveBeenCalledWith(expect.objectContaining({ success: false, statusCode: expectedStatus }));
  });

  it('GlobalExceptionFilter returns 500 without leaking unexpected Error messages', () => {
    const json = jest.fn();
    const status = jest.fn().mockReturnValue({ json });
    const host = {
      switchToHttp: () => ({
        getResponse: () => ({ status }),
        getRequest: () => ({ method: 'GET', url: '/api/v1/fail' }),
      }),
    } as any;

    new GlobalExceptionFilter().catch(new Error('sensitive internal stack info'), host);
    expect(status).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(json).toHaveBeenCalledWith(expect.objectContaining({ message: 'Internal server error' }));

    new GlobalExceptionFilter().catch(new HttpException({ custom: true }, 499), host);
    expect(status).toHaveBeenCalledWith(499);
    expect(json).toHaveBeenCalledWith(expect.objectContaining({ error: 'Error' }));

    new GlobalExceptionFilter().catch(new HttpException('Plain error', HttpStatus.BAD_REQUEST), host);
    expect(status).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
  });
});
