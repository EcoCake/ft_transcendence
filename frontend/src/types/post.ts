export interface PostAuthor {
  id: string;
  name: string;
  username: string;
  avatar?: string;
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
  likesCount: number;
  comments: Comment[];
  createdAt: string;
  imageUrl?: string;
  isLiked: boolean;
  reblogsCount?: number;
}