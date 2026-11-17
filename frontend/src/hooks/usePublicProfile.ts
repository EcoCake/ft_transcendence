import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useSocket } from './useSocket';
import type { PublicProfile, UserRole } from '../types/user';

type Result = { username: string; profile: PublicProfile | null };

//GET /users/:username for someone elses profile. null = own profile, nothing to fetch
export const usePublicProfile = (username: string | null) => {
  const [result, setResult] = useState<Result | null>(null);
  const { socket } = useSocket();

  useEffect(() => {
    if (!username) return;
    let cancelled = false;

    api.get<PublicProfile>(`/users/${encodeURIComponent(username)}`)
      .then((profile) => !cancelled && setResult({ username, profile }))
      .catch(() => !cancelled && setResult({ username, profile: null })); //404 or backend down -> page uses the fallback

    return () => {
      cancelled = true;
    };
  }, [username]);

  //role badge + mod tools follow the new role right away, ours (applyRole after the PATCH) or
  //someone elses change (socket). only touches the profile if its the user that changed
  const applyRole = useCallback((userId: string, role: UserRole) => {
    setResult((prev) =>
      prev?.profile?.id === userId ? { ...prev, profile: { ...prev.profile, role } } : prev
    );
  }, []);

  //same for an admin editing their display name / bio
  const applyProfile = useCallback((userId: string, name: string, bio: string | null) => {
    setResult((prev) =>
      prev?.profile?.id === userId ? { ...prev, profile: { ...prev.profile, name, bio } } : prev
    );
  }, []);

  useEffect(() => {
    if (!socket) return;
    const handleRole = ({ userId, role }: { userId: string; role: UserRole }) => applyRole(userId, role);
    const handleProfile = ({ userId, name, bio }: { userId: string; name: string; bio: string | null }) =>
      applyProfile(userId, name, bio);
    socket.on('user:role', handleRole);
    socket.on('user:profile', handleProfile);
    return () => {
      socket.off('user:role', handleRole);
      socket.off('user:profile', handleProfile);
    };
  }, [socket, applyRole, applyProfile]);

  //only trust an answer that belongs to the username we are showing NOW
  return { profile: result?.username === username ? result.profile : null, applyRole, applyProfile };
};
