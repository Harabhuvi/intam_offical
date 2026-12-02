import 'reflect-metadata';
import { ForbiddenException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { AdminController } from '../../admin/admin.controller';
import { AuthController } from '../../auth/auth.controller';
import { CareersController, ListCareersQueryDto } from '../../careers/careers.controller';
import { EnquiriesController } from '../../enquiries/enquiries.controller';
import { HealthController } from '../../health/health.controller';
import { MediaController, ListMediaQueryDto } from '../../media/media.controller';
import { NotificationsController, ListNotificationsQueryDto } from '../../notifications/notifications.controller';
import { PagesController } from '../../pages/pages.controller';
import { ProductsController } from '../../products/products.controller';
import { ProjectsController, ListProjectsQueryDto } from '../../projects/projects.controller';
import { ServicesController } from '../../services/services.controller';
import { UsersController, ListUsersQueryDto } from '../../users/users.controller';

describe('API Controllers Unit Suite', () => {
  it('AdminController delegates getStats and getDashboard', async () => {
    const svc = { getStats: jest.fn().mockResolvedValue({ users: 5 }) } as any;
    const ctrl = new AdminController(svc);
    expect(await ctrl.getStats()).toEqual({ users: 5 });
    expect(await ctrl.getDashboard()).toEqual({ users: 5 });
    expect(svc.getStats).toHaveBeenCalledTimes(2);
  });

  it('AuthController forwards login, register, refresh, logout token extraction, profile, and changePassword', async () => {
    const svc = {
      login: jest.fn().mockResolvedValue({ accessToken: 'a' }),
      register: jest.fn().mockResolvedValue({ id: 'u1' }),
      refreshTokens: jest.fn().mockResolvedValue({ accessToken: 'b' }),
      logout: jest.fn().mockResolvedValue(undefined),
      changePassword: jest.fn().mockResolvedValue(undefined),
    } as any;
    const ctrl = new AuthController(svc);
    const user = { id: 'u1', email: 'a@b.com' };

    await ctrl.login({ email: 'a@b.com', password: 'pw' } as any);
    await ctrl.register({ email: 'a@b.com' } as any);
    await ctrl.refresh({ refreshToken: 'rt-1' });
    await ctrl.logout(user, { headers: { authorization: 'Bearer tok-123' } });
    await ctrl.logout(user, { headers: {} });
    expect(ctrl.profile(user)).toBe(user);
    await ctrl.changePassword(user, { currentPassword: 'old', newPassword: 'new' } as any);

    expect(svc.logout).toHaveBeenNthCalledWith(1, 'u1', 'tok-123');
    expect(svc.logout).toHaveBeenNthCalledWith(2, 'u1', '');
    expect(svc.refreshTokens).toHaveBeenCalledWith('rt-1');
  });

  it('HealthController executes liveness, readiness, and full health indicators', async () => {
    const health = { check: jest.fn(async (fns: Array<() => any>) => Promise.all(fns.map((f) => f()))) } as any;
    const db = { pingCheck: jest.fn().mockResolvedValue({ database: { status: 'up' } }) } as any;
    const memory = {
      checkHeap: jest.fn().mockResolvedValue({ heap: { status: 'up' } }),
      checkRSS: jest.fn().mockResolvedValue({ rss: { status: 'up' } }),
    } as any;
    const ctrl = new HealthController(health, db, memory, {} as any);

    await ctrl.check();
    await ctrl.live();
    await ctrl.ready();

    expect(db.pingCheck).toHaveBeenCalledTimes(2);
    expect(memory.checkHeap).toHaveBeenCalledTimes(2);
    expect(memory.checkRSS).toHaveBeenCalledTimes(1);
  });

  it('MediaController lists, finds, uploads, and removes assets', async () => {
    const svc = {
      findAll: jest.fn().mockResolvedValue({ data: [], total: 0 }),
      findById: jest.fn().mockResolvedValue({ id: 'm1' }),
      upload: jest.fn().mockResolvedValue({ id: 'm1' }),
      remove: jest.fn().mockResolvedValue(undefined),
    } as any;
    const ctrl = new MediaController(svc);
    const file = { originalname: 'a.png' } as any;

    await ctrl.findAll({ folder: 'hero' });
    await ctrl.findOne('m1');
    await ctrl.upload(file, { folder: 'banners' });
    await ctrl.remove('m1');

    expect(svc.upload).toHaveBeenCalledWith(file, 'banners');
    expect(svc.remove).toHaveBeenCalledWith('m1');
  });

  it('NotificationsController enforces ownership on findByUser and delegates other endpoints', async () => {
    const svc = {
      findAll: jest.fn().mockResolvedValue({ data: [] }),
      findByUser: jest.fn().mockResolvedValue({ data: [] }),
      findById: jest.fn().mockResolvedValue({ id: 'n1' }),
      dispatch: jest.fn().mockResolvedValue({ id: 'n1' }),
      markRead: jest.fn().mockResolvedValue({ id: 'n1' }),
      remove: jest.fn().mockResolvedValue(undefined),
    } as any;
    const ctrl = new NotificationsController(svc);

    await ctrl.findAll({ isRead: false });
    await ctrl.findByUser('u1', {}, { id: 'u1', role: 'viewer' });
    await ctrl.findByUser('u2', {}, { id: 'u1', role: 'admin' });
    expect(() => ctrl.findByUser('u2', {}, { id: 'u1', role: 'viewer' })).toThrow(ForbiddenException);
    await ctrl.findOne('n1');
    await ctrl.dispatch({ title: 'T', body: 'B', type: 'info' });
    await ctrl.markRead('n1');
    await ctrl.remove('n1');

    expect(svc.findByUser).toHaveBeenCalledTimes(2);
    expect(svc.remove).toHaveBeenCalledWith('n1');
  });

  it('UsersController delegates all endpoints including me()', async () => {
    const svc = {
      findAll: jest.fn().mockResolvedValue({ data: [] }),
      findById: jest.fn().mockResolvedValue({ id: 'u1' }),
      update: jest.fn().mockResolvedValue({ id: 'u1' }),
      deactivate: jest.fn().mockResolvedValue({ id: 'u1' }),
      activate: jest.fn().mockResolvedValue({ id: 'u1' }),
      remove: jest.fn().mockResolvedValue(undefined),
    } as any;
    const ctrl = new UsersController(svc);
    const user = { id: 'u1' };

    expect(ctrl.me(user)).toBe(user);
    await ctrl.findAll({ role: 'admin', isActive: true });
    await ctrl.findOne('u1');
    await ctrl.update('u1', { firstName: 'Updated' });
    await ctrl.deactivate('u1');
    await ctrl.activate('u1');
    await ctrl.remove('u1');

    expect(svc.activate).toHaveBeenCalledWith('u1');
    expect(svc.deactivate).toHaveBeenCalledWith('u1');
  });

  it('Content & Enquiry controllers delegate CRUD and workflow actions', async () => {
    const makeSvc = () => ({
      findAll: jest.fn().mockResolvedValue({ data: [] }),
      findById: jest.fn().mockResolvedValue({ id: '1' }),
      findBySlug: jest.fn().mockResolvedValue({ id: '1' }),
      findFeatured: jest.fn().mockResolvedValue([]),
      findOpen: jest.fn().mockResolvedValue([]),
      create: jest.fn().mockResolvedValue({ id: '1' }),
      submit: jest.fn().mockResolvedValue({ id: '1' }),
      update: jest.fn().mockResolvedValue({ id: '1' }),
      publish: jest.fn().mockResolvedValue({ id: '1' }),
      unpublish: jest.fn().mockResolvedValue({ id: '1' }),
      closePosting: jest.fn().mockResolvedValue({ id: '1' }),
      reopenPosting: jest.fn().mockResolvedValue({ id: '1' }),
      markRead: jest.fn().mockResolvedValue({ id: '1' }),
      markReplied: jest.fn().mockResolvedValue({ id: '1' }),
      archive: jest.fn().mockResolvedValue({ id: '1' }),
      remove: jest.fn().mockResolvedValue(undefined),
    }) as any;

    const careersSvc = makeSvc();
    const careers = new CareersController(careersSvc);
    await careers.findAll({});
    await careers.openPositions();
    await careers.findOne('1');
    await careers.create({} as any);
    await careers.update('1', {});
    await careers.close('1');
    await careers.reopen('1');
    await careers.remove('1');

    const enqSvc = makeSvc();
    const enq = new EnquiriesController(enqSvc);
    await enq.submit({} as any);
    await enq.findAll({});
    await enq.findOne('1');
    await enq.markRead('1');
    await enq.markReplied('1');
    await enq.archive('1');
    await enq.remove('1');

    const pagesSvc = makeSvc();
    const pages = new PagesController(pagesSvc);
    await pages.findAll({});
    await pages.findBySlug('home');
    await pages.findOne('1');
    await pages.create({} as any);
    await pages.update('1', {});
    await pages.publish('1');
    await pages.unpublish('1');
    await pages.remove('1');

    const prodSvc = makeSvc();
    const prod = new ProductsController(prodSvc);
    await prod.findAll({});
    await prod.findBySlug('lock');
    await prod.findOne('1');
    await prod.create({} as any);
    await prod.update('1', {});
    await prod.publish('1');
    await prod.unpublish('1');
    await prod.remove('1');

    const projSvc = makeSvc();
    const proj = new ProjectsController(projSvc);
    await proj.findAll({});
    await proj.featured();
    await proj.findOne('1');
    await proj.create({} as any);
    await proj.update('1', {});
    await proj.publish('1');
    await proj.unpublish('1');
    await proj.remove('1');

    const svcMgr = makeSvc();
    const services = new ServicesController(svcMgr);
    await services.findAll({});
    await services.findOne('1');
    await services.create({} as any);
    await services.update('1', {});
    await services.remove('1');

    expect(careersSvc.closePosting).toHaveBeenCalledWith('1');
    expect(enqSvc.markReplied).toHaveBeenCalledWith('1');
    expect(pagesSvc.unpublish).toHaveBeenCalledWith('1');
    expect(prodSvc.publish).toHaveBeenCalledWith('1');
    expect(projSvc.findFeatured).toHaveBeenCalled();
    expect(svcMgr.remove).toHaveBeenCalledWith('1');
  });

  it.each([
    [ListCareersQueryDto, { isRemote: 'true', department: 'Ops' }, 'isRemote', true],
    [ListCareersQueryDto, { isRemote: 'false' }, 'isRemote', false],
    [ListCareersQueryDto, { isRemote: true }, 'isRemote', true],
    [ListMediaQueryDto, { folder: 'banners', mediaType: 'image' }, 'folder', 'banners'],
    [ListNotificationsQueryDto, { isRead: 'true', type: 'info' }, 'isRead', true],
    [ListNotificationsQueryDto, { isRead: 'false' }, 'isRead', false],
    [ListNotificationsQueryDto, { isRead: false }, 'isRead', false],
    [ListProjectsQueryDto, { isFeatured: 'true' }, 'isFeatured', true],
    [ListProjectsQueryDto, { isFeatured: 'false' }, 'isFeatured', false],
    [ListProjectsQueryDto, { isFeatured: true }, 'isFeatured', true],
    [ListUsersQueryDto, { isActive: 'true', role: 'admin' }, 'isActive', true],
    [ListUsersQueryDto, { isActive: 'false' }, 'isActive', false],
    [ListUsersQueryDto, { isActive: false }, 'isActive', false],
  ])('transforms controller query DTO %p', (DtoClass, raw, field, expected) => {
    const instance = plainToInstance(DtoClass as any, raw) as Record<string, any>;
    expect(instance[field]).toBe(expected);
  });
});
