import { IsString, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UploadMediaDto {
  @ApiPropertyOptional({ default: 'general' })
  @IsOptional()
  @IsString()
  folder?: string = 'general';
}
