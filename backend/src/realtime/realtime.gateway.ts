import { Logger, type OnModuleInit } from '@nestjs/common';
import {
  WebSocketGateway,
  WebSocketServer,
  type OnGatewayConnection,
  type OnGatewayDisconnect,
} from '@nestjs/websockets';
import { JwtService } from '@nestjs/jwt';
import type { DefaultEventsMap, Server, Socket } from 'socket.io';
import type { JwtPayload } from '../auth/jwt-auth.guard';
import { UsersService } from '../users/users.service';
import { PresenceService } from './presence.service';

//what we stash on each socket after auth, socket.data is socket.ios per connection storage
//optional because its empty until handleConnection verified the cookie
interface SocketData {
  userId?: string;
  expiryTimer?: NodeJS.Timeout;
}

type AuthedSocket = Socket<
  DefaultEventsMap,
  DefaultEventsMap,
  DefaultEventsMap,
  SocketData
>;

//room every socket of one user joins, so we can target a user (notifications, dms) doesnt matter how many tabs they have
const userRoom = (userId: string) => `user:${userId}`;

//handshake is a normal http request so the browser sends our cookies with it
//but theres no cookie-parser middleware here (thats express only) so we read the raw header ourselves
const readCookie = (
  header: string | undefined,
  name: string,
): string | undefined => {
  if (!header) return undefined;
  for (const part of header.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return decodeURIComponent(rest.join('='));
  }
  return undefined;
};

//path under /api/ so caddy forwards it to the backend with the existing `handle /api/*` rule
//caddy upgrades http -> websocket on its own. setGlobalPrefix('api') does NOT apply to gateways hence the full path
//no cors option: frontend and socket are same origin thru caddy
@WebSocketGateway({ path: '/api/socket.io' })
export class RealtimeGateway
  implements OnGatewayConnection, OnGatewayDisconnect, OnModuleInit
{
  @WebSocketServer()
  server: Server; //the socket.io server nest fills this in. we use it to emit to everyone / to rooms

  private readonly logger = new Logger(RealtimeGateway.name);

  constructor(
    private jwtService: JwtService,
    private usersService: UsersService,
    private presence: PresenceService,
  ) {}

  async onModuleInit() {
    await this.usersService.resetAllOnline(); //see users.service, nobody is connected right after boot
  }

  //runs for every new socket. same job as JwtAuthGuard: read cookie, verify, remember who it is
  //a guard cant reject the connection itself (guards only run on incoming messages), so auth lives here
  async handleConnection(client: AuthedSocket) {
    let payload: JwtPayload;
    //readCookie stays inside the try: decodeURIComponent throws on a junk cookie like "%E0%A4%A"
    //and nest doesnt catch errors from handleConnection, so one bad cookie would crash the whole backend
    try {
      const token = readCookie(client.handshake.headers.cookie, 'access_token');
      if (!token) throw new Error('no token');
      payload = await this.jwtService.verifyAsync<JwtPayload>(token);
    } catch {
      client.disconnect(true); //not logged in -> kick, frontend only connects when logged in anyways
      return;
    }

    //verifyAsync is async the tab could have closed while we waited and if so handleDisconnect
    //already ran without a userId counting this socket now would leave the user online forever
    if (!client.connected) return;

    const userId = payload.sub;
    //deleted account with a cookie that hasnt expired yet: same as no token
    if (!(await this.usersService.exists(userId).catch(() => false))) {
      client.disconnect(true);
      return;
    }
    if (!client.connected) return; //closed while we checked, same reason as above
    client.data.userId = userId;

    //the token is only checked here at the handshake so without this an open tab would keep its
    //socket long after the jwt expired. kick it the moment it expires, same as http would 401
    if (payload.exp) {
      const msLeft = payload.exp * 1000 - Date.now();
      client.data.expiryTimer = setTimeout(
        () => client.disconnect(true),
        Math.max(msLeft, 0),
      );
    }

    await client.join(userRoom(userId));

    //tell the new socket who is online right now, after that it just listens for presence:update
    client.emit('presence:snapshot', {
      userIds: this.presence.onlineUserIds(),
    });

    if (this.presence.addSocket(userId)) {
      this.server.emit('presence:update', { userId, isOnline: true }); //first tab -> tell everyone
      this.usersService
        .setOnline(userId, true)
        .catch((err) => this.logger.error(err));
    }
  }

  //runs when a socket closes for any reason: tab closed, logout, network dropped, server kicked it
  //socket.io already removed it from all its rooms, we only clean up our own presence count
  handleDisconnect(client: AuthedSocket) {
    const { userId, expiryTimer } = client.data;
    clearTimeout(expiryTimer); //closed before expiry, dont leave the timer hanging around
    if (!userId) return; //was never authed

    if (this.presence.removeSocket(userId)) {
      this.server.emit('presence:update', { userId, isOnline: false }); //last tab -> tell everyone
      this.usersService
        .setOnline(userId, false)
        .catch((err) => this.logger.error(err));
    }
  }

  //helpers for other modules (likes, follows, notifications, chat) to push events without knowing socket.io details

  emitToUser(userId: string, event: string, data: unknown) {
    this.server.to(userRoom(userId)).emit(event, data);
  }

  emitToAll(event: string, data: unknown) {
    this.server.emit(event, data);
  }

  //kick every open tab of one user (account deleted). the frontend treats a server kick as
  //"session expired" and goes to the login page
  disconnectUser(userId: string) {
    this.server.in(userRoom(userId)).disconnectSockets(true);
  }
}
