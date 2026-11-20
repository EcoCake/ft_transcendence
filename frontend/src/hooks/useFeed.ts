import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import type { Post, PostAuthor, PostType, PostCreateExtra, ApiPost, Comment } from '../types/post';
import type { CurrentUser, UserRole } from '../types/user';
import { parseHashtags } from '../utils/hashtags';
import { api, ApiError } from '../lib/api';
import i18n from '../i18n';
import { useAuth } from './useAuth';
import { usePresence } from './usePresence';
import { useSocket } from './useSocket';
import { errorMessage } from '../utils/errorMessage';

export type SearchFilterType = 'tags' | 'users';

//green "post created" style toasts. id so the same message twice in a row still restarts the toast
export interface FeedNotice {
  id: number;
  message: string;
}

const parseSingleWordTags = parseHashtags;

//same name/avatar fallback the backend uses for post authors (posts.service toPublicAuthor)
const toPostAuthor = (user: CurrentUser): PostAuthor => ({
  id: user.id,
  name: user.displayName || user.username,
  username: user.username,
  avatar: user.avatarUrl ?? undefined,
  isOnline: true, //were the one looking at the page, so we are online
  role: user.role,
});

//comments start null: only the count comes with the feed, the comments themselves
//are fetched when someone opens that posts comment section (loadComments)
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
  commentsCount: raw.commentsCount,
  comments: null,
});

//409 "already liked/reblogged" on a like, or 404 "not found" on an unlike = the server is already in the
//state we were trying to get to. not a real error, just this tab being behind
const isAlreadyInState = (err: unknown, wanted: boolean) =>
  err instanceof ApiError && err.status === (wanted ? 409 : 404);

//new post goes on top unless its already there: our own post arrives twice, once from the
//POST response and once from the socket, and either one can come first
const prependPost = (prev: Post[], raw: ApiPost): Post[] =>
  prev.some((p) => p.id === raw.id) ? prev : [toPost(raw, new Set(), new Set()), ...prev];

//our own comment arrives twice like our own posts (POST response + socket), either can come first.
//only the first one adds it and bumps the count. comments not loaded yet -> just the count
const appendComment = (post: Post, comment: Comment): Post => {
  if (post.comments?.some((c) => c.id === comment.id)) return post;
  return {
    ...post,
    comments: post.comments && [...post.comments, comment],
    commentsCount: post.commentsCount + 1,
  };
};

//"#Cats" and "cats" are the same tag: some older posts were saved without the #
const bareTag = (tag: string) => tag.replace(/^#+/, '').toLowerCase();

//newest first, used to put fetched posts in the right spot and to order search results
const byNewest = (a: Post, b: Post) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0);

export type SearchSort = 'newest' | 'oldest' | 'popular';
const byOldest = (a: Post, b: Post) => byNewest(b, a);
//most likes first, same likes -> newest first
const byPopular = (a: Post, b: Post) => b.likesCount - a.likesCount || byNewest(a, b); //if b > a, res pos so b first

//add posts we dont have yet (search results, the post page) and keep the list newest first
const mergePosts = (prev: Post[], incoming: Post[]): Post[] => {
  const known = new Set(prev.map((p) => p.id));
  const fresh = incoming.filter((p) => !known.has(p.id));
  return fresh.length === 0 ? prev : [...prev, ...fresh].sort(byNewest);
};

const SEARCH_DEBOUNCE_MS = 250;

export const useFeed = () => {
  const { user, refreshUser, expireSession } = useAuth();
  //MainLayout only renders behind RequireAuth so user is always set here
  const currentUser = useMemo(() => toPostAuthor(user as CurrentUser), [user]);
  const userId = user?.id;
  const { isUserOnline } = usePresence();
  const { socket } = useSocket();

  const [posts, setPosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasMore, setHasMore] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const feedCursor = useRef<string | null>(null);   //createdAt of the oldest post the FEED gave us

  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<FeedNotice | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<SearchFilterType>('tags');
  //search pagination offset instead of feedcursor date
  const [searchSort, setSearchSort] = useState<SearchSort>('newest');
  const [searchHasMore, setSearchHasMore] = useState(false);
  const [isLoadingMoreResults, setIsLoadingMoreResults] = useState(false);
  const searchOffset = useRef(0); //count posts instead of date since popular filter wont care for dates and we need keep count of whats seen

  //like/reblog requests still waiting on the api, keyed "like:<postId>" / "reblog:<postId>".
  //a fast double click would otherwise read the same old isLiked twice (state hasnt rerendered yet),
  //send two likes, get a 409 on the second and roll the heart back to wrong. ref not state so the
  //second click sees it instantly
  const pendingToggles = useRef(new Set<string>());
  //posts whose comments are being fetched right now, so reopening fast doesnt fetch twice
  const loadingComments = useRef(new Set<string>());

  //own reblogs and likes fetched alongside so those buttons show the right state on load
  const fetchFeed = useCallback(
    async (before?: string): Promise<{ posts: Post[]; hasMore: boolean }> => { //optinal bookmark
      const url = before ? `/posts?before=${encodeURIComponent(before)}` : '/posts';
      const [page, myReblogs, myLikes] = await Promise.all([
        api.get<{ items: ApiPost[]; hasMore: boolean }>(url),
        api.get<{ id: string }[]>(`/reblogs/user/${userId}`),
        api.get<string[]>('/posts/liked'),
      ]);
      const rebloggedIds = new Set(myReblogs.map((p) => p.id));
      const likedIds = new Set(myLikes);
      const loaded = page.items.map((p) => toPost(p, rebloggedIds, likedIds));
      feedCursor.current = loaded.length ? loaded[loaded.length - 1].createdAt : feedCursor.current;
      return { posts: loaded, hasMore: page.hasMore };
    },
    [userId]
  );

  const reloadPosts = useCallback(async () => {
    setIsLoading(true);
    try {
      const page = await fetchFeed();
      setPosts(page.posts);
      setHasMore(page.hasMore);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [fetchFeed]);


  //next (older) page, appended at the bottom. mergePosts skips ones we already have
  const loadMore = useCallback(async () => {
    if (isLoadingMore || !hasMore || !feedCursor.current) return;
    setIsLoadingMore(true);
    try {
      const page = await fetchFeed(feedCursor.current);
      setPosts((prev) => mergePosts(prev, page.posts));
      setHasMore(page.hasMore);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setIsLoadingMore(false);
    }
  }, [isLoadingMore, hasMore, fetchFeed]);


  //initial load: state only set from the promise callbacks (not synchronously
  //in the effect body) and cancelled so strictmodes double mount cant race
  useEffect(() => {
    let cancelled = false;
    fetchFeed()
      .then((page) => {
        if (cancelled) return;
        setPosts(page.posts);
        setHasMore(page.hasMore);
      })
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

  //live comments: the event carries the new total (same as likes) so the count is always right,
  //and the comment itself gets added/removed only on posts whose comments are already loaded
  //(the others fetch fresh ones when opened anyway)
  useEffect(() => {
    if (!socket) return;
    const handleCreated = ({ postId, comment, commentsCount }: { postId: string; comment: Comment; commentsCount: number }) =>
      setPosts((prev) =>
        prev.map((post) => (post.id === postId ? { ...appendComment(post, comment), commentsCount } : post))
      );
    const handleDeleted = ({ postId, commentId, commentsCount }: { postId: string; commentId: string; commentsCount: number }) =>
      setPosts((prev) =>
        prev.map((post) =>
          post.id === postId
            ? { ...post, commentsCount, comments: post.comments && post.comments.filter((c) => c.id !== commentId) }
            : post
        )
      );
    socket.on('comment:created', handleCreated);
    socket.on('comment:deleted', handleDeleted);
    return () => {
      socket.off('comment:created', handleCreated);
      socket.off('comment:deleted', handleDeleted);
    };
  }, [socket]);

  //live roles: someone got modded/unmodded -> the shield/sword next to their name changes on every post
  //and comment. if it was US, reload our own user so the staff buttons appear/disappear right away.
  //deleted account -> their posts are gone (db cascade), and if it was us theres no session left
  useEffect(() => {
    if (!socket) return;
    const withRole = <T extends { author: PostAuthor }>(item: T, userId: string, role: UserRole): T =>
      item.author.id === userId ? { ...item, author: { ...item.author, role } } : item;
    const handleRole = ({ userId: changedId, role }: { userId: string; role: UserRole }) => {
      setPosts((prev) =>
        prev.map((post) => ({
          ...withRole(post, changedId, role),
          comments: post.comments && post.comments.map((c) => withRole(c, changedId, role)),
        }))
      );
      if (changedId === userId) void refreshUser().catch(() => undefined);
    };
    const handleUserDeleted = ({ userId: deletedId }: { userId: string }) => {
      if (deletedId === userId) {
        expireSession();
        return;
      }
      setPosts((prev) =>
        prev
          .filter((post) => post.author.id !== deletedId)
          .map((post) => {
            if (!post.comments?.some((c) => c.author.id === deletedId)) return post;
            const comments = post.comments.filter((c) => c.author.id !== deletedId);
            return {
              ...post,
              comments,
              commentsCount: Math.max(0, post.commentsCount - (post.comments.length - comments.length)),
            };
          })
      );
    };
    //an admin renamed someone: swap the name on their posts and comments. if it was us, reload our own user
    //(our posts use the live currentUser anyways, see postsWithLiveAuthor)
    const handleProfile = ({ userId: changedId, name }: { userId: string; name: string }) => {
      const withName = <T extends { author: PostAuthor }>(item: T): T =>
        item.author.id === changedId ? { ...item, author: { ...item.author, name } } : item;
      setPosts((prev) =>
        prev.map((post) => ({ ...withName(post), comments: post.comments && post.comments.map(withName) }))
      );
      if (changedId === userId) void refreshUser().catch(() => undefined);
    };
    socket.on('user:role', handleRole);
    socket.on('user:profile', handleProfile);
    socket.on('user:deleted', handleUserDeleted);
    return () => {
      socket.off('user:role', handleRole);
      socket.off('user:profile', handleProfile);
      socket.off('user:deleted', handleUserDeleted);
    };
  }, [socket, userId, refreshUser, expireSession]);

  //tag search asks the backend too (GET /posts/search), so it also finds posts this tab never loaded
  //(once the feed is paginated, older ones wont be in the list). results get merged into the feed state
  //so they get live likes/comments like everything else, the filter below then picks them out.
  //debounced: typing "#cats" shouldnt fire 5 requests
  const searchTagsKey = filterType === 'tags' ? parseSingleWordTags(searchQuery).map(bareTag).filter(Boolean).join(',') : '';

  //one page of search results + our likes/reblogs so the hearts are right
  const fetchSearchPage = useCallback(
    async (tagsKey: string, sort: SearchSort, offset: number) => {
      const [page, myReblogs, myLikes] = await Promise.all([
        api.get<{ items: ApiPost[]; hasMore: boolean }>(
          `/posts/search?tags=${encodeURIComponent(tagsKey)}&sort=${sort}&offset=${offset}`
        ),
        api.get<{ id: string }[]>(`/reblogs/user/${userId}`),
        api.get<string[]>('/posts/liked'),
      ]);
      const rebloggedIds = new Set(myReblogs.map((p) => p.id));
      const likedIds = new Set(myLikes);
      return { posts: page.items.map((p) => toPost(p, rebloggedIds, likedIds)), hasMore: page.hasMore };
    },
    [userId]
  );

  //runs when sorttext/button changes and waits after typing done so 1 req and not 5
  useEffect(() => {
    if (!searchTagsKey) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      setSearchHasMore(false);
      searchOffset.current = 0;
      fetchSearchPage(searchTagsKey, searchSort, 0)
        .then((page) => {
          if (cancelled) return;
          setPosts((prev) => mergePosts(prev, page.posts));
          setSearchHasMore(page.hasMore);
          searchOffset.current = page.posts.length;
        })
        .catch(() => {
          //the client side filter still shows what we have loaded, no need for an error toast
        });
    }, SEARCH_DEBOUNCE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchTagsKey, searchSort, fetchSearchPage]);

  //next page of the same search, skips the ones we already have
  const loadMoreResults = useCallback(async () => {
    if (isLoadingMoreResults || !searchHasMore || !searchTagsKey) return;
    setIsLoadingMoreResults(true);
    try {
      const page = await fetchSearchPage(searchTagsKey, searchSort, searchOffset.current);
      setPosts((prev) => mergePosts(prev, page.posts));
      setSearchHasMore(page.hasMore);
      searchOffset.current += page.posts.length;
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setIsLoadingMoreResults(false);
    }
  }, [isLoadingMoreResults, searchHasMore, searchTagsKey, searchSort, fetchSearchPage]);


  //catch up after a reconnect: while the socket was down (wifi drop, backend restart) we missed
  //every event and socket.io doesnt replay old ones so we ask the db again once we are back it has
  //everything we need: new/deleted posts, current counts, our current likes.
//comments go back to null, so any open comment section refetches them (PostCard)
  //'reconnect' lives on socket.io and only fires on a reconnect not the first one,
  //so this never adds an extra fetch on page load
  useEffect(() => {
    if (!socket) return;
    const handleReconnect = () => {
      fetchFeed()
        .then((page) => {
          setPosts(page.posts);
          setHasMore(page.hasMore);
        })
        .catch((err) => setError(errorMessage(err)));
    };
    socket.io.on('reconnect', handleReconnect);
    return () => {
      socket.io.off('reconnect', handleReconnect);
    };
  }, [socket, fetchFeed]);

  //stable ref so toasts auto dismiss timer doesnt restart on every rerender
  const clearError = useCallback(() => setError(null), []);
  const clearNotice = useCallback(() => setNotice(null), []);
  //for pages that use the feed state (profile mod tools etc) to show the same green toast
  const notify = useCallback((message: string) => setNotice({ id: Date.now(), message }), []);

  //own posts were loaded with whatever name/avatar we had at fetch time, swap in
  //the live currentUser so a display name change in settings shows up right away
  //every author also gets their live online dot from the socket presence list
  const postsWithLiveAuthor = useMemo(
    () =>
      posts.map((post) => {
        const comments =
          post.comments &&
          post.comments.map((c) => ({ ...c, author: { ...c.author, isOnline: isUserOnline(c.author.id) } }));
        return post.author.id === currentUser.id
          ? { ...post, comments, author: currentUser }
          : { ...post, comments, author: { ...post.author, isOnline: isUserOnline(post.author.id) } };
      }),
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
        const searchTags = parseSingleWordTags(rawQuery).map(bareTag).filter(Boolean);
        if (searchTags.length === 0) return true;

        //post must match all requested single word tags, same rule as the backend search
        return searchTags.every((searchTag) =>
          postTags.some((pt) => bareTag(pt).includes(searchTag))
        );
      }

      if (filterType === 'users') {
        const cleanQuery = rawQuery.startsWith('@') ? rawQuery.slice(1) : rawQuery;
        return username.includes(cleanQuery) || authorName.includes(cleanQuery);
      }

      return true;
    }).sort(searchSort === 'popular' ? byPopular : searchSort === 'oldest' ? byOldest : byNewest);
  }, [postsWithLiveAuthor, searchQuery, filterType, searchSort]);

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
    imageFile?: File,
    type: PostType = 'text',
    extra?: PostCreateExtra
  ) => {
    try {
      let body: unknown;

      if (imageFile) {
        //photo post: everything goes in a FormData box, the backend saves the file and writes the link itself
        const box = new FormData();
        box.append('file', imageFile); // FileInterceptor needs'file'
        box.append('content', content);
        box.append('type', 'photo'); //a picture makes it a photo post, the backend refuses pictures on any other type
        tags.forEach((tag) => box.append('tags', tag)); //one entry per tag, the dto turns them back into a list
        body = box;
      } else {
        //every other post stays plain json as we had before
        body = {
          content,
          tags,
          type,
          linkUrl: extra?.linkUrl,
          quoteAttribution: extra?.quoteAttribution,
        };
      }

      const created = await api.post<ApiPost>('/posts', body);
      setPosts((prev) => prependPost(prev, created));
      notify(i18n.t('feed.postCreated', 'Post created'));
    } catch (err) {
      setError(errorMessage(err));
      throw err;
    }
  };

  //only drop it from the list once the backend actually deleted it (403 if its not ours)
  //true if it worked, so the post page knows whether to go back to the feed
  const deletePost = async (postId: string): Promise<boolean> => {
    try {
      await api.delete(`/posts/${postId}`);
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      notify(i18n.t('feed.postDeleted', 'Post deleted'));
      return true;
    } catch (err) {
      setError(errorMessage(err));
      return false;
    }
  };

  //post page for a post thats not in our list (once the feed is paginated, an old post from a
  //notification wont be loaded). fetch just that one and slot it in by date, from then on it gets
  //the same live likes/comments/delete as everything else. 'missing' = it doesnt exist (deleted),
  //'error' = couldnt ask (network), so the page doesnt claim a post is gone when were just offline
  const ensurePost = useCallback(
    async (postId: string): Promise<'found' | 'missing' | 'error'> => {
      try {
        const [raw, myReblogs, myLikes] = await Promise.all([
          api.get<ApiPost>(`/posts/by-id/${postId}`),
          api.get<{ id: string }[]>(`/reblogs/user/${userId}`),
          api.get<string[]>('/posts/liked'),
        ]);
        const post = toPost(raw, new Set(myReblogs.map((p) => p.id)), new Set(myLikes));
        setPosts((prev) => {
          if (prev.some((p) => p.id === post.id)) return prev;
          const at = prev.findIndex((p) => p.createdAt < post.createdAt); //newest first like the feed
          return at === -1 ? [...prev, post] : [...prev.slice(0, at), post, ...prev.slice(at)];
        });
        return 'found';
      } catch (err) {
        if (err instanceof ApiError && (err.status === 404 || err.status === 400)) return 'missing'; //400 = not a uuid
        return 'error';
      }
    },
    [userId]
  );

  //a profile shows all posts + reblogs of one user, the paged feed might not have them yet.
  //merged into the feed state like search results so they get live likes/comments too
  const loadProfilePosts = useCallback(
    async (profileId: string) => {
      try {
        const [found, myReblogs, myLikes] = await Promise.all([
          api.get<ApiPost[]>(`/posts/user/${profileId}`),
          api.get<{ id: string }[]>(`/reblogs/user/${userId}`),
          api.get<string[]>('/posts/liked'),
        ]);
        const rebloggedIds = new Set(myReblogs.map((p) => p.id));
        const likedIds = new Set(myLikes);
        setPosts((prev) => mergePosts(prev, found.map((p) => toPost(p, rebloggedIds, likedIds))));
      } catch {
        //the profile still shows whatever the feed already has
      }
    },
    [userId]
  );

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

  //called by PostCard when its comment section opens and they arent loaded yet.
  //on failure comments stay null, closing and reopening the section tries again
  const loadComments = useCallback(async (postId: string) => {
    if (loadingComments.current.has(postId)) return;
    loadingComments.current.add(postId);
    try {
      const comments = await api.get<Comment[]>(`/posts/${postId}/comments`);
      setPosts((prev) =>
        prev.map((post) =>
          post.id === postId ? { ...post, comments, commentsCount: comments.length } : post
        )
      );
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      loadingComments.current.delete(postId);
    }
  }, []);

  //not optimistic: rejects on failure so CommentSection can keep the draft
  const addComment = async (postId: string, content: string) => {
    try {
      const created = await api.post<Comment>(`/posts/${postId}/comments`, { content });
      setPosts((prev) => prev.map((post) => (post.id === postId ? appendComment(post, created) : post)));
    } catch (err) {
      setError(errorMessage(err));
      throw err;
    }
  };

  //only removed once the backend deleted it (403 if its not ours). the socket event may have
  //already removed it, then theres nothing left to filter and the count stays as the server said
  const deleteComment = async (postId: string, commentId: string) => {
    try {
      await api.delete(`/posts/comments/${commentId}`);
      setPosts((prev) =>
        prev.map((post) => {
          if (post.id !== postId || !post.comments?.some((c) => c.id === commentId)) return post;
          return {
            ...post,
            comments: post.comments.filter((c) => c.id !== commentId),
            commentsCount: Math.max(0, post.commentsCount - 1),
          };
        })
      );
    } catch (err) {
      setError(errorMessage(err));
    }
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
    allPosts: postsWithLiveAuthor, //ignores the search box, for the post page
    ensurePost,
    isLoading,
    error,
    clearError,
    notice,
    clearNotice,
    notify,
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
    loadComments,
    addComment,
    deleteComment,
    hasMore,
    isLoadingMore,
    loadMore,
    loadProfilePosts,
    searchSort,
    setSearchSort,
    searchHasMore,
    isLoadingMoreResults,
    loadMoreResults,

  };
};
