import React, { useState, useRef, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { useChat } from '../../hooks/useChat';
import { usePresence } from '../../hooks/usePresence';
import { useDismiss } from '../../hooks/useDismiss';
import { Avatar } from '../ui/Avatar';
import { MailIcon } from '../ui/Icons';
import { formatRelativeTime } from '../../utils/time';
import type { ConversationSummary } from '../../types/chat';

type Tab = 'inbox' | 'requests';

const badgeText = (count: number) => (count > 9 ? '9+' : String(count));

//letter icon next to the bell: dropdown with dms / requests tabs, clicking one opens its chat window at the bottom
export const MessagesButton: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { myId, inbox, requests, unreadInboxCount, unreadRequestsCount, openChat } = useChat();
  const { isUserOnline } = usePresence();
  const [isOpen, setIsOpen] = useState(false);
  const [tab, setTab] = useState<Tab>('inbox');
  const wrapperRef = useRef<HTMLDivElement>(null);

  const close = useCallback(() => setIsOpen(false), []);
  useDismiss(wrapperRef, isOpen, close);

  const totalUnread = unreadInboxCount + unreadRequestsCount;
  const list = tab === 'inbox' ? inbox : requests;

  const handleOpen = (conversation: ConversationSummary) => {
    openChat(conversation.id);
    setIsOpen(false);
  };

  const preview = (c: ConversationSummary) => {
    if (!c.lastMessage) return '';
    const mine = c.lastMessage.sender.id === myId;
    return mine ? t('chat.youPrefix', 'You: {{text}}', { text: c.lastMessage.content }) : c.lastMessage.content;
  };

  const tabButton = (value: Tab, label: string, unread: number) => (
    <button
      type="button"
      onClick={() => setTab(value)}
      aria-pressed={tab === value}
      className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
        tab === value ? 'bg-brand-accent/20 text-brand-accent' : 'text-brand-muted hover:text-brand-text'
      }`}
    >
      {label}
      {unread > 0 && (
        <span className="min-w-4 h-4 px-1 inline-flex items-center justify-center rounded-full bg-brand-accent text-white text-[10px] leading-none">
          {badgeText(unread)}
        </span>
      )}
    </button>
  );

  return (
    //same positioning trick as NotificationBell: on phones the popover spans the header instead
    <div className="sm:relative z-20" ref={wrapperRef}>
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-label={t('chat.title', 'Messages')}
        aria-expanded={isOpen}
        className={`relative p-1.5 rounded-xl transition-colors ${
          isOpen ? 'bg-brand-accent/15 text-brand-accent' : 'text-brand-muted hover:text-brand-text'
        }`}
      >
        <MailIcon className="w-5 h-5" />
        {totalUnread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 inline-flex items-center justify-center rounded-full bg-brand-accent text-white text-[10px] font-bold leading-none">
            {badgeText(totalUnread)}
          </span>
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="absolute left-4 right-4 top-full mt-2 sm:left-auto sm:right-0 sm:w-80 z-50 flex flex-col max-h-[70vh] bg-brand-surface border border-brand-muted/30 rounded-xl shadow-xl overflow-hidden"
          >
            <div className="shrink-0 px-3 pt-2.5 pb-2 border-b border-brand-muted/15 space-y-2">
              <span className="block px-1 text-sm font-bold text-brand-text">{t('chat.title', 'Messages')}</span>
              <div className="flex gap-1">
                {tabButton('inbox', t('chat.tabInbox', 'DMs'), unreadInboxCount)}
                {tabButton('requests', t('chat.tabRequests', 'Requests'), unreadRequestsCount)}
              </div>
            </div>

            {list.length === 0 ? (
              <p className="px-4 py-6 text-center text-xs text-brand-muted">
                {tab === 'inbox'
                  ? t('chat.emptyInbox', 'No messages yet. Open a profile to start a conversation.')
                  : t('chat.emptyRequests', 'No message requests')}
              </p>
            ) : (
              <ul className="flex-1 min-h-0 overflow-y-auto py-1">
                {list.map((c) => {
                  const unread = c.unreadCount > 0;
                  return (
                    <li key={c.id}>
                      <button
                        type="button"
                        onClick={() => handleOpen(c)}
                        className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-brand-muted/15 ${
                          unread ? 'bg-brand-accent/5' : ''
                        }`}
                      >
                        <Avatar
                          src={c.otherUser.avatar}
                          alt={c.otherUser.username}
                          size="sm"
                          isOnline={isUserOnline(c.otherUser.id)}
                          className="shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline gap-2">
                            <span className="min-w-0 flex-1 truncate text-xs font-bold text-brand-text">
                              {c.otherUser.name}
                            </span>
                            <span className="shrink-0 text-[10px] text-brand-muted/80">
                              {formatRelativeTime(c.updatedAt, i18n.language)}
                            </span>
                          </div>
                          <p className={`text-xs truncate ${unread ? 'font-bold text-brand-text' : 'text-brand-muted'}`}>
                            {preview(c)}
                          </p>
                        </div>
                        {unread && <span className="shrink-0 w-2 h-2 rounded-full bg-brand-accent" />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
