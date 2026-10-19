import { createContext } from 'react';
import type { CurrentUser, UpdateProfilePayload } from '../types/user';

export type LoginOutcome = { status: 'ok' } | { status: '2fa'; tempToken: string };

export interface AuthContextValue {
  user: CurrentUser | null;
  isLoading: boolean;
  //true when /auth/me failed for a reason other than 401 (backend down etc)
  sessionError: boolean;
  //true after the session ran out mid-use (401 or socket kicked), login page shows "session expired"
  sessionExpired: boolean;
  expireSession: () => void;
  checkSession: () => Promise<void>;
  login: (email: string, password: string) => Promise<LoginOutcome>;
  loginWithTwoFactor: (tempToken: string, code: string) => Promise<void>;
  register: (username: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (data: UpdateProfilePayload) => Promise<void>;
  refreshUser: () => Promise<void>;
}

//lives in its own .ts file so AuthProvider.tsx only exports a component
//(keeps react-refresh/only-export-components happy)
export const AuthContext = createContext<AuthContextValue | null>(null);
