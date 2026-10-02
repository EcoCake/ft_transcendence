import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { api, ApiError } from '../../lib/api';
import { AuthContext } from '../../hooks/authContext';
import type { AuthContextValue, LoginOutcome } from '../../hooks/authContext';
import type { CurrentUser, LoginResult, UpdateProfilePayload } from '../../types/user';

//cookie is httpOnly so js cant check it directly, asking /me is the only
//way to know if theres a live session. 401 just means logged out
const fetchMe = async (): Promise<CurrentUser | null> => {
  try {
    return await api.get<CurrentUser>('/auth/me');
  } catch (err) {
    if (!(err instanceof ApiError) || err.status !== 401) console.error(err);
    return null;
  }
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    setUser(await fetchMe());
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchMe().then((me) => {
      if (cancelled) return;
      setUser(me);
      setIsLoading(false);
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
  }, []);

  const updateProfile = useCallback(async (data: UpdateProfilePayload) => {
    setUser(await api.patch<CurrentUser>('/auth/me', data));
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      login,
      loginWithTwoFactor,
      register,
      logout,
      updateProfile,
      refreshUser,
    }),
    [user, isLoading, login, loginWithTwoFactor, register, logout, updateProfile, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
