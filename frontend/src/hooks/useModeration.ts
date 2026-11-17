import { useState } from 'react';
import { api } from '../lib/api';
import i18n from '../i18n';
import type { UserRole } from '../types/user';

const errorMessage = (err: unknown) =>
  err instanceof Error ? err.message : i18n.t('common.genericError', 'Something went wrong');

//profile mod tools: give someone a role (mods: only user -> mod) or delete their account (admins).
//both reject on failure so the caller only shows the success toast / leaves the page when it worked
export const useModeration = (targetId: string) => {
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async <T>(action: () => Promise<T>): Promise<T> => {
    setIsPending(true);
    setError(null);
    try {
      return await action();
    } catch (err) {
      setError(errorMessage(err));
      throw err;
    } finally {
      setIsPending(false);
    }
  };

  const changeRole = (role: UserRole) =>
    run(() => api.patch<{ role: UserRole }>(`/admin/users/${targetId}/role`, { role }));

  //admin only: display name / bio
  const updateProfile = (displayName: string, bio: string) =>
    run(() => api.patch(`/admin/users/${targetId}`, { displayName: displayName || undefined, bio }));

  const deleteUser = () => run(() => api.delete(`/admin/users/${targetId}`));

  return { isPending, error, changeRole, updateProfile, deleteUser };
};
