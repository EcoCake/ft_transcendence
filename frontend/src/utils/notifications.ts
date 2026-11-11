import type { AppNotification } from '../types/notification';

//where a notification leads: likes/reblogs/comments to the post, follows (no post) to whoever followed
export const notificationTarget = (n: AppNotification) =>
  n.post ? `/post/${n.post.id}` : `/profile/${n.actor.username}`;
