import React from 'react';
import { useTranslation } from 'react-i18next';
import { useChat } from '../../hooks/useChat';
import { usePresence } from '../../hooks/usePresence';
import { Avatar } from '../ui/Avatar';
import { CloseIcon } from '../ui/Icons';
import type { ConversationSummary } from '../../types/chat';

interface ChatBarProps {
  conversation: ConversationSummary;
}

//a folded chat: just the name bar, click it to unfold, cross to close it
export const ChatBar: React.FC<ChatBarProps> = ({ conversation }) => {
  const { t } = useTranslation();
  const { toggleMinimized, closeChat } = useChat();
  const { isUserOnline } = usePresence();
  const { otherUser, unreadCount } = conversation;

  return (
    <div className="w-full sm:w-56 h-11 flex items-center gap-2 pl-2 pr-1 bg-brand-surface border border-b-0 border-brand-muted/30 rounded-t-xl shadow-xl">
      <button
        type="button"
        onClick={() => toggleMinimized(conversation.id)}
        aria-label={t('chat.expand', 'Open chat with {{name}}', { name: otherUser.name })}
        className="min-w-0 flex-1 flex items-center gap-2 h-full text-left"
      >
        <Avatar
          src={otherUser.avatar}
          alt={otherUser.username}
          size="sm"
          isOnline={isUserOnline(otherUser.id)}
          className="shrink-0 scale-90"
        />
        <span className={`min-w-0 flex-1 truncate text-xs ${unreadCount > 0 ? 'font-black' : 'font-bold'} text-brand-text`}>
          {otherUser.name}
        </span>
        {unreadCount > 0 && (
          <span className="shrink-0 min-w-4 h-4 px-1 inline-flex items-center justify-center rounded-full bg-brand-accent text-white text-[10px] font-bold leading-none">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>
      <button
        type="button"
        onClick={() => closeChat(conversation.id)}
        aria-label={t('chat.close', 'Close chat')}
        className="shrink-0 p-1.5 rounded-lg text-brand-muted hover:text-brand-text hover:bg-brand-muted/15 transition-colors"
      >
        <CloseIcon className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
