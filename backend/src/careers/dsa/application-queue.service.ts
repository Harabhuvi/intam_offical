import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { CircularQueue } from '../../common/dsa/circular-queue';
import { mergeSort } from '../../common/dsa/sort-search';

/**
 * ApplicationQueueService — CircularQueue for career application processing.
 *
 * DSA:
 *   Queue  : CircularQueue<ApplicationJob>  → O(1) enqueue/dequeue
 *   Map    : Map<applicantEmail, Set<jobId>> → O(1) duplicate application check
 *   Sort   : mergeSort by submission time    → O(n log n) for HR review listing
 *
 * Business rules enforced by DSA:
 *   1. An applicant cannot apply to the same job twice (Set deduplication).
 *   2. Applications are processed in FIFO order (CircularQueue).
 *   3. HR sees applicants sorted by submission time (mergeSort).
 *
 * Time Complexity:
 *   isDuplicate() : O(1) — Map.get + Set.has
 *   enqueue()     : O(1)
 *   dequeue()     : O(1)
 *   getByJob()    : O(a) where a = applicants for that job
 */

export interface ApplicationJob {
  id:            string;
  careerId:      string;
  applicantEmail: string;
  applicantName:  string;
  resumeUrl:      string;
  submittedAt:    number;
}

@Injectable()
export class ApplicationQueueService implements OnModuleInit, OnModuleDestroy {
  private readonly logger   = new Logger(ApplicationQueueService.name);
  private readonly queue    = new CircularQueue<ApplicationJob>(512);
  private readonly processed: ApplicationJob[] = [];

  /**
   * Map<email, Set<careerId>>
   * Prevents duplicate applications: O(1) check with Map.get + Set.has
   * vs O(n) Array scan.
   */
  private readonly applicantIndex = new Map<string, Set<string>>();

  /** Map<careerId, ApplicationJob[]> for fast per-job listing */
  private readonly jobApplications = new Map<string, ApplicationJob[]>();

  private timer?: NodeJS.Timeout;

  onModuleInit() {
    this.timer = setInterval(() => this.processNext(), 3000);
    this.logger.log('ApplicationQueue started');
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  /**
   * O(1) duplicate check + O(1) enqueue.
   * Returns false if applicant already applied to this job.
   */
  submit(application: ApplicationJob): { success: boolean; reason?: string } {
    // Duplicate check: O(1)
    const applied = this.applicantIndex.get(application.applicantEmail);
    if (applied?.has(application.careerId)) {
      return { success: false, reason: 'Already applied to this position' };
    }

    // Record in applicant index — O(1)
    if (!applied) {
      this.applicantIndex.set(application.applicantEmail, new Set([application.careerId]));
    } else {
      applied.add(application.careerId);
    }

    // Index by job — O(1) amortised
    if (!this.jobApplications.has(application.careerId)) {
      this.jobApplications.set(application.careerId, []);
    }
    this.jobApplications.get(application.careerId)!.push(application);

    this.queue.enqueue(application);
    return { success: true };
  }

  /** O(1) */
  private processNext(): void {
    const job = this.queue.dequeue();
    if (!job) return;
    this.logger.log(`[APPLICATION] Processing ${job.applicantEmail} → job ${job.careerId}`);
    this.processed.push(job);
  }

  /**
   * O(a log a) — get all applications for a job, sorted by submission time.
   * Sorted result helps HR review in chronological order.
   */
  getApplicationsForJob(careerId: string): ApplicationJob[] {
    const apps = this.jobApplications.get(careerId) ?? [];
    return mergeSort(apps, (a, b) => a.submittedAt - b.submittedAt);
  }

  /** O(1) */
  hasApplied(email: string, careerId: string): boolean {
    return this.applicantIndex.get(email)?.has(careerId) ?? false;
  }

  get queueDepth(): number    { return this.queue.size; }
  get processedCount(): number { return this.processed.length; }
}
