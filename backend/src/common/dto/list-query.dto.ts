import { IsIn, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationDto } from './pagination.dto';

/**
 * Standard list query: pagination + sorting + filtering + search.
 *
 * Security: every value is bound as a SQL parameter by TypeORM (never concatenated).
 * `sortBy` is additionally checked against a per-service allow-list, so clients can
 * never order by (or probe the existence of) arbitrary columns.
 */
export class ListQueryDto extends PaginationDto {
  @ApiPropertyOptional({ description: 'Column to sort by (allow-listed per resource)', example: 'createdAt' })
  @IsOptional() @IsString() @Matches(/^[A-Za-z]{1,30}$/, { message: 'sortBy must be a column name' })
  sortBy?: string;

  @ApiPropertyOptional({ enum: ['ASC', 'DESC'], description: 'Sort direction (case-insensitive)' })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.toUpperCase() : value))
  @IsIn(['ASC', 'DESC'])
  order?: 'ASC' | 'DESC';

  @ApiPropertyOptional({ description: 'Exact status filter', example: 'published' })
  @IsOptional() @IsString() @MaxLength(30)
  status?: string;

  @ApiPropertyOptional({ description: 'Case-insensitive substring search on the resource\'s searchable fields' })
  @IsOptional() @IsString() @MaxLength(100)
  search?: string;
}
