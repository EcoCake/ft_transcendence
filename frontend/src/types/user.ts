export type UserRole = 'user' | 'mod' | 'admin';

//shape of GET /api/auth/me (backend User entity minus @Exclude'd fields)
export interface CurrentUser {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  displayName: string | null;
  avatarUrl: string | null;
  bannerUrl: string | null;
  bio: string | null;
  isOnline: boolean;
  twoFactorEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateProfilePayload {
  displayName?: string;
  bio?: string;
  avatarUrl?: string;
  bannerUrl?: string;
}

//POST /auth/login either sets the cookie or asks for a 2fa code first
export type LoginResult =
  | { twoFactorRequired: true; tempToken: string }
  | { message: string };


  //same shapes as users.controller
export interface PublicProfile {
  id: string;
  name: string; //displayName if none then username, handled by backend
  username: string;
  bio: string | null;
  avatar?: string;
  banner?: string;
  isOnline: boolean;
  role: UserRole;
  createdAt: string;
}
//one row of GET /users?q= (navbar @users search)
export interface UserSearchResult {
  id: string;
  name: string;
  username: string;
  avatar?: string;
  isOnline: boolean;
  role: UserRole;
}
