import { createContext } from 'react';
import type { AppSocket } from '../types/realtime';

export interface SocketContextValue {
  //null until the first successful connect (and after logout)
  socket: AppSocket | null;
  //false while socket.io is reconnecting after a network drop/backend restart
  isConnected: boolean;
  onlineUserIds: Set<string>;
}

//own file for the same react-refresh reason as authContext.ts
export const SocketContext = createContext<SocketContextValue | null>(null);
