import { NotificationDispatcherService } from '../notification-dispatcher.service';
import type { NotificationEntity } from '../../notification.entity';

function makeNotification(overrides: Partial<NotificationEntity> = {}): NotificationEntity {
  return {
    id: 'notif-1', title: 'Test', body: 'Body', type: 'info',
    isRead: false, userId: 'user-1', status: 'active',
    createdAt: new Date(), updatedAt: new Date(),
    markRead: jest.fn(),
    ...overrides,
  } as unknown as NotificationEntity;
}

describe('NotificationDispatcherService — PriorityQueue', () => {
  let service: NotificationDispatcherService;

  beforeEach(() => {
    service = new NotificationDispatcherService();
    // Don't start the timer in tests
  });

  it('should enqueue error notifications with priority 0 (highest)', () => {
    const n = makeNotification({ type: 'error', title: 'Server Down' });
    service.enqueue(n);
    expect(service.queueDepth).toBe(1);
    expect(service.peekPriority).toBe(0);
  });

  it('should dequeue error before info (priority order)', () => {
    const info  = makeNotification({ id: 'n1', type: 'info',  title: 'Info'  });
    const error = makeNotification({ id: 'n2', type: 'error', title: 'Error' });

    service.enqueue(info);    // priority 3
    service.enqueue(error);   // priority 0

    // Peek should show priority 0 (error) at top
    expect(service.peekPriority).toBe(0);
  });

  it('should cache and retrieve unread notifications by userId', () => {
    const notifications = [makeNotification({ isRead: false })];
    service.cacheUnread('user-1', notifications);
    const cached = service.getUnreadCached('user-1');
    expect(cached).toHaveLength(1);
  });

  it('should filter out read notifications in unread cache', () => {
    const notifications = [
      makeNotification({ isRead: false }),
      makeNotification({ id: 'n2', isRead: true }),
    ];
    service.cacheUnread('user-1', notifications);
    expect(service.getUnreadCached('user-1')).toHaveLength(1);
  });

  it('invalidateUnread() should clear the user cache', () => {
    service.cacheUnread('user-1', [makeNotification()]);
    service.invalidateUnread('user-1');
    expect(service.getUnreadCached('user-1')).toBeUndefined();
  });

  it('drains priority queue via timer and handles retry + max-retry failure gracefully', async () => {
    jest.useFakeTimers();
    try {
      service.onModuleInit();
      service.enqueue(makeNotification({ id: 'n-ok', type: 'error', title: 'Alert' }), 'email');
      await jest.advanceTimersByTimeAsync(600);
      expect(service.queueDepth).toBe(0);

      jest.spyOn(service as any, 'send').mockRejectedValue(new Error('Provider offline'));
      service.enqueue(makeNotification({ id: 'n-fail', type: 'warning' }), 'push');
      await jest.advanceTimersByTimeAsync(2500);
      expect(service.queueDepth).toBe(0);
    } finally {
      service.onModuleDestroy();
      jest.useRealTimers();
    }
  });
});
