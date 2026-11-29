import { Injectable, Logger } from '@nestjs/common';
import type { INotificationChannel, NotificationPayload } from './notification-channel.interface';

/**
 * Concrete Strategy: Email notifications via nodemailer / external SMTP.
 */
@Injectable()
export class EmailNotificationChannel implements INotificationChannel {
  readonly channelName = 'email';
  private readonly logger = new Logger(EmailNotificationChannel.name);

  async send(payload: NotificationPayload): Promise<void> {
    // Real impl: inject MailerService and send SMTP email
    this.logger.log(`[EMAIL] → ${payload.title} to user ${payload.userId ?? 'broadcast'}`);
  }
}
