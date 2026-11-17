import { useCallback, useEffect, useState, useRef } from 'react';
import { api } from '../lib/api';
import i18n from '../i18n';
import { useSocket } from './useSocket';
import type { AdminUser } from '../types/admin';
import type { UserRole } from '../types/user';

const errorMessage = (err: unknown) =>
  err instanceof Error ? err.message : i18n.t('common.genericError', 'Something went wrong');

//every account for the admin page. loaded once, then kept right by the same live events the feed uses:
//role changed, profile edited, account deleted (by us in a row, or by another admin somewhere else)
export const useAdminUsers = (enabled: boolean) => {
  const { socket } = useSocket();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [isLoading, setIsLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);
  const usersRef = useRef(users); //to keep user list updated
  useEffect(() => {
    usersRef.current = users;
  }, [users]);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      setUsers(await api.get<AdminUser[]>('/admin/users'));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    api.get<AdminUser[]>('/admin/users')
      .then((loaded) => !cancelled && setUsers(loaded))
      .catch((err) => !cancelled && setError(errorMessage(err)))
      .finally(() => !cancelled && setIsLoading(false));
    return () => {
      cancelled = true;
    };
  }, [enabled]);

  const patchUser = useCallback((userId: string, patch: Partial<AdminUser>) => {
    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, ...patch } : u)));
  }, []);

  useEffect(() => {
    if (!socket || !enabled) return;
    const handleRole = ({ userId, role }: { userId: string; role: UserRole }) => patchUser(userId, { role });
    const handleProfile = ({ userId, name, bio }: { userId: string; name: string; bio: string | null }) =>
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, bio, displayName: name === u.username ? u.displayName : name } : u))
      );
    const handleDeleted = ({ userId }: { userId: string }) =>
      setUsers((prev) => prev.filter((u) => u.id !== userId));
    //someone came online we dont have in the list = account made after we loaded the page, refetch
    const handlePresence = ({ userId, isOnline }: { userId: string; isOnline: boolean }) => {
      if (!usersRef.current.some((u) => u.id === userId)) {
        if (isOnline) void load();
          return;
      }
  patchUser(userId, { isOnline });
};
    socket.on('user:role', handleRole);
    socket.on('user:profile', handleProfile);
    socket.on('user:deleted', handleDeleted);
    socket.on('presence:update', handlePresence);
    return () => {
      socket.off('user:role', handleRole);
      socket.off('user:profile', handleProfile);
      socket.off('user:deleted', handleDeleted);
      socket.off('presence:update', handlePresence);
    };
  }, [socket, enabled, patchUser]);

  //edit modal on the admin page. rejects so the modal can show the error, same call as the profile menu
  const updateUser = useCallback(
    async (userId: string, displayName: string, bio: string) => {
      await api.patch(`/admin/users/${userId}`, { displayName: displayName || undefined, bio });
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, bio: bio || null, displayName: displayName || u.displayName } : u))
      );
    },
    []
  );

  const removeUser = useCallback((userId: string) => {
    setUsers((prev) => prev.filter((u) => u.id !== userId));
  }, []);

  return { users, isLoading, error, reload: load, patchUser, updateUser, removeUser };
};
