import { IsString, IsOptional, IsEnum, IsArray, IsBoolean } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { JobType } from '../career.entity';

export class CreateCareerDto {
  @ApiProperty() @IsString() title: string;
  @ApiProperty() @IsString() department: string;
  @ApiProperty() @IsString() location: string;
  @ApiProperty({ enum: ['full-time','part-time','contract','remote'] })
  @IsEnum(['full-time','part-time','contract','remote']) type: JobType;
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
  @ApiPropertyOptional({ type: [String] }) @IsOptional() @IsArray() requirements?: string[];
  @ApiPropertyOptional() @IsOptional() @IsString() salary?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isRemote?: boolean;
}
