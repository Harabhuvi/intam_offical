import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotificationEntity } from './notification.entity';
import { NotificationsService } from './notifications.service';
import { NotificationsController } from './notifications.controller';
import { InAppNotificationChannel } from '../common/notifications/in-app-notification.channel';
import { EmailNotificationChannel } from '../common/notifications/email-notification.channel';
import { NOTIFICATION_CHANNELS } from '../common/notifications/notification-channel.interface';
import { NotificationDispatcherService } from './dsa/notification-dispatcher.service';

/**
 * DIP wiring: bind the channel array.
 * To add SMS: push SmsNotificationChannel into the useValue array.
 *
 * DSA wiring:
 *  - NotificationDispatcherService: PriorityQueue (MinHeap) for CRITICAL > NORMAL > LOW dispatch.
 *                                   LRUCache<userId, unread[]> for O(1) unread-count reads.
 *                                   Automatic retry up to 3× with priority penalty on failure.
 */
@Module({
  imports: [TypeOrmModule.forFeature([NotificationEntity])],
  providers: [
    NotificationsService,
    InAppNotificationChannel,
    EmailNotificationChannel,
    {
      provide: NOTIFICATION_CHANNELS,
      useFactory: (
        inApp:  InAppNotificationChannel,
        email:  EmailNotificationChannel,
      ) => [inApp, email],
      inject: [InAppNotificationChannel, EmailNotificationChannel],
    },
    NotificationDispatcherService,
  ],
  controllers: [NotificationsController],
  exports: [NotificationsService, NotificationDispatcherService],
})
export class NotificationsModule {}
