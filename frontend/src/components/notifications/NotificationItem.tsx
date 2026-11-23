import React from 'react';
import { useTranslation } from 'react-i18next';
import { Avatar } from '../ui/Avatar';
import { formatRelativeTime } from '../../utils/time';
import type { AppNotification } from '../../types/notification';

interface NotificationItemProps {
  notification: AppNotification;
  onOpen: (notification: AppNotification) => void;
}

//one row, shared by the bell dropdown and the /notifications page so they always look the same
export const NotificationItem: React.FC<NotificationItemProps> = ({ notification: n, onOpen }) => {
  const { t, i18n } = useTranslation();

  const actionText = () => {
    switch (n.type) {
      case 'like':
        return t('notifications.liked', 'liked your post');
      case 'reblog':
        return t('notifications.reblogged', 'reblogged your post');
      case 'follow':
        return t('notifications.followed', 'started following you');
      case 'comment':
        return t('notifications.commented', 'commented on your post');
      case 'post_removed':
        return t('notifications.postRemoved', 'removed your post');
      case 'comment_removed':
        return t('notifications.commentRemoved', 'removed your comment');
      case 'profile_edited':
        return t('notifications.profileEdited', 'edited your profile');
      case 'role_changed':
        return t('notifications.roleChanged', 'changed your role');
    }
  };

  return (
    <button
      type="button"
      onClick={() => onOpen(n)}
      className={`w-full flex items-start gap-3 px-4 py-2.5 text-left transition-colors hover:bg-brand-muted/15 ${
        n.isRead ? '' : 'bg-brand-accent/5'
      }`}
    >
      <Avatar src={n.actor.avatar} alt={n.actor.username} size="sm" className="shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-xs text-brand-text break-words">
          <span className="font-bold">{n.actor.displayName || n.actor.username}</span> {actionText()}
        </p>
        {n.post && <p className="text-xs text-brand-muted truncate">{n.post.excerpt}</p>}
        <p className="text-[10px] text-brand-muted/80 mt-0.5">
          {formatRelativeTime(n.createdAt, i18n.language)}
        </p>
      </div>
      {!n.isRead && <span className="shrink-0 mt-1.5 w-2 h-2 rounded-full bg-brand-accent" />}
    </button>
  );
};

