import type { ListOptions, PaginatedResult } from './paginated.interface';

/**
 * Abstraction: The canonical contract every domain service must fulfil.
 *
 * OOP Pillars:
 *  - Abstraction  : Controllers depend on ICrudService<T, C, U>, never concrete services.
 *  - Polymorphism : Any service implementing ICrudService is interchangeable.
 *  - DIP          : High-level modules (controllers) depend on this abstraction.
 *
 * @template T  - The entity / response type
 * @template C  - The create-DTO type
 * @template U  - The update-DTO type (defaults to Partial<C>)
 */
export interface ICrudService<T, C, U = Partial<C>> {
  findAll(options?: ListOptions): Promise<PaginatedResult<T>>;
  findById(id: string): Promise<T>;
  create(dto: C): Promise<T>;
  update(id: string, dto: U): Promise<T>;
  remove(id: string): Promise<void>;
}
