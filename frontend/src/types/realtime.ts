import type { Socket } from 'socket.io-client';

//every event the backend pushes to us (backend/src/realtime/realtime.gateway.ts)
//typing them means socket.on('presence:update', (data) => ...) knows what data looks like
export interface ServerToClientEvents {
  'presence:snapshot': (data: { userIds: string[] }) => void; //sent once right after connecting
  'presence:update': (data: { userId: string; isOnline: boolean }) => void; //someone came online / went offline
}

//events we send to the backend, none yet (chat will add some)
export type ClientToServerEvents = Record<string, never>;

export type AppSocket = Socket<ServerToClientEvents, ClientToServerEvents>;
