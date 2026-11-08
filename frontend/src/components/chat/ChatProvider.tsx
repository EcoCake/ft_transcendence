import React from 'react';
import { ChatContext } from '../../hooks/chatContext';
import { useChatState } from '../../hooks/useChatState';

//shares one chat state between the navbar letter dropdown and the docked chat windows
//mounted in MainLayout so open windows survive page changes (layout route never unmounts)
export const ChatProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const chat = useChatState();
  return <ChatContext.Provider value={chat}>{children}</ChatContext.Provider>;
};
