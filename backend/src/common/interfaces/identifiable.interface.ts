/**
 * ISP: Every entity that can be identified by a UUID ID.
 * Abstraction: Consumers depend on this contract, not concrete entities.
 */
export interface Identifiable {
  id: string;
}
