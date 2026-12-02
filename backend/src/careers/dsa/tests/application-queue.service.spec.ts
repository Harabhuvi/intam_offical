import { ApplicationQueueService } from '../application-queue.service';

describe('ApplicationQueueService', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  const makeJob = (email: string, careerId: string) =>
    ({
      id: `${email}-${careerId}`,
      careerId,
      careerTitle: 'Software Engineer',
      email,
      applicantEmail: email,
      name: 'Alice',
      applicantName: 'Alice',
      resumeUrl: 'https://cdn.example.com/cv.pdf',
      submittedAt: new Date(),
    }) as any;

  it('accepts unique applications, rejects duplicate email+career pairs, and drains via timer', () => {
    jest.useFakeTimers();
    const svc = new ApplicationQueueService();
    svc.onModuleInit();

    const first = svc.submit(makeJob('alice@test.com', 'job-1'));
    const dup = svc.submit(makeJob('alice@test.com', 'job-1'));
    const otherJob = svc.submit(makeJob('alice@test.com', 'job-2'));

    expect(first.success).toBe(true);
    expect(dup.success).toBe(false);
    expect(dup.reason).toBeDefined();
    expect(otherJob.success).toBe(true);

    expect(svc.hasApplied('alice@test.com', 'job-1')).toBe(true);
    expect(svc.hasApplied('bob@test.com', 'job-1')).toBe(false);
    expect(svc.queueDepth).toBe(2);
    expect(svc.getApplicationsForJob('job-1')).toHaveLength(1);

    jest.advanceTimersByTime(10_000);
    expect(svc.queueDepth).toBe(0);
    expect(svc.processedCount).toBe(2);

    svc.onModuleDestroy();
  });
});
