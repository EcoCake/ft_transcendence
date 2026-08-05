import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { PostComposer } from './PostComposer';
import { PostCard } from './PostCard';
import { Card } from '../ui/Card';
import { Spinner } from '../ui/Spinner';
import type { useFeed } from '../../hooks/useFeed';
import type { Post } from '../../types/post';

const LOAD_MORE_ROOT_MARGIN = '400px';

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

//varies tile width to create the bento mosaic, image-heavy and long-form
//posts get more room, quotes/links stay compact
const getBentoSpan = (post: Post): string => {
  if (post.type === 'photo' && post.imageUrl) return 'col-span-2';
  if ((!post.type || post.type === 'text') && post.content.length > 180) return 'col-span-2';
  return 'col-span-1';
};

export const FeedSection: React.FC = () => {
  const {
    currentUser,
    posts,
    searchQuery,
    createPost,
    deletePost,
    toggleLike,
    reblogPost,
    addComment,
    deleteComment,
    handleTagClick,
    loadMorePosts,
    isLoadingMore,
  } = useOutletContext<ReturnType<typeof useFeed>>();

  const isFiltering = searchQuery.trim().length > 0;
  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    //infinite scroll only applies to the open dashboard feed, search
    //results are a finite filtered set so no sentinel needed there
    if (isFiltering) return;

    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    //rootMargin fires the load before the sentinel is actually on screen,
    //so more posts are ready by the time the user scrolls that far
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) loadMorePosts();
      },
      { rootMargin: LOAD_MORE_ROOT_MARGIN }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
    //re-observing after every posts change forces a fresh intersection
    //check, since the callback only fires on enter/exit and short batches
    //of new posts may not push the sentinel out of the rootMargin at all
  }, [isFiltering, loadMorePosts, posts.length]);

  return (
    <div className="space-y-6">
      {/* post composer */}
      <div className="max-w-2xl mx-auto w-full">
        <PostComposer currentUser={currentUser} onPostCreate={createPost} />
      </div>

      {/* post grid */}
      {posts.length === 0 ? (
        <Card className="p-8 text-center text-brand-muted text-xs sm:text-sm max-w-2xl mx-auto">
          {searchQuery
            ? `No posts found matching "${searchQuery}"`
            : 'No posts yet! Be the first to post something.'}
        </Card>
      ) : (
        <div
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 grid-flow-row-dense gap-4"
          style={{ gridAutoRows: `${MASONRY_ROW_PX}px` }}
        >
          {posts.map((post) => (
            <MasonryTile key={post.id} className={`${getBentoSpan(post)} min-w-0`}>
              <PostCard
                post={post}
                currentUser={currentUser}
                onDeletePost={deletePost}
                onToggleLike={toggleLike}
                onAddComment={addComment}
                onDeleteComment={deleteComment}
                onReblogPost={reblogPost}
                onTagClick={handleTagClick}
              />
            </MasonryTile>
          ))}
        </div>
      )}

      {!isFiltering && posts.length > 0 && (
        <div ref={sentinelRef} className="flex justify-center py-4">
          {isLoadingMore && <Spinner />}
        </div>
      )}
    </div>
  );
};