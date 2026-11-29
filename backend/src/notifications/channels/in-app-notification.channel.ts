import { Injectable, Logger } from '@nestjs/common';
import type { INotificationChannel, NotificationPayload } from './notification-channel.interface';

/**
 * Concrete Strategy: In-app notifications (persisted to DB via NotificationsService).
 */
@Injectable()
export class InAppNotificationChannel implements INotificationChannel {
  readonly channelName = 'in-app';
  private readonly logger = new Logger(InAppNotificationChannel.name);

  async send(payload: NotificationPayload): Promise<void> {
    // Real impl: call NotificationsService.create(payload)
    this.logger.log(`[IN-APP] → ${payload.title}: ${payload.body}`);
  }
}
