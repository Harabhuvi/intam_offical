/**
 * ISP: Segregated interface for soft-deletable entities.
 */
export interface SoftDeletable {
  deletedAt?: Date;
  isDeleted: boolean;
}
