import { useState, useMemo, useCallback, useEffect } from 'react';
import type { Post, PostAuthor, PostType, PostCreateExtra, ApiPost } from '../types/post';
import type { CurrentUser } from '../types/user';
import { parseHashtags } from '../utils/hashtags';
import { api } from '../lib/api';
import i18n from '../i18n';
import { useAuth } from './useAuth';

export type SearchFilterType = 'tags' | 'users';

const parseSingleWordTags = parseHashtags;

//same name/avatar fallback the backend uses for post authors (posts.service toPublicAuthor)
const toPostAuthor = (user: CurrentUser): PostAuthor => ({
  id: user.id,
  name: user.displayName || user.username,
  username: user.username,
  avatar: user.avatarUrl ?? undefined,
  isOnline: true, //were the one looking at the page, so we are online
});

//backend has no likes/comments/reblog counts on posts yet, those start empty
//and stay client-side until the endpoints exist
const toPost = (raw: ApiPost, rebloggedIds: Set<string>): Post => ({
  id: raw.id,
  author: raw.author,
  content: raw.content,
  tags: raw.tags,
  type: raw.type,
  imageUrl: raw.imageUrl ?? undefined,
  linkUrl: raw.linkUrl ?? undefined,
  quoteAttribution: raw.quoteAttribution ?? undefined,
  createdAt: raw.createdAt,
  likesCount: 0,
  isLiked: false,
  reblogsCount: rebloggedIds.has(raw.id) ? 1 : 0,
  isReblogged: rebloggedIds.has(raw.id),
  comments: [],
});

const errorMessage = (err: unknown) =>
  err instanceof Error ? err.message : i18n.t('common.genericError', 'Something went wrong');

export const useFeed = () => {
  const { user } = useAuth();
  //MainLayout only renders behind RequireAuth so user is always set here
  const currentUser = useMemo(() => toPostAuthor(user as CurrentUser), [user]);
  const userId = user?.id;

  const [posts, setPosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<SearchFilterType>('tags');

  //own reblogs fetched alongside so the reblog button shows the right state on load
  const fetchFeed = useCallback(async (): Promise<Post[]> => {
    const [rawPosts, myReblogs] = await Promise.all([
      api.get<ApiPost[]>('/posts'),
      api.get<{ id: string }[]>(`/reblogs/user/${userId}`),
    ]);
    const rebloggedIds = new Set(myReblogs.map((p) => p.id));
    return rawPosts.map((p) => toPost(p, rebloggedIds));
  }, [userId]);

  const reloadPosts = useCallback(async () => {
    setIsLoading(true);
    try {
      setPosts(await fetchFeed());
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [fetchFeed]);

  //initial load: state only set from the promise callbacks (not synchronously
  //in the effect body), and cancelled so strictmode's double mount cant race
  useEffect(() => {
    let cancelled = false;
    fetchFeed()
      .then((loaded) => !cancelled && setPosts(loaded))
      .catch((err) => !cancelled && setError(errorMessage(err)))
      .finally(() => !cancelled && setIsLoading(false));
    return () => {
      cancelled = true;
    };
  }, [fetchFeed]);

  //stable ref so Toast's auto-dismiss timer doesnt restart on every rerender
  const clearError = useCallback(() => setError(null), []);

  //own posts were loaded with whatever name/avatar we had at fetch time, swap in
  //the live currentUser so a display name change in settings shows up right away
  const postsWithLiveAuthor = useMemo(
    () =>
      posts.map((post) =>
        post.author.id === currentUser.id ? { ...post, author: currentUser } : post
      ),
    [posts, currentUser]
  );

  const filteredPosts = useMemo(() => {
    const rawQuery = searchQuery.trim().toLowerCase();
    if (!rawQuery) return postsWithLiveAuthor;

    return postsWithLiveAuthor.filter((post) => {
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
  }, [postsWithLiveAuthor, searchQuery, filterType]);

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

  const createPost = async (
    content: string,
    tags: string[],
    imageUrl?: string,
    type: PostType = 'text',
    extra?: PostCreateExtra
  ) => {
    try {
      //composer hands us a blob: preview url, which only exists in this tab.
      //backend has no upload endpoint yet so refuse rather than store a dead link
      if (imageUrl?.startsWith('blob:')) {
        throw new Error(i18n.t('composer.uploadUnsupported', 'Image uploads are not supported yet'));
      }

      const created = await api.post<ApiPost>('/posts', {
        content,
        tags,
        type,
        imageUrl,
        linkUrl: extra?.linkUrl,
        quoteAttribution: extra?.quoteAttribution,
      });
      setPosts((prev) => [toPost(created, new Set()), ...prev]);
    } catch (err) {
      setError(errorMessage(err));
      throw err;
    }
  };

  //TODO(backend): no DELETE /posts/:id yet, this only hides it until reload
  const deletePost = (postId: string) => {
    setPosts((prev) => prev.filter((p) => p.id !== postId));
  };

  //TODO(backend): no likes endpoint yet, client-side only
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

  //TODO(backend): no comments endpoint yet, client-side only
  const addComment = (postId: string, content: string) => {
    const newComment = {
      id: crypto.randomUUID(),
      author: currentUser,
      content,
      createdAt: new Date().toISOString(),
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

  const applyReblog = (postId: string, isReblogged: boolean) => {
    setPosts((prev) =>
      prev.map((post) =>
        post.id === postId
          ? {
              ...post,
              isReblogged,
              reblogsCount: Math.max(0, (post.reblogsCount || 0) + (isReblogged ? 1 : -1)),
            }
          : post
      )
    );
  };

  //optimistic toggle, rolled back if the api says no (eg 409 already reblogged)
  const reblogPost = async (postId: string) => {
    const post = posts.find((p) => p.id === postId);
    if (!post) return;
    const next = !post.isReblogged;

    applyReblog(postId, next);
    try {
      if (next) await api.post(`/reblogs/${postId}`);
      else await api.delete(`/reblogs/${postId}`);
    } catch (err) {
      applyReblog(postId, !next);
      setError(errorMessage(err));
    }
  };

  return {
    currentUser,
    posts: filteredPosts,
    isLoading,
    error,
    clearError,
    reloadPosts,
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
  };
};
