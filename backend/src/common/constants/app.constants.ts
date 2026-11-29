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
  UNIQUE_VIOLATION: '23505',
  INVALID_TEXT_REPRESENTATION: '22P02',
  FOREIGN_KEY_VIOLATION: '23503',
} as const;
