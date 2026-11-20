import React, { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useOutletContext } from 'react-router-dom';
import { PostComposer } from './PostComposer';
import { PostCard } from './PostCard';
import { UserSearchResults } from './UserSearchResults';
import { useUserSearch } from '../../hooks/useUserSearch';
import { Card } from '../ui/Card';
import { Spinner } from '../ui/Spinner';
import type { useFeed } from '../../hooks/useFeed';
import type { Post } from '../../types/post';
import { Button } from '../ui/Button';

//grid rows are only as tall as the tallest item sharing that row, so mixed
//card heights leave dead space under shorter neighbours. giving every tile
//a measured row-span against a fine-grained auto-rows unit lets grid-flow
//dense pack around real heights instead of forcing uniform row height.
const MASONRY_ROW_PX = 4;
const MASONRY_GAP_PX = 16;

const MasonryTile: React.FC<{ className: string; children: React.ReactNode }> = ({
  className,
  children,
}) => {
  const tileRef = useRef<HTMLDivElement>(null);
  const [rowSpan, setRowSpan] = useState(1);

  //align-self: stretch (grid's default) would otherwise clamp this box to
  //whatever span it currently has, so getBoundingClientRect would just read
  //that clamped size back instead of the content's real height
  useLayoutEffect(() => {
    const el = tileRef.current;
    if (!el) return;

    const updateSpan = () => {
      const height = el.getBoundingClientRect().height;
      setRowSpan(Math.ceil((height + MASONRY_GAP_PX) / (MASONRY_ROW_PX + MASONRY_GAP_PX)));
    };

    updateSpan();
    //content (e.g. lazy-loaded images) can change height after mount
    const observer = new ResizeObserver(updateSpan);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={tileRef}
      className={`self-start ${className}`}
      style={{ gridRowEnd: `span ${rowSpan}` }}
    >
      {children}
    </div>
  );
};

//narrowest a post may get: what the comment row (avatar, "Write a comment..." and Reply) needs to fit on one
//line, measured at ~318px in english. the grid fits as many columns as it can at this width instead of a
//fixed 2/3/4, so cards never get squeezed. min(..., 100%) so one column on a small phone doesnt overflow
const TILE_MIN_WIDTH = '21rem';

//varies tile width to create the bento mosaic, image-heavy and long-form posts get more room, quotes/links
//stay compact. only from md: below that maybe only 1 column fits, and spanning 2 there would make the grid
//invent a second column off screen
//photos only get 2 columns when they can actually fill them. portrait ones hit their max height long before
//the width, and small ones (a 500px gif) are never upscaled, both left a big empty band on the sides.
//size is only known once the image loaded, until then photos start at 2 columns like before
const WIDE_PHOTO_MIN_PX = 640; //about the image width of a 2 column tile, below that it cant fill it
const fillsTwoColumns = (width: number, height: number) => width > height && width >= WIDE_PHOTO_MIN_PX;

const getBentoSpan = (post: Post, isNarrowPhoto: boolean): string => {
  if (post.type === 'photo' && post.imageUrl) return isNarrowPhoto ? 'col-span-1' : 'md:col-span-2';
  if ((!post.type || post.type === 'text') && post.content.length > 180) return 'md:col-span-2';
  return 'col-span-1';
};

export const FeedSection: React.FC = () => {
  const { t } = useTranslation();
  const {
    currentUser,
    posts,
    isLoading,
    searchQuery,
    filterType,
    createPost,
    deletePost,
    toggleLike,
    reblogPost,
    loadComments,
    addComment,
    deleteComment,
    handleTagClick,
    hasMore,
    isLoadingMore,
    loadMore,
    searchSort,
    setSearchSort,
    searchHasMore,
    isLoadingMoreResults,
    loadMoreResults,
  } = useOutletContext<ReturnType<typeof useFeed>>();
  const userSearch = useUserSearch(searchQuery, filterType === 'users');

  //ids of photo posts whose image is too tall or too small to fill 2 columns
  const [narrowPhotoIds, setNarrowPhotoIds] = useState<Set<string>>(() => new Set());
  const handleImageSize = useCallback((postId: string, width: number, height: number) => {
    const isNarrow = !fillsTwoColumns(width, height);
    setNarrowPhotoIds((prev) => {
      if (prev.has(postId) === isNarrow) return prev; //no change, no rerender
      const next = new Set(prev);
      if (isNarrow) next.add(postId);
      else next.delete(postId);
      return next;
    });
  }, []);

  return (
    <div className="space-y-6">
      {/* post composer */}
      <div className="max-w-2xl mx-auto w-full">
        <PostComposer currentUser={currentUser} onPostCreate={createPost} />
      </div>

      {/* @users search: matching accounts first (also people with no posts), their posts below */}
      {userSearch.isActive && (
        <div className="max-w-2xl mx-auto w-full">
          <UserSearchResults
            users={userSearch.users}
            isSearching={userSearch.isSearching}
            failed={userSearch.failed}
            currentUserId={currentUser.id}
          />
        </div>
      )}

      {/* sort, only while searching tags */}
      {filterType === 'tags' && searchQuery.trim() && (
        <div className="flex justify-center gap-1">
          {(['newest', 'oldest', 'popular'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSearchSort(s)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors ${
                searchSort === s ? 'bg-brand-accent/15 text-brand-accent' : 'text-brand-muted hover:text-brand-text'
              }`}
            >
              {s === 'newest'
                ? t('feed.sortNewest', 'Newest')
                : s === 'oldest'
                ? t('feed.sortOldest', 'Oldest')
                : t('feed.sortPopular', 'Most liked')}
            </button>
          ))}
        </div>
      )}

      {/* post grid */}
      {isLoading ? (
        <div className="flex justify-center py-8">
          <Spinner />
        </div>
      ) : posts.length === 0 ? (
        <Card className="p-8 text-center text-brand-muted text-xs sm:text-sm max-w-2xl mx-auto">
          {searchQuery
            ? t('feed.noResults', 'No posts found matching "{{query}}"', { query: searchQuery })
            : t('feed.empty', 'No posts yet! Be the first to post something.')}
        </Card>
      ) : (
        //dense packing fills gaps with LATER posts, so a newer wide post could end up below older small ones.
        //fine for browsing, but search results should read newest first, so no dense while searching
        <div
          className={`grid gap-4 ${searchQuery.trim() ? '' : 'grid-flow-row-dense'}`}
          style={{
            gridAutoRows: `${MASONRY_ROW_PX}px`,
            gridTemplateColumns: `repeat(auto-fill, minmax(min(${TILE_MIN_WIDTH}, 100%), 1fr))`,
          }}
        >
          {posts.map((post) => (
            <MasonryTile key={post.id} className={`${getBentoSpan(post, narrowPhotoIds.has(post.id))} min-w-0`}>
              <PostCard
                post={post}
                currentUser={currentUser}
                onDeletePost={deletePost}
                onToggleLike={toggleLike}
                onLoadComments={loadComments}
                onAddComment={addComment}
                onDeleteComment={deleteComment}
                onReblogPost={reblogPost}
                onTagClick={handleTagClick}
                onImageSize={handleImageSize}
              />
            </MasonryTile>
          ))}
        </div>
      )}
      {!searchQuery.trim() && hasMore && (
        <div className="flex justify-center">
          <Button variant="outline" size="sm" disabled={isLoadingMore} onClick={() => void loadMore()}>
            {isLoadingMore ? t('feed.loadingMore', 'Loading...') : t('feed.loadMore', 'Load more posts')}
          </Button>
        </div>
      )}
      {filterType === 'tags' && searchQuery.trim() && searchHasMore && (
        <div className="flex justify-center">
          <Button variant="outline" size="sm" disabled={isLoadingMoreResults} onClick={() => void loadMoreResults()}>
            {isLoadingMoreResults ? t('feed.loadingMore', 'Loading...') : t('feed.loadMoreResults', 'Load more results')}
          </Button>
        </div>
      )}
    </div>
  );
};