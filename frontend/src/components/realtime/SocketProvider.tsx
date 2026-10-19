import React, { useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from '../../hooks/useAuth';
import { SocketContext } from '../../hooks/socketContext';
import type { SocketContextValue } from '../../hooks/socketContext';
import type { AppSocket } from '../../types/realtime';

//ONE socket for the whole app, opened when someone logs in and closed on logout
//features (presence, likes, notifications, chat) all listen on this same socket instead of opening their own
export const SocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, expireSession } = useAuth();
  const userId = user?.id;

  const [socket, setSocket] = useState<AppSocket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [onlineUserIds, setOnlineUserIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!userId) return; //logged out -> no socket backend would kick us anyway (no cookie)

    //no url = same origin as the page (https://localhost thru caddy), so the httpOnly
    //access_token cookie rides along on the handshake
    //path must match the gateways path
    const s: AppSocket = io({ path: '/api/socket.io' });

    s.on('connect', () => {
      setSocket(s);
      setIsConnected(true);
    });
    //socket.io retries by itself after a network drop, on reconnect the backend sends a fresh snapshot.
    //'io server disconnect' is different: the BACKEND kicked us on purpose (jwt expired or invalid, see
    //handleConnection + the expiry timer in the gateway). socket.io doesnt retry that one, and the
    //session is over anyway -> log out locally so the user lands on login with "session expired"
    //a backend restart or wifi drop has another reason ('transport close') and just reconnects
    s.on('disconnect', (reason) => {
      setIsConnected(false);
      if (reason === 'io server disconnect') expireSession();
    });

    s.on('presence:snapshot', ({ userIds }) => setOnlineUserIds(new Set(userIds)));
    s.on('presence:update', ({ userId: changedId, isOnline }) => {
      setOnlineUserIds((prev) => {
        const next = new Set(prev); //new Set so react sees a new reference and rerenders
        if (isOnline) next.add(changedId);
        else next.delete(changedId);
        return next;
      });
    });

    //runs on logout on switching user and on unmount (strictmode mounts twice in dev thats why we see 2 connects)
    return () => {
      s.disconnect(); //fires our disconnect listener -> isConnected false
      s.removeAllListeners();
      setSocket(null);
      setOnlineUserIds(new Set());
    };
  }, [userId, expireSession]);

  const value = useMemo<SocketContextValue>(
    () => ({ socket, isConnected, onlineUserIds }),
    [socket, isConnected, onlineUserIds]
  );

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
};
