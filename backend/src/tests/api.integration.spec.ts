import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import * as request from 'supertest';
import { randomUUID } from 'crypto';

import { GlobalExceptionFilter } from '../common/filters/http-exception.filter';
import { ResponseInterceptor } from '../common/interceptors/response.interceptor';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { PASSWORD_HASHER } from '../common/security/password-hasher.interface';

import { AuthController } from '../auth/auth.controller';
import { AuthService } from '../auth/auth.service';
import { AUTH_SERVICE } from '../auth/interfaces/auth-service.interface';
import { JwtStrategy } from '../auth/strategies/jwt.strategy';
import { InMemoryTokenStore } from '../auth/dsa/token-blacklist.service';

import { UsersController } from '../users/users.controller';
import { UsersService } from '../users/users.service';
import { USERS_SERVICE } from '../users/interfaces/users-service.interface';

import { PagesController } from '../pages/pages.controller';
import { PagesService } from '../pages/pages.service';
import { ServicesController } from '../services/services.controller';
import { ServicesService } from '../services/services.service';
import { ProductsController } from '../products/products.controller';
import { ProductsService } from '../products/products.service';
import { ProjectsController } from '../projects/projects.controller';
import { ProjectsService } from '../projects/projects.service';
import { EnquiriesController } from '../enquiries/enquiries.controller';
import { ENQUIRY_SERVICE } from '../enquiries/interfaces/enquiry-service.interface';
import { CareersController } from '../careers/careers.controller';
import { CareersService } from '../careers/careers.service';
import { MediaController } from '../media/media.controller';
import { MediaService } from '../media/media.service';
import { NotificationsController } from '../notifications/notifications.controller';
import { NotificationsService } from '../notifications/notifications.service';
import { AdminController } from '../admin/admin.controller';
import { ADMIN_DASHBOARD_SERVICE } from '../admin/interfaces/admin-dashboard.interface';
import appConfig from '../config/app.config';

const ADMIN_ID  = '11111111-1111-4111-8111-111111111111';
const EDITOR_ID = '22222222-2222-4222-8222-222222222222';
const VIEWER_ID = '33333333-3333-4333-8333-333333333333';
const PAGE_ID   = '44444444-4444-4444-8444-444444444444';

describe('INTAM API v1 — Supertest Integration, Auth, RBAC & Validation', () => {
  let app: INestApplication;
  let jwtService: JwtService;
  let adminToken: string;
  let editorToken: string;
  let viewerToken: string;

  const userStore = new Map<string, any>([
    [ADMIN_ID,  { id: ADMIN_ID,  email: 'admin@intam.com',  firstName: 'Admin',  lastName: 'User', role: 'admin',  password: 'hashed:Password123!', isActive: true, createdAt: new Date(), updatedAt: new Date() }],
    [EDITOR_ID, { id: EDITOR_ID, email: 'editor@intam.com', firstName: 'Editor', lastName: 'User', role: 'editor', password: 'hashed:Password123!', isActive: true, createdAt: new Date(), updatedAt: new Date() }],
    [VIEWER_ID, { id: VIEWER_ID, email: 'viewer@intam.com', firstName: 'Viewer', lastName: 'User', role: 'viewer', password: 'hashed:Password123!', isActive: true, createdAt: new Date(), updatedAt: new Date() }],
  ]);

  const mockUsersService = {
    findAll: jest.fn(async () => ({ data: Array.from(userStore.values()).map(({ password, ...u }) => u), total: userStore.size, page: 1, limit: 10, totalPages: 1 })),
    findById: jest.fn(async (id: string) => userStore.get(id) ?? null),
    findByEmailWithPassword: jest.fn(async (email: string) => Array.from(userStore.values()).find((u) => u.email === email) ?? null),
    findByIdWithPassword: jest.fn(async (id: string) => userStore.get(id) ?? null),
    create: jest.fn(async (dto: any) => {
      const u = { id: randomUUID(), role: 'viewer', isActive: true, createdAt: new Date(), updatedAt: new Date(), ...dto };
      userStore.set(u.id, u);
      return u;
    }),
    update: jest.fn(async (id: string, dto: any) => ({ ...userStore.get(id), ...dto })),
    updatePassword: jest.fn(async () => undefined),
    deactivate: jest.fn(async (id: string) => ({ ...userStore.get(id), isActive: false })),
    activate: jest.fn(async (id: string) => ({ ...userStore.get(id), isActive: true })),
    remove: jest.fn(async () => undefined),
  };

  const paged = (items: any[]) => ({ data: items, total: items.length, page: 1, limit: 10, totalPages: 1 });

  beforeAll(async () => {
    const mod = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, load: [appConfig], ignoreEnvFile: true }),
        PassportModule.register({ defaultStrategy: 'jwt' }),
        JwtModule.registerAsync({
          inject: [ConfigService],
          useFactory: (cfg: ConfigService) => ({
            secret: cfg.get('app.jwt.secret', 'secret'),
            signOptions: { expiresIn: '15m' },
          }),
        }),
        ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 1000 }]),
      ],
      controllers: [
        AuthController, UsersController, PagesController, ServicesController,
        ProductsController, ProjectsController, EnquiriesController,
        CareersController, MediaController, NotificationsController, AdminController,
      ],
      providers: [
        { provide: APP_GUARD,       useClass: ThrottlerGuard },
        { provide: APP_GUARD,       useClass: JwtAuthGuard },
        { provide: APP_GUARD,       useClass: RolesGuard },
        { provide: APP_FILTER,      useClass: GlobalExceptionFilter },
        { provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },

        InMemoryTokenStore,
        JwtStrategy,
        AuthService,
        { provide: AUTH_SERVICE,    useExisting: AuthService },
        { provide: UsersService,    useValue: mockUsersService },
        { provide: USERS_SERVICE,   useValue: mockUsersService },
        {
          provide: PASSWORD_HASHER,
          useValue: {
            hash:    async (p: string) => `hashed:${p}`,
            compare: async (p: string, h: string) => h === `hashed:${p}`,
          },
        },
        {
          provide: PagesService,
          useValue: {
            findAll:    jest.fn(async () => paged([{ id: PAGE_ID, title: 'About', slug: 'about', status: 'published' }])),
            findBySlug: jest.fn(async (slug: string) => ({ id: PAGE_ID, title: 'About', slug, status: 'published' })),
            findById:   jest.fn(async (id: string) => ({ id, title: 'About', slug: 'about', status: 'published' })),
            create:     jest.fn(async (dto: any) => ({ id: PAGE_ID, ...dto, status: 'draft' })),
            update:     jest.fn(async (id: string, dto: any) => ({ id, ...dto })),
            publish:    jest.fn(async (id: string) => ({ id, status: 'published' })),
            remove:     jest.fn(async () => undefined),
          },
        },
        {
          provide: ServicesService,
          useValue: {
            findAll:  jest.fn(async () => paged([{ id: PAGE_ID, name: 'Cloud Engineering', slug: 'cloud' }])),
            findById: jest.fn(async (id: string) => ({ id, name: 'Cloud Engineering' })),
            create:   jest.fn(async (dto: any) => ({ id: PAGE_ID, ...dto })),
            update:   jest.fn(async (id: string, dto: any) => ({ id, ...dto })),
            remove:   jest.fn(async () => undefined),
          },
        },
        {
          provide: ProductsService,
          useValue: {
            findAll:    jest.fn(async () => paged([{ id: PAGE_ID, name: 'INTAM ERP', slug: 'intam-erp' }])),
            findBySlug: jest.fn(async (slug: string) => ({ id: PAGE_ID, name: 'INTAM ERP', slug })),
            findById:   jest.fn(async (id: string) => ({ id, name: 'INTAM ERP' })),
            create:     jest.fn(async (dto: any) => ({ id: PAGE_ID, ...dto })),
            update:     jest.fn(async (id: string, dto: any) => ({ id, ...dto })),
            publish:    jest.fn(async (id: string) => ({ id, status: 'published' })),
            remove:     jest.fn(async () => undefined),
          },
        },
        {
          provide: ProjectsService,
          useValue: {
            findAll:      jest.fn(async () => paged([{ id: PAGE_ID, title: 'FinTech Core', isFeatured: true }])),
            findFeatured: jest.fn(async () => [{ id: PAGE_ID, title: 'FinTech Core', isFeatured: true, status: 'published' }]),
            findById:     jest.fn(async (id: string) => ({ id, title: 'FinTech Core' })),
            create:       jest.fn(async (dto: any) => ({ id: PAGE_ID, ...dto })),
            update:       jest.fn(async (id: string, dto: any) => ({ id, ...dto })),
            publish:      jest.fn(async (id: string) => ({ id, status: 'published' })),
            remove:       jest.fn(async () => undefined),
          },
        },
        {
          provide: ENQUIRY_SERVICE,
          useValue: {
            submit:      jest.fn(async (dto: any) => ({ id: PAGE_ID, ...dto, status: 'new' })),
            findAll:     jest.fn(async () => paged([{ id: PAGE_ID, subject: 'Quote', status: 'new' }])),
            findById:    jest.fn(async (id: string) => ({ id, subject: 'Quote' })),
            markRead:    jest.fn(async (id: string) => ({ id, status: 'read' })),
            markReplied: jest.fn(async (id: string) => ({ id, status: 'replied' })),
            archive:     jest.fn(async (id: string) => ({ id, status: 'archived' })),
            remove:      jest.fn(async () => undefined),
          },
        },
        {
          provide: CareersService,
          useValue: {
            findAll:       jest.fn(async () => paged([{ id: PAGE_ID, title: 'Senior Engineer', status: 'active' }])),
            findOpen:      jest.fn(async () => [{ id: PAGE_ID, title: 'Senior Engineer', status: 'active' }]),
            findById:      jest.fn(async (id: string) => ({ id, title: 'Senior Engineer' })),
            create:        jest.fn(async (dto: any) => ({ id: PAGE_ID, ...dto })),
            update:        jest.fn(async (id: string, dto: any) => ({ id, ...dto })),
            closePosting:  jest.fn(async (id: string) => ({ id, status: 'closed' })),
            reopenPosting: jest.fn(async (id: string) => ({ id, status: 'active' })),
            remove:        jest.fn(async () => undefined),
          },
        },
        {
          provide: MediaService,
          useValue: {
            findAll:  jest.fn(async () => paged([{ id: PAGE_ID, filename: 'hero.png' }])),
            findById: jest.fn(async (id: string) => ({ id, filename: 'hero.png' })),
            upload:   jest.fn(async (file: any) => {
              if (!file) throw new (require('@nestjs/common').BadRequestException)('File is required');
              return { id: PAGE_ID, filename: file.originalname };
            }),
            remove:   jest.fn(async () => undefined),
          },
        },
        {
          provide: NotificationsService,
          useValue: {
            findAll:    jest.fn(async () => paged([{ id: PAGE_ID, title: 'Welcome', isRead: false }])),
            findByUser: jest.fn(async () => paged([{ id: PAGE_ID, title: 'Welcome', isRead: false }])),
            findById:   jest.fn(async (id: string) => ({ id, title: 'Welcome' })),
            dispatch:   jest.fn(async (dto: any) => ({ id: PAGE_ID, ...dto })),
            markRead:   jest.fn(async (id: string) => ({ id, isRead: true })),
            remove:     jest.fn(async () => undefined),
          },
        },
        {
          provide: ADMIN_DASHBOARD_SERVICE,
          useValue: {
            getStats: jest.fn(async () => ({ users: 3, activeUsers: 3, products: 5, projects: 4, services: 6, enquiries: 2, newEnquiries: 1, careers: 3, openCareers: 2, pages: 4, mediaFiles: 10, notifications: 8, unreadNotifications: 2 })),
          },
        },
      ],
    }).compile();

    app = mod.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true, transformOptions: { enableImplicitConversion: true } }));
    await app.init();

    jwtService  = mod.get(JwtService);
    adminToken  = jwtService.sign({ sub: ADMIN_ID,  email: 'admin@intam.com',  role: 'admin',  jti: randomUUID() });
    editorToken = jwtService.sign({ sub: EDITOR_ID, email: 'editor@intam.com', role: 'editor', jti: randomUUID() });
    viewerToken = jwtService.sign({ sub: VIEWER_ID, email: 'viewer@intam.com', role: 'viewer', jti: randomUUID() });
  });

  afterAll(async () => {
    await app.close();
  });

  // ── 1. Authentication & Token Revocation ─────────────────────────────────
  describe('Module 1: /api/v1/auth', () => {
    it('POST /auth/login returns 200 + wrapped { tokens, user } envelope', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: 'admin@intam.com', password: 'Password123!' })
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.tokens.accessToken).toBeDefined();
      expect(res.body.data.user).not.toHaveProperty('password');
    });

    it('POST /auth/login rejects invalid payload with 400 normalized error', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: 'not-an-email', password: '123', extraHackField: true })
        .expect(400);

      expect(res.body.success).toBe(false);
      expect(res.body.statusCode).toBe(400);
      expect(Array.isArray(res.body.message)).toBe(true);
    });

    it('GET /auth/profile returns 401 without Bearer token', async () => {
      await request(app.getHttpServer()).get('/api/v1/auth/profile').expect(401);
    });

    it('POST /auth/logout blacklists JWT jti so subsequent requests return 401', async () => {
      const login = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: 'viewer@intam.com', password: 'Password123!' })
        .expect(200);
      const token = login.body.data.tokens.accessToken;

      await request(app.getHttpServer())
        .get('/api/v1/auth/profile')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      await request(app.getHttpServer())
        .post('/api/v1/auth/logout')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      await request(app.getHttpServer())
        .get('/api/v1/auth/profile')
        .set('Authorization', `Bearer ${token}`)
        .expect(401);
    });
  });

  // ── 2. Users & RBAC + ParseUUIDPipe ──────────────────────────────────────
  describe('Module 2: /api/v1/users', () => {
    it('GET /users denies viewer (403) and allows admin (200)', async () => {
      await request(app.getHttpServer()).get('/api/v1/users').set('Authorization', `Bearer ${viewerToken}`).expect(403);
      const res = await request(app.getHttpServer()).get('/api/v1/users').set('Authorization', `Bearer ${adminToken}`).expect(200);
      expect(res.body.data.data).toHaveLength(3);
    });

    it('GET /users/me allows any authenticated user', async () => {
      const res = await request(app.getHttpServer()).get('/api/v1/users/me').set('Authorization', `Bearer ${viewerToken}`).expect(200);
      expect(res.body.data.email).toBe('viewer@intam.com');
    });

    it('GET /users/not-a-uuid returns 400 via ParseUUIDPipe', async () => {
      await request(app.getHttpServer()).get('/api/v1/users/not-a-uuid').set('Authorization', `Bearer ${adminToken}`).expect(400);
    });
  });

  // ── 3-6. Public Content Modules + Editor/Admin RBAC ──────────────────────
  describe('Modules 3-6: Pages, Services, Products, Projects', () => {
    it('GET public endpoints return 200 without auth', async () => {
      await request(app.getHttpServer()).get('/api/v1/pages?page=1&limit=10').expect(200);
      await request(app.getHttpServer()).get('/api/v1/pages/slug/about').expect(200);
      await request(app.getHttpServer()).get('/api/v1/services').expect(200);
      await request(app.getHttpServer()).get('/api/v1/products/slug/intam-erp').expect(200);
      const feat = await request(app.getHttpServer()).get('/api/v1/projects/featured').expect(200);
      expect(feat.body.data[0].isFeatured).toBe(true);
    });

    it('POST /pages allows editor (201), denies viewer (403); DELETE denies editor (403), allows admin (204)', async () => {
      await request(app.getHttpServer()).post('/api/v1/pages').set('Authorization', `Bearer ${viewerToken}`).send({ title: 'Test', content: 'Hi' }).expect(403);
      await request(app.getHttpServer()).post('/api/v1/pages').set('Authorization', `Bearer ${editorToken}`).send({ title: 'Test', content: 'Hi' }).expect(201);
      await request(app.getHttpServer()).delete(`/api/v1/pages/${PAGE_ID}`).set('Authorization', `Bearer ${editorToken}`).expect(403);
      await request(app.getHttpServer()).delete(`/api/v1/pages/${PAGE_ID}`).set('Authorization', `Bearer ${adminToken}`).expect(204);
    });
  });

  // ── 7-11. Enquiries, Careers, Media, Notifications, Admin ────────────────
  describe('Modules 7-11: Enquiries, Careers, Media, Notifications, Admin', () => {
    it('POST /enquiries is public (201) and validates DTO (400 on bad email)', async () => {
      await request(app.getHttpServer()).post('/api/v1/enquiries').send({ name: 'Ali', email: 'bad', subject: 'Hi', message: 'Test' }).expect(400);
      await request(app.getHttpServer()).post('/api/v1/enquiries').send({ name: 'Ali', email: 'ali@test.com', subject: 'Quote', message: 'Need ERP' }).expect(201);
    });

    it('GET /careers/open is public (200)', async () => {
      const res = await request(app.getHttpServer()).get('/api/v1/careers/open').expect(200);
      expect(res.body.data[0].status).toBe('active');
    });

    it('GET /media denies viewer (403) and allows editor (200)', async () => {
      await request(app.getHttpServer()).get('/api/v1/media').set('Authorization', `Bearer ${viewerToken}`).expect(403);
      await request(app.getHttpServer()).get('/api/v1/media').set('Authorization', `Bearer ${editorToken}`).expect(200);
    });

    it('GET /notifications/user/:id enforces self-or-admin ownership', async () => {
      await request(app.getHttpServer()).get(`/api/v1/notifications/user/${ADMIN_ID}`).set('Authorization', `Bearer ${viewerToken}`).expect(403);
      await request(app.getHttpServer()).get(`/api/v1/notifications/user/${VIEWER_ID}`).set('Authorization', `Bearer ${viewerToken}`).expect(200);
      await request(app.getHttpServer()).get(`/api/v1/notifications/user/${VIEWER_ID}`).set('Authorization', `Bearer ${adminToken}`).expect(200);
    });

    it('GET /admin/stats and /admin/dashboard enforce admin-only RBAC', async () => {
      await request(app.getHttpServer()).get('/api/v1/admin/stats').set('Authorization', `Bearer ${viewerToken}`).expect(403);
      await request(app.getHttpServer()).get('/api/v1/admin/stats').set('Authorization', `Bearer ${editorToken}`).expect(403);
      const res = await request(app.getHttpServer()).get('/api/v1/admin/stats').set('Authorization', `Bearer ${adminToken}`).expect(200);
      expect(res.body.data.users).toBe(3);
      await request(app.getHttpServer()).get('/api/v1/admin/dashboard').set('Authorization', `Bearer ${adminToken}`).expect(200);
    });
  });
});
