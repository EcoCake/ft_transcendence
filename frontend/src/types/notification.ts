//same shape as PublicNotification in backend/src/notifications/notifications.service.ts
export type NotificationType = 'like' | 'reblog' | 'follow' | 'comment' | 'post_removed' | 'comment_removed' | 'profile_edited' | 'role_changed';

export interface AppNotification {
  id: string;
  type: NotificationType;
  actor: {
    id: string;
    username: string;
    displayName?: string;
    avatar?: string;
  };
  post: { id: string; excerpt: string } | null; //null for follows
  isRead: boolean;
  createdAt: string;
}

//GET /notifications?before=&limit=, one page newest first
export interface NotificationsResponse {
  items: AppNotification[];
  unreadCount: number;
  hasMore: boolean; //theres an older page, load it with before = createdAt of the last item
}
