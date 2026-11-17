import type { UserRole } from './user';

//one row of GET /admin/users (backend User entity minus the @Exclude'd fields), admins only
export interface AdminUser {
  id: string;
  username: string;
  email: string;
  displayName: string | null;
  avatarUrl: string | null;
  bio: string | null;
  role: UserRole;
  isOnline: boolean;
  twoFactorEnabled: boolean;
  createdAt: string;
}
