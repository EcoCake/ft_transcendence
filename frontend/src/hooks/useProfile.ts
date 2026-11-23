import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useAuth } from './useAuth';
import { useSocket } from './useSocket';
import type { FollowUser } from '../types/follow';
import { errorMessage } from '../utils/errorMessage';

export type { FollowUser };

//add/remove by id, never twice: our own optimistic click and the socket echo of it both land here
const withUser = (list: FollowUser[], u: FollowUser) =>
  list.some((f) => f.id === u.id) ? list : [...list, u];
const withoutUser = (list: FollowUser[], id: string) =>
  list.some((f) => f.id === id) ? list.filter((f) => f.id !== id) : list;

//follow lists + reblogged post ids for one profile. 
// //(see usePublicProfile), can be empty while loading or for an unknown user -> nothing fetched, no follow
export const useProfile = (userId: string) => {
  const { user } = useAuth();
  const { socket } = useSocket();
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

  //live follower/following counts. the event goes to everyone, we only care if it touches this profile:
  //they got followed -> followers list, they followed someone -> following list
  useEffect(() => {
    if (!socket || !userId) return;

    const handleFollow = ({ follower, followed, isFollowing: nowFollowing }: {
      follower: FollowUser;
      followed: FollowUser;
      isFollowing: boolean;
    }) => {
      if (followed.id === userId) {
        setFollowers((prev) => (nowFollowing ? withUser(prev, follower) : withoutUser(prev, follower.id)));
      }
      if (follower.id === userId) {
        setFollowing((prev) => (nowFollowing ? withUser(prev, followed) : withoutUser(prev, followed.id)));
      }
    };

    //socket.io doesnt replay events we missed while disconnected, so refetch the lists once back (same as useFeed)
    const handleReconnect = () => {
      Promise.all([
        api.get<FollowUser[]>(`/follows/${userId}/followers`),
        api.get<FollowUser[]>(`/follows/${userId}/following`),
      ])
        .then(([followersRes, followingRes]) => {
          setFollowers(followersRes);
          setFollowing(followingRes);
        })
        .catch(() => {}); //keep what we have, next event or reload fixes it
    };

    socket.on('follow:changed', handleFollow);
    socket.io.on('reconnect', handleReconnect);
    return () => {
      socket.off('follow:changed', handleFollow);
      socket.io.off('reconnect', handleReconnect);
    };
  }, [socket, userId]);

  const isFollowing = Boolean(user && followers.some((f) => f.id === user.id));

  //optimistic, rolled back if the api refuses (eg 409 already following).
  //resolves to the new state (true = now following) so the page can toast it, null when nothing changed
  const toggleFollow = useCallback(async (): Promise<boolean | null> => {
    if (!user || !userId || isTogglingFollow) return null;
    const me: FollowUser = {
      id: user.id,
      username: user.username,
      displayName: user.displayName ?? undefined,
      avatar: user.avatarUrl ?? undefined,
    };
    const wasFollowing = followers.some((f) => f.id === user.id);

    setIsTogglingFollow(true);
    setError(null);
    setFollowers((prev) => (wasFollowing ? withoutUser(prev, user.id) : withUser(prev, me)));
    try {
      if (wasFollowing) await api.delete(`/follows/${userId}`);
      else await api.post(`/follows/${userId}`);
      return !wasFollowing;
    } catch (err) {
      setFollowers((prev) => (wasFollowing ? withUser(prev, me) : withoutUser(prev, user.id)));
      setError(errorMessage(err));
      return null;
    } finally {
      setIsTogglingFollow(false);
    }
  }, [user, userId, followers, isTogglingFollow]);

  const removeFollower = useCallback(async (followerId: string) => {
    try {
      await api.delete(`/follows/followers/${followerId}`);
    } catch {
      //nothing removed, list stays as it is
    }
  }, []);

  return {
    followers,
    following,
    rebloggedPostIds,
    isFollowing,
    isLoading,
    isTogglingFollow,
    error,
    toggleFollow,
    removeFollower,
  };
};
