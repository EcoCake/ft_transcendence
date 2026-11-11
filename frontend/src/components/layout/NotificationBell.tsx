import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { useNotifications } from '../../hooks/useNotifications';
import { BellIcon } from '../ui/Icons';
import { NotificationItem } from '../notifications/NotificationItem';
import { notificationTarget } from '../../utils/notifications';
import type { AppNotification } from '../../types/notification';

const BELL_PREVIEW = 5; //the dropdown shows the newest few, the rest is on /notifications

export const NotificationBell: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { notifications, unreadCount, hasMore, markRead, markAllRead } = useNotifications();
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

  //likes/reblogs/comments open the post itself, follows (no post) open the profile of whoever followed
  const handleOpen = (n: AppNotification) => {
    if (!n.isRead) void markRead(n.id);
    setIsOpen(false);
    navigate(notificationTarget(n));
  };

  const showAll = () => {
    setIsOpen(false);
    navigate('/notifications');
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
                {notifications.slice(0, BELL_PREVIEW).map((n) => (
                  <li key={n.id}>
                    <NotificationItem notification={n} onOpen={handleOpen} />
                  </li>
                ))}
              </ul>
            )}

            {(notifications.length > BELL_PREVIEW || hasMore) && (
              <button
                type="button"
                onClick={showAll}
                className="shrink-0 w-full px-4 py-2.5 border-t border-brand-muted/15 text-xs font-bold text-brand-accent hover:bg-brand-muted/10 transition-colors"
              >
                {t('notifications.showAll', 'Show all notifications')}
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
