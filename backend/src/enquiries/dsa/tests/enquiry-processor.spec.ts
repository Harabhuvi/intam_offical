import { EnquiryProcessorService } from '../enquiry-processor.service';
import type { EnquiryEntity } from '../../enquiry.entity';

function makeEnquiry(overrides: Partial<EnquiryEntity> = {}): EnquiryEntity {
  return {
    id: 'enq-1', name: 'Alice', email: 'alice@test.com',
    subject: 'Help', message: 'Hi', status: 'new', createdAt: new Date(),
    markRead: jest.fn(), markReplied: jest.fn(), archive: jest.fn(),
    isNew: true, isReplied: false,
    ...overrides,
  } as unknown as EnquiryEntity;
}

describe('EnquiryProcessorService — CircularQueue + Map', () => {
  let service: EnquiryProcessorService;

  beforeEach(() => {
    service = new EnquiryProcessorService();
    // Don't start the auto-drain timer in tests
  });

  it('enqueue() should accept a valid enquiry and queue 3 jobs', () => {
    const enquiry = makeEnquiry();
    const result  = service.enqueue(enquiry);
    expect(result).toBe(true);
    expect(service.queueDepth).toBe(3);  // send-confirmation + notify-admin + auto-assign
  });

  it('should block duplicate submission within cooldown (spam guard)', () => {
    const enquiry = makeEnquiry();
    service.enqueue(enquiry);             // first → accepted
    const second = service.enqueue(enquiry);  // same email → blocked
    expect(second).toBe(false);
  });

  it('should allow second submission after different email', () => {
    service.enqueue(makeEnquiry({ email: 'alice@test.com' }));
    const result = service.enqueue(makeEnquiry({ id: 'enq-2', email: 'bob@test.com' }));
    expect(result).toBe(true);
    expect(service.queueDepth).toBe(6);  // 3 jobs per enquiry
  });

  it('cleanupSpamGuard() should remove stale entries', () => {
    service.enqueue(makeEnquiry());
    // No observable side-effect to test from outside; ensure no throw
    expect(() => service.cleanupSpamGuard()).not.toThrow();
  });
});
