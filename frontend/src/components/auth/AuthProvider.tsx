import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { api, ApiError, setSessionExpiredHandler } from '../../lib/api';
import { AuthContext } from '../../hooks/authContext';
import type { AuthContextValue, LoginOutcome } from '../../hooks/authContext';
import type { CurrentUser, LoginResult, UpdateProfilePayload } from '../../types/user';

//cookie is httpOnly so js cant check it directly, asking /me is the only
//way to know if theres a live session. only a 401 means logged out, anything
//else (backend down, 500) gets rethrown so we dont kick the user to /login
//for a problem that has nothing to do with their session
const fetchMe = async (): Promise<CurrentUser | null> => {
  try {
    return await api.get<CurrentUser>('/auth/me');
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) return null;
    throw err;
  }
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [sessionError, setSessionError] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(false);

  //errors propagate to the caller (login form, 2fa settings) so they can show them
  const refreshUser = useCallback(async () => {
    const me = await fetchMe();
    setUser(me);
    if (me) setSessionExpired(false); //logged in again, the "session expired" note can go
  }, []);

  //the session ran out while the app was open (a 401 mid-use or the backend kicked our socket
  //at jwt expiry). drop the user locally -> RequireAuth sends us to /login which shows why
  //safe to call several times (a few requests can 401 at once + the socket)
  const expireSession = useCallback(() => {
    setUser(null);
    setSessionExpired(true);
  }, []);

  //let api.ts call expireSession on a mid-session 401, from anywhere in the app
  useEffect(() => {
    setSessionExpiredHandler(expireSession);
    return () => setSessionExpiredHandler(null);
  }, [expireSession]);

  //initial session check, also what the retry button on the error screen runs
  const checkSession = useCallback(async () => {
    setIsLoading(true);
    setSessionError(false);
    try {
      setUser(await fetchMe());
    } catch (err) {
      console.error(err);
      setSessionError(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchMe()
      .then((me) => {
        if (!cancelled) setUser(me);
      })
      .catch((err: unknown) => {
        console.error(err);
        if (!cancelled) setSessionError(true);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(
    async (email: string, password: string): Promise<LoginOutcome> => {
      const result = await api.post<LoginResult>('/auth/login', { email, password });
      if ('twoFactorRequired' in result) {
        return { status: '2fa', tempToken: result.tempToken };
      }
      await refreshUser();
      return { status: 'ok' };
    },
    [refreshUser]
  );

  const loginWithTwoFactor = useCallback(
    async (tempToken: string, code: string) => {
      await api.post('/auth/2fa/login', { tempToken, code });
      await refreshUser();
    },
    [refreshUser]
  );

  //register doesnt set a cookie on the backend, so log straight in after
  const register = useCallback(
    async (username: string, email: string, password: string) => {
      await api.post('/auth/register', { username, email, password });
      await login(email, password);
    },
    [login]
  );

  const logout = useCallback(async () => {
    await api.post('/auth/logout');
    setUser(null);
    setSessionExpired(false); //logged out on purpose, not expired
  }, []);

  const updateProfile = useCallback(async (data: UpdateProfilePayload) => {
    setUser(await api.patch<CurrentUser>('/auth/me', data));
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      sessionError,
      sessionExpired,
      expireSession,
      checkSession,
      login,
      loginWithTwoFactor,
      register,
      logout,
      updateProfile,
      refreshUser,
    }),
    [user, isLoading, sessionError, sessionExpired, expireSession, checkSession, login, loginWithTwoFactor, register, logout, updateProfile, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
