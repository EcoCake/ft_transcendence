import React from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence } from 'framer-motion';
import { useFeed } from '../../hooks/useFeed';
import { PostComposer } from './PostComposer';
import { PostCard } from './PostCard';
import { SearchBar } from './SearchBar';

export const FeedSection: React.FC = () => {
  const { t } = useTranslation();
  const {
    currentUser,
    posts,
    searchQuery,
    setSearchQuery,
    filterType,
    setFilterType,
    handleTagClick,
    createPost,
    deletePost,
    toggleLike,
    addComment,
    deleteComment,
  } = useFeed();

  return (
    <div className="space-y-6">
      <SearchBar
        query={searchQuery}
        onQueryChange={setSearchQuery}
        activeFilter={filterType}
        onFilterChange={setFilterType}
      />

      <PostComposer currentUser={currentUser} onPostCreate={createPost} />

      <div className="space-y-4">
        {posts.length === 0 ? (
          <div className="text-center py-12 bg-brand-surface/40 border border-brand-muted/15 rounded-2xl space-y-2">
            <p className="text-2xl">🔍</p>
            <p className="text-sm font-semibold text-brand-text">
              {t('feed.noPosts', 'No posts found.')}
            </p>
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="text-xs text-brand-accent hover:underline font-bold"
              >
                Clear filter
              </button>
            )}
          </div>
        ) : (
          <AnimatePresence>
            {posts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                currentUser={currentUser}
                onDeletePost={deletePost}
                onToggleLike={toggleLike}
                onAddComment={addComment}
                onDeleteComment={deleteComment}
                onTagClick={handleTagClick}
              />
            ))}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
};