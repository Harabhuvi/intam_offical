/**
 * ISP: Segregated interface for auditable entities.
 * Abstraction: Consumers that only need timestamps depend on this, not the full entity.
 */
export interface Timestamped {
  createdAt: Date;
  updatedAt: Date;
}
