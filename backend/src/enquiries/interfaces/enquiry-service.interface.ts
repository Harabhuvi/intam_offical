import type { EnquiryEntity } from '../enquiry.entity';
import type { CreateEnquiryDto } from '../dto/create-enquiry.dto';
import type { PaginatedResult, ListOptions } from '../../common/interfaces';

/**
 * ISP: Segregated into public (IEnquirySubmitter) and admin (IEnquiryManager).
 * DIP: Public contact form depends only on IEnquirySubmitter.
 */
export interface IEnquirySubmitter {
  submit(dto: CreateEnquiryDto): Promise<EnquiryEntity>;
}

export interface IEnquiryManager extends IEnquirySubmitter {
  findAll(options?: ListOptions): Promise<PaginatedResult<EnquiryEntity>>;
  findById(id: string): Promise<EnquiryEntity>;
  markRead(id: string): Promise<EnquiryEntity>;
  markReplied(id: string): Promise<EnquiryEntity>;
  archive(id: string): Promise<EnquiryEntity>;
  remove(id: string): Promise<void>;
}

export const ENQUIRY_SERVICE = Symbol('IEnquiryManager');
