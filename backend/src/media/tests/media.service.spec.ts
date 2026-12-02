import { BadRequestException, NotFoundException } from '@nestjs/common';
import { MediaService } from '../media.service';

describe('MediaService', () => {
  const makeDeps = () => {
    const repo = {
      create: jest.fn((x) => ({ id: 'm1', ...x })),
      save: jest.fn(async (x) => x),
      findAndCount: jest.fn().mockResolvedValue([[], 0]),
      findOneBy: jest.fn(),
      remove: jest.fn().mockResolvedValue(undefined),
    } as any;
    const storage = {
      save: jest.fn(async (file, folder) => ({
        filename: 'stored.png',
        originalName: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
        path: `${folder}/stored.png`,
        url: `/uploads/${folder}/stored.png`,
      })),
      delete: jest.fn().mockResolvedValue(undefined),
    } as any;
    return { repo, storage, service: new MediaService(repo, storage) };
  };

  it('rejects missing, oversized, or unsupported uploads', async () => {
    const { service } = makeDeps();

    await expect(service.upload(undefined)).rejects.toThrow(BadRequestException);
    await expect(
      service.upload({ originalname: 'big.png', mimetype: 'image/png', size: 11 * 1024 * 1024, buffer: Buffer.alloc(1) } as any),
    ).rejects.toThrow(BadRequestException);
    await expect(
      service.upload({ originalname: 'bad.exe', mimetype: 'application/x-msdownload', size: 100, buffer: Buffer.alloc(1) } as any),
    ).rejects.toThrow(BadRequestException);
  });

  it('uploads valid files and persists resolved mediaType', async () => {
    const { service, storage, repo } = makeDeps();
    const res = await service.upload(
      { originalname: 'hero.png', mimetype: 'image/png', size: 2048, buffer: Buffer.from('png') } as any,
      'products',
    );

    expect(storage.save).toHaveBeenCalledWith(expect.any(Object), 'products');
    expect(repo.save).toHaveBeenCalled();
    expect(res.mediaType).toBe('image');
    expect(res.folder).toBe('products');
  });

  it('lists media with filters/sorting and deletes stored files cleanly', async () => {
    const { service, repo, storage } = makeDeps();
    repo.findAndCount.mockResolvedValue([[{ id: 'm1', filename: 'stored.png' }], 1]);

    const list = await service.findAll({
      page: 1,
      limit: 10,
      folder: 'products',
      mediaType: 'image',
      search: 'stored',
      sortBy: 'size',
      order: 'ASC',
    });
    expect(list.total).toBe(1);

    repo.findOneBy.mockResolvedValueOnce(null);
    await expect(service.findById('missing')).rejects.toThrow(NotFoundException);

    repo.findOneBy.mockResolvedValueOnce({ id: 'm1', path: 'products/stored.png' });
    await service.remove('m1');
    expect(storage.delete).toHaveBeenCalledWith('products/stored.png');
    expect(repo.remove).toHaveBeenCalled();
  });
});
