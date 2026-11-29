import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EnquiryEntity } from './enquiry.entity';
import type { IEnquiryManager } from './interfaces/enquiry-service.interface';
import type { CreateEnquiryDto } from './dto/create-enquiry.dto';
import type { PaginatedResult, ListOptions } from '../common/interfaces';
import { buildWhere, resolveOrder, resolvePaging } from '../common/utils/list-query.util';

@Injectable()
export class EnquiriesService implements IEnquiryManager {
  private static readonly SORTABLE = ['createdAt', 'status', 'name', 'email'] as const;

  constructor(
    @InjectRepository(EnquiryEntity)
    private readonly repo: Repository<EnquiryEntity>,
  ) {}

  async submit(dto: CreateEnquiryDto): Promise<EnquiryEntity> {
    const enquiry = this.repo.create(dto);
    return this.repo.save(enquiry);
  }

  /**
   * Uses composite index (status, createdAt) when filtered by status → O(log n + k).
   * Projects summary columns on list view (excludes potentially long `message` body).
   */
  async findAll(options?: ListOptions): Promise<PaginatedResult<EnquiryEntity>> {
    const { page, limit, skip } = resolvePaging(options, 20, 100);
    const where = buildWhere<EnquiryEntity>(
      { ...(options?.status ? { status: options.status } : {}) },
      ['name', 'email', 'subject'],
      options?.search,
    );
    const hasWhere = Array.isArray(where) ? where.length > 0 : Object.keys(where).length > 0;
    const order    = options?.sortBy
      ? resolveOrder<EnquiryEntity>(options, EnquiriesService.SORTABLE, { createdAt: 'DESC' })
      : { createdAt: 'DESC' as const };

    const [data, total] = await this.repo.findAndCount({
      select: ['id', 'name', 'email', 'phone', 'subject', 'serviceType', 'status', 'createdAt'],
      ...(hasWhere ? { where } : {}),
      order,
      skip,
      take: limit,
    });
    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findById(id: string): Promise<EnquiryEntity> {
    const enquiry = await this.repo.findOneBy({ id });
    if (!enquiry) throw new NotFoundException('Enquiry not found');
    return enquiry;
  }

  async markRead(id: string): Promise<EnquiryEntity> {
    const enquiry = await this.findById(id);
    enquiry.markRead();
    return this.repo.save(enquiry);
  }

  async markReplied(id: string): Promise<EnquiryEntity> {
    const enquiry = await this.findById(id);
    enquiry.markReplied();
    return this.repo.save(enquiry);
  }

  async archive(id: string): Promise<EnquiryEntity> {
    const enquiry = await this.findById(id);
    enquiry.archive();
    return this.repo.save(enquiry);
  }

  async remove(id: string): Promise<void> {
    const enquiry = await this.findById(id);
    await this.repo.remove(enquiry);
  }
}
