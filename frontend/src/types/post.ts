import type { UserRole } from './user';

export type PostType = 'text' | 'photo' | 'link' | 'quote';

export interface PostAuthor {
  id: string;
  name: string;
  username: string;
  avatar?: string;
  isOnline?: boolean;
  role?: UserRole; //mod -> shield, admin -> sword next to the name
}

export interface Comment {
  id: string;
  author: PostAuthor;
  content: string;
  createdAt: string; //ISO timestamp, formatted at render time
}

export interface Post {
  id: string;
  author: PostAuthor;
  content: string;
  tags: string[];
  likesCount: number;
  commentsCount: number;
  comments: Comment[] | null; //null until the comment section is opened and they get fetched
  createdAt: string; //ISO timestamp, formatted at render time so it follows the ui language
  imageUrl?: string;
  isLiked: boolean;
  reblogsCount?: number;
  isReblogged?: boolean;
  type?: PostType;
  linkUrl?: string;
  quoteAttribution?: string;
}

export interface PostCreateExtra {
  linkUrl?: string;
  quoteAttribution?: string;
}

//shared across useFeed, PostComposer and CreatePostModal so the create-post
//signature only has to change in one place. async + rejects on failure so the
//composer can keep the users draft instead of wiping it when the api errors
export type CreatePostHandler = (
  content: string,
  tags: string[],
  imageFile?: File, //the picked image itself, useFeed uploads it
  type?: PostType,
  extra?: PostCreateExtra
) => Promise<void>;

//raw shape of GET/POST /api/posts (backend PostResponse), mapped to Post in useFeed
export interface ApiPost {
  id: string;
  author: PostAuthor;
  content: string;
  tags: string[];
  type: PostType;
  imageUrl: string | null;
  linkUrl: string | null;
  quoteAttribution: string | null;
  likesCount: number;
  reblogsCount: number;
  commentsCount: number;
  createdAt: string;
  updatedAt: string;
}