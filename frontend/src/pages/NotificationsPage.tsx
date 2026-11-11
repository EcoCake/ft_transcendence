import React from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useNotifications } from '../hooks/useNotifications';
import { NotificationItem } from '../components/notifications/NotificationItem';
import { notificationTarget } from '../utils/notifications';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import type { AppNotification } from '../types/notification';

//every notification, newest first, 20 at a time ("load more" fetches the next older page).
//reached from "show all" in the bell. live like the bell: new ones appear on top, read state syncs
export const NotificationsPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { notifications, unreadCount, hasMore, isLoadingMore, markRead, markAllRead, loadMore } =
    useNotifications();

  const handleOpen = (n: AppNotification) => {
    if (!n.isRead) void markRead(n.id);
    navigate(notificationTarget(n));
  };

  return (
    <div className="max-w-2xl mx-auto w-full space-y-4 py-2">
      <Card className="overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 border-b border-brand-muted/15">
          <h1 className="text-sm font-black text-brand-text uppercase tracking-wider truncate min-w-0">
            {t('notifications.title', 'Notifications')}
          </h1>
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
          <p className="px-4 py-8 text-center text-xs sm:text-sm text-brand-muted">
            {t('notifications.empty', 'No notifications yet')}
          </p>
        ) : (
          <ul className="py-1 divide-y divide-brand-muted/10">
            {notifications.map((n) => (
              <li key={n.id}>
                <NotificationItem notification={n} onOpen={handleOpen} />
              </li>
            ))}
          </ul>
        )}
      </Card>

      {hasMore && (
        <div className="flex justify-center">
          <Button
            variant="outline"
            size="sm"
            className="shrink-0 whitespace-nowrap"
            disabled={isLoadingMore}
            onClick={() => void loadMore()}
          >
            {isLoadingMore
              ? t('notifications.loadingMore', 'Loading...')
              : t('notifications.loadMore', 'Load older notifications')}
          </Button>
        </div>
      )}
    </div>
  );
};
