/**
 * Shared application-wide constants used across decorators, guards,
 * exception filters, and pagination utilities.
 */
export const METADATA_KEYS = {
  IS_PUBLIC: 'isPublic',
  ROLES: 'roles',
} as const;

export const PAGINATION_DEFAULTS = {
  PAGE: 1,
  LIMIT: 10,
  MAX_LIMIT: 100,
} as const;

/** PostgreSQL SQLSTATE error codes mapped by GlobalExceptionFilter & services. */
export const PG_ERROR_CODES = {
  UNIQUE_VIOLATION:             '23505',
  INVALID_TEXT_REPRESENTATION:  '22P02',
  FOREIGN_KEY_VIOLATION:        '23503',
  NOT_NULL_VIOLATION:           '23502',
  CHECK_VIOLATION:              '23514',
  STATEMENT_TIMEOUT:            '57014',  // query_canceled due to statement_timeout
  TOO_MANY_CONNECTIONS:         '53300',
  CONNECTION_FAILURE:           '08006',
  SERIALIZATION_FAILURE:        '40001',  // transaction retry candidate
  DEADLOCK_DETECTED:            '40P01',  // transaction retry candidate
} as const;
