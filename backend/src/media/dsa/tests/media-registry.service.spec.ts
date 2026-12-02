import { MediaRegistryService } from '../media-registry.service';
import type { MediaEntity } from '../../media.entity';

describe('MediaRegistryService', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  const makeMedia = (overrides: Record<string, any> = {}): MediaEntity =>
    ({
      id: 'm1',
      filename: 'file-1.png',
      originalName: 'photo.png',
      mimeType: 'image/png',
      sizeBytes: 1200,
      url: '/uploads/photo.png',
      folder: 'banners',
      mediaType: 'image',
      ...overrides,
    }) as unknown as MediaEntity;

  it('registers, indexes, queries by id/folder/type/size, groups, and invalidates media', () => {
    const svc = new MediaRegistryService();
    const imgLarge = makeMedia({ id: 'm1', sizeBytes: 5000, folder: 'hero', mimeType: 'image/png', mediaType: 'image' });
    const imgSmall = makeMedia({ id: 'm2', sizeBytes: 500, folder: 'hero', mimeType: 'image/jpeg', mediaType: 'image' });
    const pdfDoc = makeMedia({ id: 'm3', sizeBytes: 2500, folder: 'docs', mimeType: 'application/pdf', mediaType: 'document' });

    svc.register(imgLarge);
    svc.register(imgSmall);
    svc.register(pdfDoc);

    expect(svc.findById('m1')).toBe(imgLarge);
    expect(svc.findByFolder('hero')).toHaveLength(2);
    expect(svc.findByFolder('missing')).toHaveLength(0);
    expect(svc.findByType('application/pdf')).toHaveLength(1);
    expect(svc.findByType('video/mp4')).toHaveLength(0);

    expect(svc.listBySizeDesc('hero')).toHaveLength(2);
    expect(svc.listBySizeDesc()).toHaveLength(3);

    const grouped = svc.groupByMediaType([imgLarge, imgSmall, pdfDoc]);
    expect(grouped.get('image')).toHaveLength(2);
    expect(grouped.get('document')).toHaveLength(1);

    // 4 jobs for each image (8) + 1 job for pdf (1) = 9 queued jobs
    expect(svc.jobQueueDepth).toBe(9);

    svc.invalidate('m2');
    expect(svc.findById('m2')).toBeUndefined();
    expect(svc.findByFolder('hero')).toHaveLength(1);
    svc.invalidate('missing');
  });

  it('drains queued media processing jobs via interval timer and cleans up on destroy', () => {
    jest.useFakeTimers();
    const svc = new MediaRegistryService();
    svc.onModuleInit();

    svc.register(makeMedia({ id: 'm-img', mimeType: 'image/webp', mediaType: 'image' }));
    svc.register(makeMedia({ id: 'm-pdf', mimeType: 'application/pdf', mediaType: 'document' }));
    expect(svc.jobQueueDepth).toBe(5);

    jest.advanceTimersByTime(10_000);
    expect(svc.jobQueueDepth).toBe(0);

    svc.onModuleDestroy();
  });
});
