import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';
import { EnquiriesService } from '../enquiries.service';
import { EnquiryEntity } from '../enquiry.entity';

const mockEnquiry = {
  id:          'enq-uuid',
  name:        'John Doe',
  email:       'john@example.com',
  subject:     'Test enquiry',
  message:     'Hello!',
  status:      'new' as const,
  createdAt:   new Date(),
  phone:       undefined,
  serviceType: undefined,
  markRead:    jest.fn().mockImplementation(function(this: any) { this.status = 'read'; }),
  markReplied: jest.fn().mockImplementation(function(this: any) { this.status = 'replied'; }),
  archive:     jest.fn().mockImplementation(function(this: any) { this.status = 'archived'; }),
};

const mockRepo = {
  create:      jest.fn().mockReturnValue(mockEnquiry),
  save:        jest.fn().mockResolvedValue(mockEnquiry),
  findAndCount: jest.fn().mockResolvedValue([[mockEnquiry], 1]),
  findOneBy:   jest.fn(),
};

describe('EnquiriesService', () => {
  let service: EnquiriesService;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        EnquiriesService,
        { provide: getRepositoryToken(EnquiryEntity), useValue: mockRepo },
      ],
    }).compile();
    service = module.get(EnquiriesService);
    jest.clearAllMocks();
    mockRepo.findOneBy.mockResolvedValue(mockEnquiry);
    mockRepo.save.mockResolvedValue(mockEnquiry);
  });

  it('should submit and persist an enquiry', async () => {
    const dto = { name: 'John', email: 'j@j.com', subject: 'Hi', message: 'Hello' };
    const result = await service.submit(dto);
    expect(mockRepo.create).toHaveBeenCalledWith(dto);
    expect(mockRepo.save).toHaveBeenCalled();
    expect(result.name).toBe('John Doe');
  });

  it('should throw NotFoundException on findById with unknown id', async () => {
    mockRepo.findOneBy.mockResolvedValueOnce(null);
    await expect(service.findById('missing')).rejects.toThrow(NotFoundException);
  });

  it('should call entity.markRead() — Encapsulation: domain method used', async () => {
    const markRead = jest.fn().mockImplementation(function(this: any) { this.status = 'read'; });
    mockRepo.findOneBy.mockResolvedValueOnce({ ...mockEnquiry, markRead });
    await service.markRead('enq-uuid');
    expect(markRead).toHaveBeenCalled();
  });

  it('should list with status/search/sort filters, markReplied, and remove', async () => {
    const markReplied = jest.fn();
    mockRepo.findAndCount.mockResolvedValue([[mockEnquiry], 1]);
    mockRepo.findOneBy.mockResolvedValue({ ...mockEnquiry, markReplied });
    const removeFn = jest.fn().mockResolvedValue(undefined);
    (mockRepo as any).remove = removeFn;

    const listDefault = await service.findAll();
    const listFiltered = await service.findAll({
      status: 'new',
      search: 'john',
      sortBy: 'email',
      order: 'ASC',
      page: 2,
      limit: 5,
    });
    expect(listDefault.total).toBe(1);
    expect(listFiltered.page).toBe(2);

    await service.markReplied('enq-uuid');
    expect(markReplied).toHaveBeenCalled();

    await service.remove('enq-uuid');
    expect(removeFn).toHaveBeenCalled();
  });

  it('should call entity.archive() on archive()', async () => {
    const archive = jest.fn();
    mockRepo.findOneBy.mockResolvedValueOnce({ ...mockEnquiry, archive });
    await service.archive('enq-uuid');
    expect(archive).toHaveBeenCalled();
  });
});
