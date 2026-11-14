import type { UserRole } from './user';

//shape of GET /follows/:id/followers|following and of the follow:changed socket event (backend PublicUser)
export interface FollowUser {
  id: string;
  username: string;
  displayName?: string;
  avatar?: string;
  role?: UserRole;
}
