import { useState } from 'react';
import type { Post, PostAuthor } from '../types/post';


//extract all logic and state mutations data handle outside of ui

const MOCK_CURRENT_USER: PostAuthor = {
  id: 'usr_1',
  name: 'Alicia',
  username: 'alicia',
  isOnline: true,
};

const INITIAL_POSTS: Post[] = [
  {
    id: '1',
    author: { id: 'usr_2', name: 'Sophia', username: 'naerizz', isOnline: false },
    content: 'Girlypops chillin vibin testin',
    tags: ['#tumblr', '#girlypop'],
    createdAt: '2 hours ago',
    likesCount: 12,
    isLiked: false,
    comments: [
      {
        id: 'c1',
        author: { id: 'usr_3', name: 'Grisha', username: 'grishka', isOnline: true },
        content: 'Slay girlies',
        createdAt: '1 hour ago',
      },
    ],
  },
];

export const useFeed = () => {
  const [posts, setPosts] = useState<Post[]>(INITIAL_POSTS);

  const createPost = (content: string, tags: string[], imageUrl?: string) => {
    const newPost: Post = {
      id: Date.now().toString(),
      author: MOCK_CURRENT_USER,
      content,
      tags,
      imageUrl, // optional image URL
      createdAt: 'Just now',
      likesCount: 0,
      isLiked: false,
      comments: [],
    };
    setPosts((prev) => [newPost, ...prev]);
  };

  const deletePost = (postId: string) => {
    setPosts((prev) => prev.filter((p) => p.id !== postId));
  };

  const toggleLike = (postId: string) => {
    setPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        const isLiked = !post.isLiked;
        return {
          ...post,
          isLiked,
          likesCount: isLiked ? post.likesCount + 1 : post.likesCount - 1,
        };
      })
    );
  };

  const addComment = (postId: string, content: string) => {
    const newComment = {
      id: Date.now().toString(),
      author: MOCK_CURRENT_USER,
      content,
      createdAt: 'Just now',
    };

    setPosts((prev) =>
      prev.map((post) =>
        post.id === postId
          ? { ...post, comments: [...post.comments, newComment] }
          : post
      )
    );
  };

  const deleteComment = (postId: string, commentId: string) => {
    setPosts((prev) =>
      prev.map((post) =>
        post.id === postId
          ? { ...post, comments: post.comments.filter((c) => c.id !== commentId) }
          : post
      )
    );
  };

  return {
    currentUser: MOCK_CURRENT_USER,
    posts,
    createPost,
    deletePost,
    toggleLike,
    addComment,
    deleteComment,
  };
};