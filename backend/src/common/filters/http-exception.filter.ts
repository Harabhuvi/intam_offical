import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { QueryFailedError } from 'typeorm';
import { Request, Response } from 'express';
import { PG_ERROR_CODES } from '../constants/app.constants';

export interface ErrorResponse {
  success: false;
  statusCode: number;
  error: string;
  message: string | string[];
  path: string;
  timestamp: string;
}

/**
 * GlobalExceptionFilter — Centralized exception handling.
 *
 * Normalizes EVERY error (NestJS HttpException, class-validator errors,
 * PostgreSQL QueryFailedError, unexpected runtime errors) into a single
 * predictable JSON envelope without ever leaking stack traces or SQL details.
 */
@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx      = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request  = ctx.getRequest<Request>();

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let error      = 'Internal Server Error';
    let message: string | string[] = 'Internal server error';

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const res  = exception.getResponse();
      if (typeof res === 'string') {
        message = res;
        error   = HttpStatus[statusCode] ?? 'Error';
      } else if (res && typeof res === 'object') {
        const body = res as { message?: string | string[]; error?: string };
        message = body.message ?? exception.message;
        error   = body.error ?? HttpStatus[statusCode] ?? 'Error';
      }
    } else if (exception instanceof QueryFailedError) {
      const pgCode = (exception as unknown as { driverError?: { code?: string }; code?: string })
        ?.driverError?.code ?? (exception as unknown as { code?: string })?.code;
      if (pgCode === PG_ERROR_CODES.UNIQUE_VIOLATION) {
        statusCode = HttpStatus.CONFLICT;
        error      = 'Conflict';
        message    = 'A record with this unique value already exists';
      } else if (pgCode === PG_ERROR_CODES.INVALID_TEXT_REPRESENTATION) {
        statusCode = HttpStatus.BAD_REQUEST;
        error      = 'Bad Request';
        message    = 'Invalid identifier format';
      } else if (pgCode === PG_ERROR_CODES.FOREIGN_KEY_VIOLATION) {
        statusCode = HttpStatus.BAD_REQUEST;
        error      = 'Bad Request';
        message    = 'Referenced resource does not exist';
      } else if (pgCode === PG_ERROR_CODES.NOT_NULL_VIOLATION) {
        statusCode = HttpStatus.BAD_REQUEST;
        error      = 'Bad Request';
        message    = 'A required field is missing';
      } else if (pgCode === PG_ERROR_CODES.CHECK_VIOLATION) {
        statusCode = HttpStatus.UNPROCESSABLE_ENTITY;
        error      = 'Unprocessable Entity';
        message    = 'Value violates a database constraint';
      } else if (pgCode === PG_ERROR_CODES.STATEMENT_TIMEOUT) {
        statusCode = HttpStatus.GATEWAY_TIMEOUT;
        error      = 'Gateway Timeout';
        message    = 'Database query timed out';
      } else if (pgCode === PG_ERROR_CODES.TOO_MANY_CONNECTIONS) {
        statusCode = HttpStatus.SERVICE_UNAVAILABLE;
        error      = 'Service Unavailable';
        message    = 'Database connection pool exhausted — please retry';
      } else if (pgCode === PG_ERROR_CODES.SERIALIZATION_FAILURE || pgCode === PG_ERROR_CODES.DEADLOCK_DETECTED) {
        statusCode = HttpStatus.CONFLICT;
        error      = 'Conflict';
        message    = 'Transaction conflict — please retry the request';
      }
    }

    if (statusCode >= 500) {
      this.logger.error(
        `${request.method} ${request.url} -> ${statusCode}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    } else {
      this.logger.warn(`${request.method} ${request.url} -> ${statusCode}: ${JSON.stringify(message)}`);
    }

    const payload: ErrorResponse = {
      success: false,
      statusCode,
      error,
      message,
      path: request.url,
      timestamp: new Date().toISOString(),
    };

    response.status(statusCode).json(payload);
  }
}
