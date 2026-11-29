import { Injectable, NotFoundException, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotificationEntity, NotificationType } from './notification.entity';
import { NOTIFICATION_CHANNELS } from '../common/notifications/notification-channel.interface';
import type { INotificationChannel, NotificationPayload } from '../common/notifications/notification-channel.interface';
import type { CreateNotificationDto } from './dto/create-notification.dto';
import type { PaginatedResult, ListOptions } from '../common/interfaces';
import { buildWhere, resolveOrder, resolvePaging } from '../common/utils/list-query.util';

export interface NotificationListOptions extends ListOptions {
  isRead?: boolean;
  type?: NotificationType;
}

@Injectable()
export class NotificationsService {
  private static readonly SORTABLE = ['createdAt', 'type', 'isRead'] as const;

  constructor(
    @InjectRepository(NotificationEntity)
    private readonly repo: Repository<NotificationEntity>,
    @Inject(NOTIFICATION_CHANNELS)
    private readonly channels: INotificationChannel[],
  ) {}

  async dispatch(dto: CreateNotificationDto): Promise<NotificationEntity> {
    const entity = this.repo.create(dto);
    const saved  = await this.repo.save(entity);

    const payload: NotificationPayload = {
      userId:  saved.userId,
      title:   saved.title,
      body:    saved.body,
      type:    saved.type,
    };

    await Promise.allSettled(
      this.channels.map((ch) => ch.send(payload)),
    );

    return saved;
  }

  async findAll(options?: NotificationListOptions): Promise<PaginatedResult<NotificationEntity>> {
    const { page, limit, skip } = resolvePaging(options, 20, 100);
    const where = buildWhere<NotificationEntity>(
      {
        ...(options?.isRead !== undefined ? { isRead: options.isRead } : {}),
        ...(options?.type ? { type: options.type } : {}),
      },
      ['title', 'body'],
      options?.search,
    );
    const hasWhere = Array.isArray(where) ? where.length > 0 : Object.keys(where).length > 0;
    const order    = options?.sortBy
      ? resolveOrder<NotificationEntity>(options, NotificationsService.SORTABLE, { createdAt: 'DESC' })
      : { createdAt: 'DESC' as const };

    const [data, total] = await this.repo.findAndCount({
      ...(hasWhere ? { where } : {}),
      order,
      skip,
      take: limit,
    });

    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  /** Uses composite index (userId, isRead, createdAt) → O(log n + k). */
  async findByUser(
    userId: string,
    options?: NotificationListOptions,
  ): Promise<PaginatedResult<NotificationEntity>> {
    const { page, limit, skip } = resolvePaging(options, 20, 50);
    const where: Record<string, unknown> = { userId };
    if (options?.isRead !== undefined) where.isRead = options.isRead;
    if (options?.type) where.type = options.type;

    const [data, total] = await this.repo.findAndCount({
      where,
      order: { createdAt: 'DESC' },
      skip,
      take: limit,
    });

    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findById(id: string): Promise<NotificationEntity> {
    const n = await this.repo.findOneBy({ id });
    if (!n) throw new NotFoundException('Notification not found');
    return n;
  }

  async markRead(id: string): Promise<NotificationEntity> {
    const n = await this.findById(id);
    n.markRead();
    return this.repo.save(n);
  }

  async remove(id: string): Promise<void> {
    const n = await this.findById(id);
    await this.repo.remove(n);
  }
}
