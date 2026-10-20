//same shape as PublicNotification in backend/src/notifications/notifications.service.ts
export type NotificationType = 'like' | 'reblog' | 'follow';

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

//GET /notifications
export interface NotificationsResponse {
  items: AppNotification[];
  unreadCount: number;
}
