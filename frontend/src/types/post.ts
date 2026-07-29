export interface PostAuthor {
  id: string;
  name: string;
  username: string;
  avatarUrl?: string;
  isOnline?: boolean;
}

export interface Comment {
  id: string;
  author: PostAuthor;
  content: string;
  createdAt: string;
}

export interface Post {
  id: string;
  author: PostAuthor;
  content: string;
  tags: string[];
  createdAt: string;
  likesCount: number;
  isLiked?: boolean;
  comments: Comment[];
}