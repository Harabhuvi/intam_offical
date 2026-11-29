/**
 * Strategy pattern: Different notification channels implement the same interface.
 * Polymorphism: NotificationsService dispatches to any INotificationChannel.
 * DIP: High-level NotificationsService depends on the abstraction, not email/SMS.
 * ISP: Clients that only send email import EmailChannel, not a bloated class.
 */
export interface NotificationPayload {
  userId?: string;
  title:   string;
  body:    string;
  type:    'info' | 'warning' | 'success' | 'error';
  meta?:   Record<string, unknown>;
}

export interface INotificationChannel {
  readonly channelName: string;
  send(payload: NotificationPayload): Promise<void>;
}

export const NOTIFICATION_CHANNELS = Symbol('NOTIFICATION_CHANNELS');
