import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotificationsService } from '../notifications.service';
import { NotificationEntity } from '../notification.entity';
import { NOTIFICATION_CHANNELS } from '../../common/notifications/notification-channel.interface';
import type { INotificationChannel, NotificationPayload } from '../../common/notifications/notification-channel.interface';

const mockNotification = {
  id:       'notif-uuid',
  title:    'Test Notification',
  body:     'Body here',
  type:     'info' as const,
  isRead:   false,
  userId:   undefined,
  status:   'active',
  createdAt: new Date(),
  updatedAt: new Date(),
  markRead: jest.fn().mockImplementation(function(this: any) { this.isRead = true; }),
};

const mockRepo = {
  create:      jest.fn().mockReturnValue(mockNotification),
  save:        jest.fn().mockResolvedValue(mockNotification),
  findAndCount: jest.fn().mockResolvedValue([[mockNotification], 1]),
  findOneBy:   jest.fn().mockResolvedValue(mockNotification),
  remove:      jest.fn().mockResolvedValue(undefined),
  findBy:      jest.fn().mockResolvedValue([mockNotification]),
};

describe('NotificationsService — Strategy / Polymorphism', () => {
  let service: NotificationsService;

  const channelA: INotificationChannel = {
    channelName: 'channel-a',
    send: jest.fn().mockResolvedValue(undefined),
  };
  const channelB: INotificationChannel = {
    channelName: 'channel-b',
    send: jest.fn().mockResolvedValue(undefined),
  };

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        NotificationsService,
        { provide: getRepositoryToken(NotificationEntity), useValue: mockRepo },
        { provide: NOTIFICATION_CHANNELS, useValue: [channelA, channelB] },
      ],
    }).compile();
    service = module.get(NotificationsService);
    jest.clearAllMocks();
    mockRepo.save.mockResolvedValue(mockNotification);
    mockRepo.create.mockReturnValue(mockNotification);
  });

  it('should persist notification AND call ALL channels (Polymorphism)', async () => {
    const dto = { title: 'Alert', body: 'Server down', type: 'error' as const };

    // The service builds the channel payload from the SAVED entity, not the DTO.
    // Make save() return an entity that reflects the DTO's title so the payload is correct.
    const savedEntity = {
      ...mockNotification,
      title: dto.title,
      body:  dto.body,
      type:  dto.type,
    };
    mockRepo.create.mockReturnValue(savedEntity);
    mockRepo.save.mockResolvedValue(savedEntity);

    await service.dispatch(dto);

    expect(mockRepo.save).toHaveBeenCalled();
    expect(channelA.send).toHaveBeenCalledWith(expect.objectContaining({ title: 'Alert' }));
    expect(channelB.send).toHaveBeenCalledWith(expect.objectContaining({ title: 'Alert' }));
  });

  it('should still persist notification if one channel fails (resilience)', async () => {
    (channelA.send as jest.Mock).mockRejectedValueOnce(new Error('Channel A down'));

    const dto = { title: 'Alert', body: 'Test', type: 'info' as const };
    const result = await service.dispatch(dto);

    // Promise.allSettled means persist still happened
    expect(result).toBeDefined();
    expect(mockRepo.save).toHaveBeenCalled();
  });

  it('should call entity.markRead() — Encapsulation', async () => {
    const markRead = jest.fn().mockImplementation(function(this: any) { this.isRead = true; });
    mockRepo.findOneBy.mockResolvedValueOnce({ ...mockNotification, markRead });
    await service.markRead('notif-uuid');
    expect(markRead).toHaveBeenCalled();
  });

  it('should work with 0 channels registered', async () => {
    const moduleNoChannels = await Test.createTestingModule({
      providers: [
        NotificationsService,
        { provide: getRepositoryToken(NotificationEntity), useValue: mockRepo },
        { provide: NOTIFICATION_CHANNELS, useValue: [] },
      ],
    }).compile();

    const svc2 = moduleNoChannels.get(NotificationsService);
    const dto  = { title: 'X', body: 'Y', type: 'info' as const };
    mockRepo.save.mockResolvedValue(mockNotification);
    mockRepo.create.mockReturnValue(mockNotification);

    await expect(svc2.dispatch(dto)).resolves.not.toThrow();
  });
});
