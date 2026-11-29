import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PriorityQueue } from '../../common/dsa/priority-queue';
import { CircularQueue } from '../../common/dsa/circular-queue';
import { LRUCache } from '../../common/dsa/lru-cache';
import type { NotificationEntity } from '../notification.entity';

/**
 * NotificationDispatcherService — PriorityQueue + CircularQueue.
 *
 * DSA:
 *   Structure  : PriorityQueue<DispatchJob>  — O(log n) enqueue/dequeue
 *                CircularQueue<DispatchJob>  — O(1) for same-priority FIFO
 *                LRUCache<userId, unread[]>  — O(1) unread notification lookup
 *
 * Priority levels:
 *   0 → system critical (server down, security alert)
 *   1 → user action required (payment, deadline)
 *   2 → standard notification (new message, reply)
 *   3 → informational / marketing
 *
 * Why PriorityQueue over FIFO queue:
 *   A system alert should preempt 1,000 queued marketing notifications.
 *   FIFO (CircularQueue) would delay the alert by 1,000 pops.
 *   MinHeap gives O(log n) insert with guaranteed priority ordering.
 *
 * FIFO tiebreak: Same-priority items are ordered by enqueuedAt timestamp
 *   (built into PQItem) — so FIFO is preserved within a priority level.
 */

export interface DispatchJob {
  notificationId: string;
  userId?:        string;
  title:          string;
  body:           string;
  type:           'info' | 'warning' | 'success' | 'error';
  channel:        'in-app' | 'email' | 'sms' | 'push';
  priority:       0 | 1 | 2 | 3;
  retries:        number;
}

const PRIORITY_MAP: Record<string, 0 | 1 | 2 | 3> = {
  error:   0,
  warning: 1,
  success: 2,
  info:    3,
};

@Injectable()
export class NotificationDispatcherService implements OnModuleInit, OnModuleDestroy {
  private readonly logger  = new Logger(NotificationDispatcherService.name);
  private readonly pq      = new PriorityQueue<DispatchJob>();

  /** O(1) unread notifications per user (bounded LRU) */
  private readonly unreadCache = new LRUCache<string, NotificationEntity[]>(1000);

  private timer?: NodeJS.Timeout;
  private readonly MAX_RETRIES = 3;

  onModuleInit() {
    // Drain one job per 500ms — adjust based on channel throughput
    this.timer = setInterval(() => this.dispatchNext(), 500);
    this.logger.log('NotificationDispatcher started');
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  /**
   * O(log n) — enqueue with auto-derived priority from notification type.
   */
  enqueue(notification: NotificationEntity, channel: DispatchJob['channel'] = 'in-app'): void {
    const priority = PRIORITY_MAP[notification.type] ?? 3;
    const job: DispatchJob = {
      notificationId: notification.id,
      userId:         notification.userId,
      title:          notification.title,
      body:           notification.body,
      type:           notification.type,
      channel,
      priority,
      retries:        0,
    };
    this.pq.enqueue(job, priority);
    this.logger.debug(`Queued [P${priority}] ${notification.type}: "${notification.title}"`);
  }

  /** O(log n) — dequeue highest-priority job and dispatch it */
  private async dispatchNext(): Promise<void> {
    const job = this.pq.dequeue();
    if (!job) return;

    try {
      await this.send(job);
    } catch (err) {
      if (job.retries < this.MAX_RETRIES) {
        job.retries++;
        // Re-enqueue at same priority — O(log n)
        this.pq.enqueue(job, job.priority);
        this.logger.warn(`Retry ${job.retries}/${this.MAX_RETRIES} for ${job.notificationId}`);
      } else {
        this.logger.error(`Giving up on notification ${job.notificationId}: ${err}`);
      }
    }
  }

  private async send(job: DispatchJob): Promise<void> {
    this.logger.log(
      `[${job.channel.toUpperCase()}][P${job.priority}] → ${job.userId ?? 'broadcast'}: ${job.title}`,
    );
    // Real impl: inject MailerService / PushService / SmsService
  }

  /** O(1) */
  cacheUnread(userId: string, notifications: NotificationEntity[]): void {
    this.unreadCache.set(userId, notifications.filter((n) => !n.isRead));
  }

  /** O(1) */
  getUnreadCached(userId: string): NotificationEntity[] | undefined {
    return this.unreadCache.get(userId);
  }

  /** O(1) — invalidate user's unread cache when notification is read */
  invalidateUnread(userId: string): void {
    this.unreadCache.delete(userId);
  }

  get queueDepth(): number    { return this.pq.size; }
  get peekPriority(): number  { return this.pq.peekPriority() ?? -1; }
}
