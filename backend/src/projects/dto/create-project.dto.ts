import { IsString, IsOptional, IsArray, IsBoolean, IsDateString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateProjectDto {
  @ApiProperty() @IsString() title: string;
  @ApiPropertyOptional() @IsOptional() @IsString() client?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() slug?: string;
  @ApiPropertyOptional({ type: [String] }) @IsOptional() @IsArray() technologies?: string[];
  @ApiPropertyOptional() @IsOptional() @IsString() imageUrl?: string;

  /**
   * ISO 8601 date string — validated by @IsDateString(), converted to Date
   * in ProjectsService.applyCreateDto before assigning to the entity.
   */
  @ApiPropertyOptional({ example: '2024-01-15T00:00:00.000Z' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ example: '2024-06-30T00:00:00.000Z' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional() @IsOptional() @IsBoolean() isFeatured?: boolean;
}
