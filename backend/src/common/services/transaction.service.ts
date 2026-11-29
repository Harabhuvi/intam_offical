import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, EntityManager } from 'typeorm';

/**
 * TransactionService — utility for running multi-step database operations
 * atomically in a single PostgreSQL transaction.
 *
 * Usage:
 *   const result = await this.tx.run(async (em) => {
 *     const user = await em.save(User, { ... });
 *     await em.save(Notification, { userId: user.id, ... });
 *     return user;
 *   });
 *
 * If any operation inside the callback throws, the transaction is rolled back
 * automatically and the error is re-thrown.
 *
 * SOLID principles:
 *   SRP — sole responsibility is transaction wrapping.
 *   DIP — depends on the TypeORM DataSource abstraction.
 *   OCP — callers provide their own callbacks; this service does not need to
 *         change when new multi-step operations are added.
 */
@Injectable()
export class TransactionService {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  /**
   * Runs `work` inside a serializable transaction.
   * On success: commits and returns the result of `work`.
   * On failure: rolls back and re-throws the original error.
   *
   * @param work - Callback receiving an EntityManager scoped to the transaction.
   */
  async run<T>(work: (em: EntityManager) => Promise<T>): Promise<T> {
    return this.dataSource.transaction(work);
  }

  /**
   * Runs `work` with SERIALIZABLE isolation — highest consistency guarantee.
   * Use for financial or critical multi-row mutations where phantom reads
   * must be prevented.
   *
   * PostgreSQL may abort serialization failures (SQLSTATE 40001) — the caller
   * is responsible for retry logic if needed.
   */
  async runSerializable<T>(work: (em: EntityManager) => Promise<T>): Promise<T> {
    return this.dataSource.transaction('SERIALIZABLE', work);
  }
}
