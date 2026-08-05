export type PostType = 'text' | 'photo' | 'link' | 'quote';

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
//signature only has to change in one place
export type CreatePostHandler = (
  content: string,
  tags: string[],
  imageUrl?: string,
  type?: PostType,
  extra?: PostCreateExtra
) => void;