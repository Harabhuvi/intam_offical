import { IsString, IsEnum, IsOptional, IsUUID } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { NotificationType } from '../notification.entity';

export class CreateNotificationDto {
  @ApiProperty() @IsString() title: string;
  @ApiProperty() @IsString() body: string;
  @ApiProperty({ enum: ['info','warning','success','error'] })
  @IsEnum(['info','warning','success','error']) type: NotificationType;
  @ApiPropertyOptional() @IsOptional() @IsUUID() userId?: string;
}
