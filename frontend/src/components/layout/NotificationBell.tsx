import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { useNotifications } from '../../hooks/useNotifications';
import { Avatar } from '../ui/Avatar';
import { BellIcon } from '../ui/Icons';
import { formatRelativeTime } from '../../utils/time';
import type { AppNotification } from '../../types/notification';

export const NotificationBell: React.FC = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { notifications, unreadCount, markRead, markAllRead } = useNotifications();
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  //close on click outside or Escape, same as Dropdown
  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [isOpen]);

  const actionText = (n: AppNotification) => {
    switch (n.type) {
      case 'like':
        return t('notifications.liked', 'liked your post');
      case 'reblog':
        return t('notifications.reblogged', 'reblogged your post');
      case 'follow':
        return t('notifications.followed', 'started following you');
    }
  };

  //no single post page yet, so every notification opens the profile of whoever did it
  const handleOpen = (n: AppNotification) => {
    if (!n.isRead) void markRead(n.id);
    setIsOpen(false);
    navigate(`/profile/${n.actor.username}`);
  };

  const badge = unreadCount > 9 ? '9+' : String(unreadCount);

  return (
    //relative only from sm up: on phones the nav links wrap to their own row and the bell ends up
    //mid-screen, a popover anchored to it would stick out on the left. without relative here the
    //popover anchors to the sticky header instead and spans its full width
    <div className="sm:relative z-20" ref={wrapperRef}>
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-label={t('notifications.title', 'Notifications')}
        aria-expanded={isOpen}
        className={`relative p-1.5 rounded-xl transition-colors ${
          isOpen ? 'bg-brand-accent/15 text-brand-accent' : 'text-brand-muted hover:text-brand-text'
        }`}
      >
        <BellIcon className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 inline-flex items-center justify-center rounded-full bg-brand-accent text-white text-[10px] font-bold leading-none">
            {badge}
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
            <div className="shrink-0 flex items-center justify-between gap-2 px-4 py-2.5 border-b border-brand-muted/15">
              <span className="text-sm font-bold text-brand-text">
                {t('notifications.title', 'Notifications')}
              </span>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => void markAllRead()}
                  className="shrink-0 whitespace-nowrap text-[11px] font-bold text-brand-accent hover:opacity-80"
                >
                  {t('notifications.markAllRead', 'Mark all as read')}
                </button>
              )}
            </div>

            {notifications.length === 0 ? (
              <p className="px-4 py-6 text-center text-xs text-brand-muted">
                {t('notifications.empty', 'No notifications yet')}
              </p>
            ) : (
              //flex-1 min-h-0: the list takes whatever height is left under the header row and scrolls,
              //instead of a fixed max-h-96 that ran off short phone screens
              <ul className="flex-1 min-h-0 overflow-y-auto py-1">
                {notifications.map((n) => (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => handleOpen(n)}
                      className={`w-full flex items-start gap-3 px-4 py-2.5 text-left transition-colors hover:bg-brand-muted/15 ${
                        n.isRead ? '' : 'bg-brand-accent/5'
                      }`}
                    >
                      <Avatar src={n.actor.avatar} alt={n.actor.username} size="sm" className="shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-brand-text break-words">
                          <span className="font-bold">{n.actor.displayName || n.actor.username}</span>{' '}
                          {actionText(n)}
                        </p>
                        {n.post && (
                          <p className="text-xs text-brand-muted truncate">{n.post.excerpt}</p>
                        )}
                        <p className="text-[10px] text-brand-muted/80 mt-0.5">
                          {formatRelativeTime(n.createdAt, i18n.language)}
                        </p>
                      </div>
                      {!n.isRead && (
                        <span className="shrink-0 mt-1.5 w-2 h-2 rounded-full bg-brand-accent" />
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
