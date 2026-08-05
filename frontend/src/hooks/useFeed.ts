import { useState, useMemo, useCallback, useRef } from 'react';
import type { Post, PostAuthor, PostType, PostCreateExtra } from '../types/post';
import { parseHashtags } from '../utils/hashtags';
import { generateFillerPosts } from '../utils/mockPosts';

const LOAD_MORE_DELAY_MS = 600;
const LOAD_MORE_BATCH_SIZE = 6;

export type SearchFilterType = 'tags' | 'users';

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
    tags: ['#tumblr', '#girlypop', '#lain', '#friends'],
    createdAt: '2 hours ago',
    likesCount: 12,
    isLiked: false,
    reblogsCount: 3,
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

const parseSingleWordTags = parseHashtags;

export const useFeed = () => {
  const [posts, setPosts] = useState<Post[]>(INITIAL_POSTS);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<SearchFilterType>('tags');
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const isLoadingMoreRef = useRef(false);

  const filteredPosts = useMemo(() => {
    const rawQuery = searchQuery.trim().toLowerCase();
    if (!rawQuery) return posts;

    return posts.filter((post) => {
      const postTags = (post.tags || []).map((t) => t.toLowerCase());
      const username = (post.author?.username || '').toLowerCase();
      const authorName = (post.author?.name || '').toLowerCase();

      if (filterType === 'tags') {
        const searchTags = parseSingleWordTags(rawQuery);
        if (searchTags.length === 0) return true;

        //post must match all requested single word tags
        return searchTags.every((searchTag) =>
          postTags.some((pt) => pt.includes(searchTag.toLowerCase()))
        );
      }

      if (filterType === 'users') {
        const cleanQuery = rawQuery.startsWith('@') ? rawQuery.slice(1) : rawQuery;
        return username.includes(cleanQuery) || authorName.includes(cleanQuery);
      }

      return true;
    });
  }, [posts, searchQuery, filterType]);

  const handleTagClick = (tag: string) => {
    const cleanTag = tag.startsWith('#') ? tag : `#${tag}`;
    const currentTags = parseSingleWordTags(searchQuery);

    const exists = currentTags.some(
      (t) => t.toLowerCase() === cleanTag.toLowerCase()
    );

    let nextTags: string[];
    if (exists) {
      nextTags = currentTags.filter(
        (t) => t.toLowerCase() !== cleanTag.toLowerCase()
      );
    } else {
      nextTags = [...currentTags, cleanTag];
    }

    setSearchQuery(nextTags.join(' '));
    setFilterType('tags');
  };

  const createPost = (
    content: string,
    tags: string[],
    imageUrl?: string,
    type: PostType = 'text',
    extra?: PostCreateExtra
  ) => {
    //crypto.randomUUID over Date.now(): two posts created in the same
    //millisecond (rapid submits, tests) would otherwise collide, and ids
    //back every delete/key lookup in this list
    const newPost: Post = {
      id: crypto.randomUUID(),
      author: MOCK_CURRENT_USER,
      content,
      tags,
      imageUrl,
      createdAt: 'Just now',
      likesCount: 0,
      isLiked: false,
      reblogsCount: 0,
      comments: [],
      type,
      linkUrl: extra?.linkUrl,
      quoteAttribution: extra?.quoteAttribution,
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
      id: crypto.randomUUID(),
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

  //mirrors toggleLikes on/off + count so reblog behaves identically
  const reblogPost = (postId: string) => {
    setPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        const isReblogged = !post.isReblogged;
        return {
          ...post,
          isReblogged,
          reblogsCount: (post.reblogsCount || 0) + (isReblogged ? 1 : -1),
        };
      })
    );
  };

  //the intersection observer can fire multiple times while the sentinel
  //is in view so we need a ref (reads instantly) alongside the isLoadingMore
  //state (state updates are async/batched and would let duplicate calls slip)
  const loadMorePosts = useCallback(() => {
    if (isLoadingMoreRef.current) return;
    isLoadingMoreRef.current = true;
    setIsLoadingMore(true);

    //fake a network delay so the spinner and infinite scroll feel real
    setTimeout(() => {
      setPosts((prev) => [...prev, ...generateFillerPosts(LOAD_MORE_BATCH_SIZE)]);
      isLoadingMoreRef.current = false;
      setIsLoadingMore(false);
    }, LOAD_MORE_DELAY_MS);
  }, []);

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
    posts: filteredPosts,
    searchQuery,
    setSearchQuery,
    filterType,
    setFilterType,
    handleTagClick,
    createPost,
    deletePost,
    toggleLike,
    reblogPost,
    addComment,
    deleteComment,
    loadMorePosts,
    isLoadingMore,
  };
};