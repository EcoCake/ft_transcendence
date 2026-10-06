import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api';
import i18n from '../i18n';
import { useAuth } from './useAuth';

//shape of GET /follows/:id/followers|following (backend PublicUser)
export interface FollowUser {
  id: string;
  username: string;
  displayName?: string;
  avatar?: string;
}

const errorMessage = (err: unknown) =>
  err instanceof Error ? err.message : i18n.t('common.genericError', 'Something went wrong');

//follow lists + reblogged post ids for one profile. userId can be empty when
//we only know a username with no posts (no GET /users/:username yet), then
//theres nothing to fetch and follow is unavailable
export const useProfile = (userId: string) => {
  const { user } = useAuth();
  const [followers, setFollowers] = useState<FollowUser[]>([]);
  const [following, setFollowing] = useState<FollowUser[]>([]);
  const [rebloggedPostIds, setRebloggedPostIds] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(Boolean(userId));
  const [isTogglingFollow, setIsTogglingFollow] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;

    Promise.all([
      api.get<FollowUser[]>(`/follows/${userId}/followers`),
      api.get<FollowUser[]>(`/follows/${userId}/following`),
      api.get<{ id: string }[]>(`/reblogs/user/${userId}`),
    ])
      .then(([followersRes, followingRes, reblogsRes]) => {
        if (cancelled) return;
        setFollowers(followersRes);
        setFollowing(followingRes);
        setRebloggedPostIds(new Set(reblogsRes.map((p) => p.id)));
      })
      .catch((err) => !cancelled && setError(errorMessage(err)))
      .finally(() => !cancelled && setIsLoading(false));

    return () => {
      cancelled = true;
    };
  }, [userId]);

  const isFollowing = Boolean(user && followers.some((f) => f.id === user.id));

  //optimistic, rolled back if the api refuses (eg 409 already following)
  const toggleFollow = useCallback(async () => {
    if (!user || !userId || isTogglingFollow) return;
    const me: FollowUser = {
      id: user.id,
      username: user.username,
      displayName: user.displayName ?? undefined,
      avatar: user.avatarUrl ?? undefined,
    };
    const wasFollowing = followers.some((f) => f.id === user.id);

    setIsTogglingFollow(true);
    setError(null);
    setFollowers((prev) =>
      wasFollowing ? prev.filter((f) => f.id !== user.id) : [...prev, me]
    );
    try {
      if (wasFollowing) await api.delete(`/follows/${userId}`);
      else await api.post(`/follows/${userId}`);
    } catch (err) {
      setFollowers((prev) =>
        wasFollowing ? [...prev, me] : prev.filter((f) => f.id !== user.id)
      );
      setError(errorMessage(err));
    } finally {
      setIsTogglingFollow(false);
    }
  }, [user, userId, followers, isTogglingFollow]);

  return {
    followers,
    following,
    rebloggedPostIds,
    isFollowing,
    isLoading,
    isTogglingFollow,
    error,
    toggleFollow,
  };
};
