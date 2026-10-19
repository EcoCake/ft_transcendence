import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import type { Post, PostAuthor, PostType, PostCreateExtra, ApiPost } from '../types/post';
import type { CurrentUser } from '../types/user';
import { parseHashtags } from '../utils/hashtags';
import { api, ApiError } from '../lib/api';
import i18n from '../i18n';
import { useAuth } from './useAuth';
import { usePresence } from './usePresence';
import { useSocket } from './useSocket';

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

//backend has no comments on posts yet, those start empty
//and stay client-side until the endpoint exists
const toPost = (raw: ApiPost, rebloggedIds: Set<string>, likedIds: Set<string>): Post => ({
  id: raw.id,
  author: raw.author,
  content: raw.content,
  tags: raw.tags,
  type: raw.type,
  imageUrl: raw.imageUrl ?? undefined,
  linkUrl: raw.linkUrl ?? undefined,
  quoteAttribution: raw.quoteAttribution ?? undefined,
  createdAt: raw.createdAt,
  likesCount: raw.likesCount,
  isLiked: likedIds.has(raw.id),
  reblogsCount: raw.reblogsCount,
  isReblogged: rebloggedIds.has(raw.id),
  comments: [],
});

//409 "already liked/reblogged" on a like, or 404 "not found" on an unlike = the server is already in the
//state we were trying to get to. not a real error, just this tab being behind
const isAlreadyInState = (err: unknown, wanted: boolean) =>
  err instanceof ApiError && err.status === (wanted ? 409 : 404);

//new post goes on top unless its already there: our own post arrives twice, once from the
//POST response and once from the socket, and either one can come first
const prependPost = (prev: Post[], raw: ApiPost): Post[] =>
  prev.some((p) => p.id === raw.id) ? prev : [toPost(raw, new Set(), new Set()), ...prev];

//fresh posts from the server, but keep each posts comments from what we already had:
//comments only live in the browser for now (no backend yet), a plain replace would wipe them
const keepLocalComments = (prev: Post[], loaded: Post[]): Post[] => {
  const commentsById = new Map(prev.map((p) => [p.id, p.comments]));
  return loaded.map((p) => ({ ...p, comments: commentsById.get(p.id) ?? p.comments }));
};

const errorMessage = (err: unknown) =>
  err instanceof Error ? err.message : i18n.t('common.genericError', 'Something went wrong');

export const useFeed = () => {
  const { user } = useAuth();
  //MainLayout only renders behind RequireAuth so user is always set here
  const currentUser = useMemo(() => toPostAuthor(user as CurrentUser), [user]);
  const userId = user?.id;
  const { isUserOnline } = usePresence();
  const { socket } = useSocket();

  const [posts, setPosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<SearchFilterType>('tags');

  //like/reblog requests still waiting on the api, keyed "like:<postId>" / "reblog:<postId>".
  //a fast double click would otherwise read the same old isLiked twice (state hasnt rerendered yet),
  //send two likes, get a 409 on the second and roll the heart back to wrong. ref not state so the
  //second click sees it instantly
  const pendingToggles = useRef(new Set<string>());

  //own reblogs and likes fetched alongside so those buttons show the right state on load
  const fetchFeed = useCallback(async (): Promise<Post[]> => {
    const [rawPosts, myReblogs, myLikes] = await Promise.all([
      api.get<ApiPost[]>('/posts'),
      api.get<{ id: string }[]>(`/reblogs/user/${userId}`),
      api.get<string[]>('/posts/liked'),
    ]);
    const rebloggedIds = new Set(myReblogs.map((p) => p.id));
    const likedIds = new Set(myLikes);
    return rawPosts.map((p) => toPost(p, rebloggedIds, likedIds));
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
  //in the effect body) and cancelled so strictmodes double mount cant race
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

  //live likes, 2 events from the backend:
  //post:likes -> new total for a post whenever ANYONE likes/unlikes it, only the number changes
  //post:likedByMe -> only arrives in OUR tabs: we liked/unliked in another tab, so fill/empty the heart here too
  //(someone else liking never touches isLiked, your heart only changes from your own clicks)
  //setPosts((prev) => ...) because these listeners are registered once and would otherwise see old posts
  useEffect(() => {
    if (!socket) return;
    const handleLikes = ({ postId, likesCount }: { postId: string; likesCount: number }) => {
      setPosts((prev) =>
        prev.map((post) => (post.id === postId ? { ...post, likesCount } : post))
      );
    };
    const handleLikedByMe = ({ postId, isLiked }: { postId: string; isLiked: boolean }) => {
      setPosts((prev) =>
        prev.map((post) => (post.id === postId ? { ...post, isLiked } : post))
      );
    };
    socket.on('post:likes', handleLikes);
    socket.on('post:likedByMe', handleLikedByMe);
    return () => {
      //only our listeners, other hooks on the same socket keep theirs
      socket.off('post:likes', handleLikes);
      socket.off('post:likedByMe', handleLikedByMe);
    };
  }, [socket]);

  //live reblogs, exact same idea as above:
  //post:reblogs -> new total whenever ANYONE reblogs/unreblogs, only the number changes
  //post:rebloggedByMe -> only in OUR tabs, turns the reblog button green/grey here too
  useEffect(() => {
    if (!socket) return;
    const handleReblogs = ({ postId, reblogsCount }: { postId: string; reblogsCount: number }) => {
      setPosts((prev) =>
        prev.map((post) => (post.id === postId ? { ...post, reblogsCount } : post))
      );
    };
    const handleRebloggedByMe = ({ postId, isReblogged }: { postId: string; isReblogged: boolean }) => {
      setPosts((prev) =>
        prev.map((post) => (post.id === postId ? { ...post, isReblogged } : post))
      );
    };
    socket.on('post:reblogs', handleReblogs);
    socket.on('post:rebloggedByMe', handleRebloggedByMe);
    return () => {
      socket.off('post:reblogs', handleReblogs);
      socket.off('post:rebloggedByMe', handleRebloggedByMe);
    };
  }, [socket]);

  //live new + deleted posts: anyone posts -> it shows up on top of every open feed, someone deletes
  //-> it disappears from every open feed, no refresh either way.
  //a brand new post cant be liked/reblogged by us yet, so both start empty in toPost.
  //removing is safe to do twice, so our own delete (deletePost already filters it out after the
  //http answer) doesnt care if the socket event comes in too
  useEffect(() => {
    if (!socket) return;
    const handleCreated = (raw: ApiPost) => setPosts((prev) => prependPost(prev, raw));
    const handleDeleted = ({ postId }: { postId: string }) =>
      setPosts((prev) => prev.filter((p) => p.id !== postId));
    socket.on('post:created', handleCreated);
    socket.on('post:deleted', handleDeleted);
    return () => {
      socket.off('post:created', handleCreated);
      socket.off('post:deleted', handleDeleted);
    };
  }, [socket]);

  //catch up after a reconnect: while the socket was down (wifi drop, backend restart) we missed
  //every event and socket.io doesnt replay old ones so we ask the db again once we are back it has
  //everything we need: new/deleted posts, current counts, our current likes 
  //'reconnect' lives on socket.io and only fires on a reconnect not the first one,
  //so this never adds an extra fetch on page load
  useEffect(() => {
    if (!socket) return;
    const handleReconnect = () => {
      fetchFeed()
        .then((loaded) => setPosts((prev) => keepLocalComments(prev, loaded)))
        .catch((err) => setError(errorMessage(err)));
    };
    socket.io.on('reconnect', handleReconnect);
    return () => {
      socket.io.off('reconnect', handleReconnect);
    };
  }, [socket, fetchFeed]);

  //stable ref so toasts auto dismiss timer doesnt restart on every rerender
  const clearError = useCallback(() => setError(null), []);

  //own posts were loaded with whatever name/avatar we had at fetch time, swap in
  //the live currentUser so a display name change in settings shows up right away
  //every author also gets their live online dot from the socket presence list
  const postsWithLiveAuthor = useMemo(
    () =>
      posts.map((post) =>
        post.author.id === currentUser.id
          ? { ...post, author: currentUser }
          : { ...post, author: { ...post.author, isOnline: isUserOnline(post.author.id) } }
      ),
    [posts, currentUser, isUserOnline]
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
      setPosts((prev) => prependPost(prev, created));
    } catch (err) {
      setError(errorMessage(err));
      throw err;
    }
  };

  //only drop it from the list once the backend actually deleted it (403 if its not ours)
  const deletePost = async (postId: string) => {
    try {
      await api.delete(`/posts/${postId}`);
      setPosts((prev) => prev.filter((p) => p.id !== postId));
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  //nudge only the count back, used when the server says the like state was already what we wanted
  const applyLikeCountOnly = (postId: string, up: boolean) => {
    setPosts((prev) =>
      prev.map((post) =>
        post.id === postId
          ? { ...post, likesCount: Math.max(0, post.likesCount + (up ? 1 : -1)) }
          : post
      )
    );
  };

  const applyLike = (postId: string, isLiked: boolean) => {
    setPosts((prev) =>
      prev.map((post) =>
        post.id === postId
          ? {
              ...post,
              isLiked,
              likesCount: Math.max(0, post.likesCount + (isLiked ? 1 : -1)),
            }
          : post
      )
    );
  };

  //optimistic like same as reblogPost below, rolled back if the api says no
  const toggleLike = async (postId: string) => {
    const key = `like:${postId}`;
    const post = posts.find((p) => p.id === postId);
    if (!post || pendingToggles.current.has(key)) return;
    const next = !post.isLiked;

    pendingToggles.current.add(key);
    applyLike(postId, next);
    try {
      if (next) await api.post(`/posts/${postId}/like`);
      else await api.delete(`/posts/${postId}/like`);
    } catch (err) {
      if (isAlreadyInState(err, next)) {
        //this tab was out of date (liked in another tab while our socket was down) the server
        //says its ALREADY in the state we wanted, so keep the heart as is, only undo our +1/-1
        //on the count since that like/unlike never actually happened
        applyLikeCountOnly(postId, !next);
      } else {
        applyLike(postId, !next);
        setError(errorMessage(err));
      }
    } finally {
      pendingToggles.current.delete(key);
    }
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

  const applyReblogCountOnly = (postId: string, up: boolean) => {
    setPosts((prev) =>
      prev.map((post) =>
        post.id === postId
          ? { ...post, reblogsCount: Math.max(0, (post.reblogsCount || 0) + (up ? 1 : -1)) }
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
    const key = `reblog:${postId}`;
    const post = posts.find((p) => p.id === postId);
    if (!post || pendingToggles.current.has(key)) return;
    const next = !post.isReblogged;

    pendingToggles.current.add(key);
    applyReblog(postId, next);
    try {
      if (next) await api.post(`/reblogs/${postId}`);
      else await api.delete(`/reblogs/${postId}`);
    } catch (err) {
      if (isAlreadyInState(err, next)) {
        applyReblogCountOnly(postId, !next); //same as likes: already reblogged/unreblogged elsewhere
      } else {
        applyReblog(postId, !next);
        setError(errorMessage(err));
      }
    } finally {
      pendingToggles.current.delete(key);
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
