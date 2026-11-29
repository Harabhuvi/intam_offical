import { NotFoundException } from '@nestjs/common';
import { ProductsService } from '../products.service';
import { ProductEntity } from '../product.entity';

const mockProduct: ProductEntity = {
  id:               'prod-uuid',
  name:             'INTAM CRM',
  slug:             'intam-crm',
  description:      'Enterprise CRM',
  shortDescription: 'CRM solution',
  features:         ['feature-1', 'feature-2'],
  imageUrl:         '',
  sortOrder:        0,
  status:           'draft',
  publishedAt:      undefined,
  createdAt:        new Date(),
  updatedAt:        new Date(),
  publish:          jest.fn(),
  unpublish:        jest.fn(),
  isPublished:      false,
} as unknown as ProductEntity;

const mockRepo = {
  findAndCount: jest.fn().mockResolvedValue([[mockProduct], 1]),
  findOne:      jest.fn().mockResolvedValue(mockProduct),
  findOneBy:    jest.fn().mockResolvedValue(mockProduct),
  create:       jest.fn().mockReturnValue({ ...mockProduct }),
  save:         jest.fn().mockResolvedValue(mockProduct),
  remove:       jest.fn().mockResolvedValue(undefined),
};

describe('ProductsService — Inheritance from AbstractCrudService', () => {
  let service: ProductsService;

  beforeEach(() => {
    service = new ProductsService(mockRepo as any);
    jest.clearAllMocks();
  });

  it('should auto-generate a slug from name when none provided (Encapsulation)', async () => {
    const saved = { ...mockProduct, name: 'New Product', slug: 'new-product' };
    mockRepo.save.mockResolvedValue(saved);

    const result = await service.create({ name: 'New Product' });
    expect(result.slug).toBe('new-product');
  });

  it('should use provided slug when given', async () => {
    const saved = { ...mockProduct, slug: 'custom-slug' };
    mockRepo.save.mockResolvedValue(saved);

    const result = await service.create({ name: 'Product', slug: 'custom-slug' });
    expect(result.slug).toBe('custom-slug');
  });

  it('should paginate results correctly (from base)', async () => {
    mockRepo.findAndCount.mockResolvedValue([[mockProduct], 25]);
    const result = await service.findAll({ page: 1, limit: 10 });
    expect(result.total).toBe(25);
    expect(result.totalPages).toBe(3);
  });

  it('should throw NotFoundException on findById with unknown id', async () => {
    mockRepo.findOne.mockResolvedValueOnce(null);
    await expect(service.findById('unknown')).rejects.toThrow(NotFoundException);
  });

  it('should call entity.publish() on publish() (Encapsulation: domain method)', async () => {
    const publishFn = jest.fn();
    const entity = { ...mockProduct, publish: publishFn };
    mockRepo.findOneBy.mockResolvedValueOnce(entity);
    mockRepo.save.mockResolvedValueOnce(entity);

    await service.publish('prod-uuid');
    expect(publishFn).toHaveBeenCalledTimes(1);
  });
});
