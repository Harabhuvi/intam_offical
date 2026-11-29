import { BadRequestException } from '@nestjs/common';
import { ILike } from 'typeorm';
import type { FindOptionsOrder, FindOptionsWhere } from 'typeorm';
import type { ListOptions } from '../interfaces/paginated.interface';
import { PAGINATION_DEFAULTS } from '../constants/app.constants';

/** Escape LIKE wildcards so user input like "100%" is matched literally. */
export function escapeLike(term: string): string {
  return term.replace(/[\\%_]/g, '\\$&');
}

/**
 * Resolve ORDER BY from user input.
 *  - sortBy must be in `allowed`, otherwise 400 (never reaches SQL).
 *  - `id` is always appended as a tie-breaker. Without it, offset pagination over a
 *    non-unique sort key (e.g. many rows share a createdAt) can duplicate or skip rows
 *    between pages, because PostgreSQL gives no ordering guarantee among ties.
 *
 * Time: O(a) membership check, a = allowed columns (≤ ~6).
 */
export function resolveOrder<E>(
  opts: ListOptions | undefined,
  allowed: readonly string[],
  fallback: Record<string, 'ASC' | 'DESC'>,
): FindOptionsOrder<E> {
  let order: Record<string, 'ASC' | 'DESC'> = fallback;
  if (opts?.sortBy) {
    if (!allowed.includes(opts.sortBy)) {
      throw new BadRequestException(`sortBy must be one of: ${allowed.join(', ')}`);
    }
    order = { [opts.sortBy]: opts.order ?? 'ASC' };
  }
  return { ...order, id: 'ASC' } as unknown as FindOptionsOrder<E>;
}

/**
 * Build WHERE from exact-match filters (undefined values are skipped) and an optional
 * substring search OR-ed across `searchColumns`:
 *   (filters AND col1 ILIKE %q%) OR (filters AND col2 ILIKE %q%) …
 *
 * Note: a leading-wildcard ILIKE cannot use a B-tree index (sequential scan, O(n)).
 * That is acceptable for the CMS tables (hundreds of rows). If a searched table grows
 * past ~50k rows, add a pg_trgm GIN index on the column — see docs/api-complexity.md.
 */
export function buildWhere<E>(
  filters: Record<string, unknown>,
  searchColumns: readonly string[],
  search?: string,
): FindOptionsWhere<E> | FindOptionsWhere<E>[] {
  const base = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== undefined));
  const term = search?.trim();
  if (!term || searchColumns.length === 0) return base as FindOptionsWhere<E>;

  const pattern = `%${escapeLike(term)}%`;
  return searchColumns.map((c) => ({ ...base, [c]: ILike(pattern) })) as FindOptionsWhere<E>[];
}

/** Normalise page/limit with a hard cap. */
export function resolvePaging(
  opts: ListOptions | undefined,
  defaultLimit: number = PAGINATION_DEFAULTS.LIMIT,
  maxLimit: number = PAGINATION_DEFAULTS.MAX_LIMIT,
) {
  const page  = Math.max(opts?.page ?? PAGINATION_DEFAULTS.PAGE, 1);
  const limit = Math.min(Math.max(opts?.limit ?? defaultLimit, 1), maxLimit);
  return { page, limit, skip: (page - 1) * limit };
}
