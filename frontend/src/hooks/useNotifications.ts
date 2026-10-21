import { useState, useCallback, useEffect } from 'react';
import { api } from '../lib/api';
import { useSocket } from './useSocket';
import type { AppNotification, NotificationsResponse } from '../types/notification';

//list + unread count in ONE state object so every update changes both together,
//like a deleted notification only lowers the count if it was still unread
const EMPTY: NotificationsResponse = { items: [], unreadCount: 0 };

const markIdsRead = (prev: NotificationsResponse, ids: string[]): NotificationsResponse => {
  //only count the ones that flip unread -> read, so our own click + the socket echo of it dont count twice
  const flipped = prev.items.filter((n) => ids.includes(n.id) && !n.isRead).length;
  if (flipped === 0) return prev;
  return {
    items: prev.items.map((n) => (ids.includes(n.id) ? { ...n, isRead: true } : n)),
    unreadCount: Math.max(prev.unreadCount - flipped, 0),
  };
};

export const useNotifications = () => {
  const { socket } = useSocket();
  const [state, setState] = useState<NotificationsResponse>(EMPTY);

  //on failure the bell just stays as it was, a 401 is already handled by api.ts (session expired)
  const fetchNotifications = useCallback(async () => {
    try {
      setState(await api.get<NotificationsResponse>('/notifications'));
    } catch {
      /* keep old state */
    }
  }, []);

  //initial load, same pattern as useFeed: state only set from the promise callback and cancelled
  //so strictmodes double mount cant race. socket only exists while logged in, so wait for it
  useEffect(() => {
    if (!socket) return;
    let cancelled = false;
    api
      .get<NotificationsResponse>('/notifications')
      .then((loaded) => !cancelled && setState(loaded))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [socket]);

  useEffect(() => {
    if (!socket) return;

    const handleNew = (notification: AppNotification) => {
      setState((prev) => {
        if (prev.items.some((n) => n.id === notification.id)) return prev; //already got it from a refetch
        return {
          items: [notification, ...prev.items],
          unreadCount: prev.unreadCount + (notification.isRead ? 0 : 1),
        };
      });
    };

    //unreadRemoved comes from the backend, it also covers old notifications we never loaded
    const handleDeleted = ({ ids, unreadRemoved }: { ids: string[]; unreadRemoved: number }) => {
      setState((prev) => ({
        items: prev.items.filter((n) => !ids.includes(n.id)),
        unreadCount: Math.max(prev.unreadCount - unreadRemoved, 0),
      }));
    };

    const handleRead = ({ ids }: { ids: string[] | 'all' }) => {
      setState((prev) =>
        ids === 'all'
          ? { items: prev.items.map((n) => ({ ...n, isRead: true })), unreadCount: 0 }
          : markIdsRead(prev, ids)
      );
    };

    //missed events while the socket was down, same catch up as useFeed
    const handleReconnect = () => void fetchNotifications();

    socket.on('notification:new', handleNew);
    socket.on('notification:deleted', handleDeleted);
    socket.on('notification:read', handleRead);
    socket.io.on('reconnect', handleReconnect);
    return () => {
      socket.off('notification:new', handleNew);
      socket.off('notification:deleted', handleDeleted);
      socket.off('notification:read', handleRead);
      socket.io.off('reconnect', handleReconnect);
    };
  }, [socket, fetchNotifications]);

  //optimistic: badge drops right away, the socket echo then changes nothing (see markIdsRead)
  const markRead = useCallback(async (id: string) => {
    setState((prev) => markIdsRead(prev, [id]));
    try {
      await api.patch(`/notifications/${id}/read`);
    } catch {
      void fetchNotifications(); //didnt save, get the real state back
    }
  }, [fetchNotifications]);

  const markAllRead = useCallback(async () => {
    setState((prev) => ({ items: prev.items.map((n) => ({ ...n, isRead: true })), unreadCount: 0 }));
    try {
      await api.patch('/notifications/read-all');
    } catch {
      void fetchNotifications();
    }
  }, [fetchNotifications]);

  return {
    notifications: state.items,
    unreadCount: state.unreadCount,
    markRead,
    markAllRead,
  };
};
