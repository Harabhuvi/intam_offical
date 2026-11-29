/**
 * Abstraction: Generic pagination contract used by every read service.
 * Polymorphism: Any T can be paginated — results are interchangeable.
 */
export interface PaginationOptions {
  /** Page number, 1-based. Defaults to 1 when omitted. */
  page?: number;
  /** Items per page. Capped at 100 by AbstractCrudService. Defaults to 10. */
  limit?: number;
}

/** Pagination + sorting + filtering, as parsed from ListQueryDto. */
export interface ListOptions extends PaginationOptions {
  sortBy?: string;
  order?: 'ASC' | 'DESC';
  status?: string;
  search?: string;
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
