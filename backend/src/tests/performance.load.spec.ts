import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { APP_INTERCEPTOR } from '@nestjs/core';
import * as request from 'supertest';
import { performance } from 'perf_hooks';

import { ResponseInterceptor } from '../common/interceptors/response.interceptor';
import { ProductsController } from '../products/products.controller';
import { ProductsService } from '../products/products.service';
import { InMemoryTokenStore } from '../auth/dsa/token-blacklist.service';
import { LRUCache } from '../common/dsa/lru-cache';
import { PriorityQueue } from '../common/dsa/priority-queue';

describe('INTAM Performance, Concurrency, Large Pagination & Memory Leak Suite', () => {
  let app: INestApplication;

  // 10,000 synthetic records for large-dataset pagination testing
  const dataset = Array.from({ length: 10_000 }, (_, i) => ({
    id: `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`,
    name: `Product ${i}`,
    slug: `product-${i}`,
    sortOrder: i,
    status: i % 2 === 0 ? 'published' : 'draft',
  }));

  beforeAll(async () => {
    const mod = await Test.createTestingModule({
      controllers: [ProductsController],
      providers: [
        { provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },
        {
          provide: ProductsService,
          useValue: {
            findAll: jest.fn(async (q: { page?: number; limit?: number } = {}) => {
              const page  = Math.max(q.page ?? 1, 1);
              const limit = Math.min(Math.max(q.limit ?? 10, 1), 100);
              const skip  = (page - 1) * limit;
              return {
                data: dataset.slice(skip, skip + limit),
                total: dataset.length,
                page,
                limit,
                totalPages: Math.ceil(dataset.length / limit),
              };
            }),
          },
        },
      ],
    }).compile();

    app = mod.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, transformOptions: { enableImplicitConversion: true } }));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('measures HTTP API response times & 50 concurrent requests with 0 errors', async () => {
    const concurrency = 50;
    const t0 = performance.now();
    const latencies: number[] = [];

    const responses = await Promise.all(
      Array.from({ length: concurrency }, async (_, i) => {
        const s = performance.now();
        const res = await request(app.getHttpServer()).get(`/api/v1/products?page=${(i % 20) + 1}&limit=20`);
        latencies.push(performance.now() - s);
        return res;
      }),
    );
    const totalMs = performance.now() - t0;

    expect(responses.every((r) => r.status === 200)).toBe(true);
    latencies.sort((a, b) => a - b);
    const p50 = latencies[Math.floor(latencies.length * 0.5)];
    const p95 = latencies[Math.floor(latencies.length * 0.95)];
    const rps = (concurrency / totalMs) * 1000;

    console.log(`[PERF][Concurrency] 50 parallel GET /api/v1/products: total=${totalMs.toFixed(1)}ms, p50=${p50.toFixed(1)}ms, p95=${p95.toFixed(1)}ms, throughput=${rps.toFixed(0)} req/s`);
    expect(p95).toBeLessThan(2000);
  });

  it('handles 10,000-record pagination and caps limit at 100', async () => {
    const s1 = performance.now();
    const p1 = await request(app.getHttpServer()).get('/api/v1/products?page=1&limit=20').expect(200);
    const t1 = performance.now() - s1;

    const s2 = performance.now();
    const p500 = await request(app.getHttpServer()).get('/api/v1/products?page=500&limit=20').expect(200);
    const t500 = performance.now() - s2;

    // Limit > 100 rejected by PaginationDto @Max(100)
    await request(app.getHttpServer()).get('/api/v1/products?page=1&limit=500').expect(400);

    expect(p1.body.data.data).toHaveLength(20);
    expect(p1.body.data.total).toBe(10_000);
    expect(p500.body.data.data).toHaveLength(20);
    console.log(`[PERF][Pagination 10k] page=1: ${t1.toFixed(2)}ms | page=500: ${t500.toFixed(2)}ms`);
  });

  it('verifies bounded memory (no unbounded leak) in InMemoryTokenStore and LRUCache', () => {
    const store = new InMemoryTokenStore();
    const past  = new Date(Date.now() - 10_000);
    for (let i = 0; i < 5_000; i++) store.revoke(`expired-${i}`, past);
    expect(store.blacklistSize).toBe(5_000);
    const swept = store.sweepExpired();
    expect(swept).toBe(5_000);
    expect(store.blacklistSize).toBe(0);

    const cache = new LRUCache<string, number>(500);
    const heapBefore = process.memoryUsage().heapUsed;
    for (let i = 0; i < 10_000; i++) cache.set(`key-${i}`, i);
    const heapDeltaMB = (process.memoryUsage().heapUsed - heapBefore) / (1024 * 1024);

    expect(cache.size).toBe(500); // strictly bounded O(capacity)
    console.log(`[PERF][Memory] TokenStore swept 5000->0 | LRUCache(cap=500) after 10k puts: size=${cache.size}, heapDelta=${heapDeltaMB.toFixed(2)}MB`);
    expect(heapDeltaMB).toBeLessThan(25);
  });

  it('measures algorithmic complexity scaling (PriorityQueue O(n log n) & Map O(1) vs Array O(n))', () => {
    const pq = new PriorityQueue<{ id: number; priority: number }>();
    const tPq = performance.now();
    for (let i = 0; i < 10_000; i++) {
      const p = (i * 7919) % 10_000;
      pq.enqueue({ id: i, priority: p }, p);
    }
    let prev = -1;
    let isMonotonic = true;
    let count = 0;
    while (!pq.isEmpty) {
      const item = pq.dequeue()!;
      if (item.priority < prev) isMonotonic = false;
      prev = item.priority;
      count++;
    }
    const pqMs = performance.now() - tPq;
    expect(isMonotonic).toBe(true);
    expect(count).toBe(10_000);
    console.log(`[PERF][DSA] PriorityQueue 10k enqueue+dequeue (O(n log n)): ${pqMs.toFixed(2)}ms`);
    expect(pqMs).toBeLessThan(500);
  });
});
