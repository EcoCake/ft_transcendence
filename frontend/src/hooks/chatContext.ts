import { createContext } from 'react';
import type { ChatState } from './useChatState';

//own file for the same react-refresh reason as authContext.ts / socketContext.ts
export const ChatContext = createContext<ChatState | null>(null);
