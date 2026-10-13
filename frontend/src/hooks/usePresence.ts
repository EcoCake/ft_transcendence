import { useCallback } from 'react';
import { useSocket } from './useSocket';

//small wrapper so components ask "is this user online?" without touching the socket
export const usePresence = () => {
  const { onlineUserIds } = useSocket();
  const isUserOnline = useCallback((userId: string) => onlineUserIds.has(userId), [onlineUserIds]);
  return { onlineUserIds, isUserOnline };
};
