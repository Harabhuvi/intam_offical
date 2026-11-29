import type { User } from '../../users/user.entity';

/**
 * Encapsulation: The password and other internal fields are NEVER sent to clients.
 * This serialiser is the single gateway from entity → public response.
 *
 * OCP: To add a new field to the public response, extend this; nothing else changes.
 */
export interface PublicUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  role: string;
  avatar?: string;
  isActive: boolean;
  createdAt: Date;
}

export function serialiseUser(user: User): PublicUser {
  return {
    id:        user.id,
    email:     user.email,
    firstName: user.firstName,
    lastName:  user.lastName,
    fullName:  `${user.firstName} ${user.lastName}`,
    role:      user.role,
    avatar:    user.avatar,
    isActive:  user.isActive,
    createdAt: user.createdAt,
  };
}
