import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { CircularQueue } from '../../common/dsa/circular-queue';
import type { EnquiryEntity } from '../enquiry.entity';

/**
 * EnquiryProcessorService — CircularQueue for async enquiry processing.
 *
 * DSA:
 *   Structure  : CircularQueue<EnquiryJob>
 *   enqueue()  : O(1) amortised
 *   dequeue()  : O(1) — no Array.shift()
 *   dedup Map  : O(1) — Map<email, timestamp> prevents spam submissions
 *
 * Why CircularQueue:
 *   Production enquiry volumes can reach thousands per day. Array.shift()
 *   = O(n) per dequeue operation. The circular buffer gives O(1) dequeue
 *   regardless of queue depth.
 *
 * Deduplication strategy (Map):
 *   Map<email, lastSubmittedAt> — prevents the same email from submitting
 *   multiple enquiries within a cooldown window (e.g., 5 minutes).
 *   O(1) lookup prevents O(n) DB query on every submission.
 *
 * Production note: Replace with BullMQ / RabbitMQ for multi-instance deployments.
 */

export type EnquiryJobType = 'send-confirmation' | 'notify-admin' | 'auto-assign';

export interface EnquiryJob {
  enquiryId:    string;
  email:        string;
  name:         string;
  subject:      string;
  jobType:      EnquiryJobType;
  createdAt:    number;
}

@Injectable()
export class EnquiryProcessorService implements OnModuleInit, OnModuleDestroy {
  private readonly logger   = new Logger(EnquiryProcessorService.name);
  private readonly queue    = new CircularQueue<EnquiryJob>(256);
  private readonly processed = new Map<string, number>();  // enquiryId → timestamp
  private readonly spamGuard = new Map<string, number>();  // email → lastSubmit
  private timer?: NodeJS.Timeout;

  private readonly COOLDOWN_MS  = 5 * 60 * 1000;   // 5 min between submissions
  private readonly PROCESS_INTERVAL_MS = 2000;       // drain queue every 2s

  onModuleInit() {
    this.timer = setInterval(() => this.drainQueue(), this.PROCESS_INTERVAL_MS);
    this.logger.log('EnquiryProcessor queue started');
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  /**
   * O(1) — check spam guard before enqueueing.
   * Returns false if the email has submitted within the cooldown window.
   */
  enqueue(enquiry: EnquiryEntity): boolean {
    const now  = Date.now();
    const last = this.spamGuard.get(enquiry.email);

    if (last && now - last < this.COOLDOWN_MS) {
      this.logger.warn(`Spam guard: ${enquiry.email} submitted too recently`);
      return false;
    }

    this.spamGuard.set(enquiry.email, now);

    // Enqueue three sequential jobs — O(1) each
    const base = { enquiryId: enquiry.id, email: enquiry.email, name: enquiry.name, subject: enquiry.subject, createdAt: now };
    this.queue.enqueue({ ...base, jobType: 'send-confirmation' });
    this.queue.enqueue({ ...base, jobType: 'notify-admin' });
    this.queue.enqueue({ ...base, jobType: 'auto-assign' });

    return true;
  }

  /** O(1) per job — drain one job per tick */
  private async drainQueue(): Promise<void> {
    const job = this.queue.dequeue();
    if (!job) return;

    if (this.processed.has(job.enquiryId + job.jobType)) return;

    try {
      await this.processJob(job);
      this.processed.set(job.enquiryId + job.jobType, Date.now());
    } catch (err) {
      this.logger.error(`Failed to process enquiry job ${job.jobType}: ${err}`);
      this.queue.enqueue(job);  // re-enqueue for retry
    }
  }

  private async processJob(job: EnquiryJob): Promise<void> {
    switch (job.jobType) {
      case 'send-confirmation':
        this.logger.log(`[EMAIL] Confirmation → ${job.email}`);
        break;
      case 'notify-admin':
        this.logger.log(`[ADMIN] New enquiry from ${job.name}: ${job.subject}`);
        break;
      case 'auto-assign':
        this.logger.log(`[ASSIGN] Routing enquiry ${job.enquiryId}`);
        break;
    }
  }

  get queueDepth(): number { return this.queue.size; }
  get processedCount(): number { return this.processed.size; }

  /** O(n) — cleanup stale spam guard entries */
  cleanupSpamGuard(): void {
    const now = Date.now();
    for (const [email, ts] of this.spamGuard) {
      if (now - ts > this.COOLDOWN_MS * 2) this.spamGuard.delete(email);
    }
  }
}
