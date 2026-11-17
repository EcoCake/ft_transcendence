import type { PostAuthor } from './post';

//same shapes as backend/src/chat/chat.service.ts
export interface ChatMessage {
  id: string;
  conversationId: string;
  sender: PostAuthor;
  content: string;
  createdAt: string;
  readAt: string | null;
}

//a conversation as seen by the logged in user
export interface ConversationSummary {
  id: string;
  otherUser: PostAuthor;
  isRequest: boolean; //a stranger wrote to you, lives in the requests tab
  isPending: boolean; //you wrote to a stranger, waiting for them to accept
  lastMessage: ChatMessage | null;
  unreadCount: number;
  updatedAt: string;
  blockedByMe: boolean; //I blocked them, the window shows an unblock bar instead of the input
  blockedMe: boolean; //they blocked me, input locked
}

export interface MessagesPage {
  messages: ChatMessage[]; //oldest -> newest
  hasMore: boolean;
}

//one docked chat window at the bottom of the screen
export interface OpenChat {
  conversationId: string;
  isMinimized: boolean; //folded down to the small name bar
}

export const CHAT_MESSAGE_MAX_LENGTH = 500;
