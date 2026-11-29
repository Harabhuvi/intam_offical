import {
  Controller, Get, Post, Delete, Patch, Body, Param,
  Query, HttpCode, HttpStatus, ParseUUIDPipe, ForbiddenException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsEnum, IsOptional } from 'class-validator';
import { Transform } from 'class-transformer';
import { NotificationsService } from './notifications.service';
import type { NotificationType } from './notification.entity';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { ListQueryDto } from '../common/dto/list-query.dto';
import { Auth, CurrentUser, ApiCommonErrors } from '../common/decorators';

export class ListNotificationsQueryDto extends ListQueryDto {
  @ApiPropertyOptional({ type: Boolean })
  @IsOptional()
  @Transform(({ value }) => (value === 'true' ? true : value === 'false' ? false : value))
  @IsBoolean() isRead?: boolean;

  @ApiPropertyOptional({ enum: ['info', 'warning', 'success', 'error'] })
  @IsOptional() @IsEnum(['info', 'warning', 'success', 'error']) type?: NotificationType;
}

@ApiTags('Notifications')
@ApiCommonErrors()
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Auth('admin')
  @Get()
  @ApiOperation({ summary: 'List all notifications (admin, paginated/filtered/sorted)' })
  findAll(@Query() query: ListNotificationsQueryDto) {
    return this.notificationsService.findAll(query);
  }

  @Auth()
  @Get('user/:userId')
  @ApiOperation({ summary: 'Get paginated notifications for a user (self or admin)' })
  findByUser(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Query() query: ListNotificationsQueryDto,
    @CurrentUser() user: any,
  ) {
    if (user?.role !== 'admin' && user?.id !== userId) {
      throw new ForbiddenException('You can only access your own notifications');
    }
    return this.notificationsService.findByUser(userId, query);
  }

  @Auth('admin')
  @Get(':id')
  @ApiOperation({ summary: 'Get notification by ID (admin)' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.notificationsService.findById(id);
  }

  @Auth('admin')
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Dispatch notification across channels (admin)' })
  dispatch(@Body() dto: CreateNotificationDto) {
    return this.notificationsService.dispatch(dto);
  }

  @Auth()
  @Patch(':id/read')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark notification as read' })
  markRead(@Param('id', ParseUUIDPipe) id: string) {
    return this.notificationsService.markRead(id);
  }

  @Auth('admin')
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete notification (admin)' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.notificationsService.remove(id);
  }
}
