import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotificationEntity } from './notification.entity';
import { NotificationsService } from './notifications.service';
import { NotificationsController } from './notifications.controller';
import { InAppNotificationChannel } from './channels/in-app-notification.channel';
import { EmailNotificationChannel } from './channels/email-notification.channel';
import { NOTIFICATION_CHANNELS } from './channels/notification-channel.interface';
import { NotificationDispatcherService } from './dsa/notification-dispatcher.service';
import { User } from '../users/user.entity';

/**
 * DIP wiring: bind the channel array.
 * To add SMS: push SmsNotificationChannel into the useValue array.
 *
 * DSA wiring:
 *  - NotificationDispatcherService: PriorityQueue (MinHeap) for CRITICAL > NORMAL > LOW dispatch.
 *                                   LRUCache<userId, unread[]> for O(1) unread-count reads.
 *                                   Automatic retry up to 3× with priority penalty on failure.
 *
 * User entity is registered here so TypeORM resolves the ManyToOne FK from
 * NotificationEntity.userId → User.id without a circular module dependency.
 */
@Module({
  imports: [TypeOrmModule.forFeature([NotificationEntity, User])],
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
