import type { Socket } from 'socket.io-client';
import type { ApiPost, Comment } from './post';
import type { AppNotification } from './notification';
import type { ChatMessage, ConversationSummary } from './chat';
import type { FollowUser } from './follow';
import type { UserRole } from './user';

//every event the backend pushes to us (backend/src/realtime/realtime.gateway.ts)
//typing them means socket.on('presence:update', (data) => ...) knows what data looks like
export interface ServerToClientEvents {
  'presence:snapshot': (data: { userIds: string[] }) => void; //sent once right after connecting
  'presence:update': (data: { userId: string; isOnline: boolean }) => void; //someone came online / went offline
  'post:likes': (data: { postId: string; likesCount: number }) => void; //someone liked/unliked, new total for that post
  'post:likedByMe': (data: { postId: string; isLiked: boolean }) => void; //YOU liked/unliked in another tab, only sent to your own tabs
  'post:reblogs': (data: { postId: string; reblogsCount: number }) => void; //someone reblogged/unreblogged, new total for that post
  'post:rebloggedByMe': (data: { postId: string; isReblogged: boolean }) => void; //YOU reblogged/unreblogged in another tab, only sent to your own tabs
  'post:created': (post: ApiPost) => void; //someone posted, same shape as GET /posts
  'post:deleted': (data: { postId: string }) => void; //a post got deleted remove it everywhere
  'comment:created': (data: { postId: string; comment: Comment; commentsCount: number }) => void; //someone commented, the comment + new total
  'comment:deleted': (data: { postId: string; commentId: string; commentsCount: number }) => void; //a comment got deleted, new total
  'follow:changed': (data: { follower: FollowUser; followed: FollowUser; isFollowing: boolean }) => void; //someone followed/unfollowed someone, both users so any open profile can update its lists
  'user:role': (data: { userId: string; role: UserRole }) => void; //a mod/admin changed someones role, badges + staff buttons update
  'user:profile': (data: { userId: string; name: string; bio: string | null }) => void; //an admin edited their display name/bio
  'user:deleted': (data: { userId: string }) => void; //an admin deleted the account, their posts/comments are gone too
  'block:changed': (data: { blockerId: string; blockedId: string; isBlocked: boolean }) => void; //sent to both people
  //the 3 notification events below only go to YOUR tabs (room user:<id>)
  'notification:new': (notification: AppNotification) => void; //someone liked/reblogged your post or followed you
  'notification:deleted': (data: { ids: string[]; unreadRemoved: number }) => void; //they took it back (unlike/unreblog/unfollow)
  'notification:read': (data: { ids: string[] | 'all' }) => void; //you read it, possibly in another tab
  //chat events, also only to YOUR tabs. conversation is always YOUR view of it (unread count, request or not)
  'message:new': (data: { message: ChatMessage; conversation: ConversationSummary }) => void; //sent or received, any of your tabs
  'conversation:read': (data: { conversationId: string; readerId: string; readAt: string }) => void; //you (other tab) or they read it
  'conversation:updated': (conversation: ConversationSummary) => void; //request accepted
  'conversation:deleted': (data: { conversationId: string }) => void; //you declined a request (maybe in another tab), the sender never gets this
}

//events we send to the backend, none yet (typing indicator will add some)
export type ClientToServerEvents = Record<string, never>;

export type AppSocket = Socket<ServerToClientEvents, ClientToServerEvents>;
