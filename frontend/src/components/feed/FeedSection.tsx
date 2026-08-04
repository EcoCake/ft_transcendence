import React from 'react';
import { useOutletContext } from 'react-router-dom';
import { PostComposer } from './PostComposer';
import { PostCard } from './PostCard';
import { Card } from '../ui/Card';
import type { useFeed } from '../../hooks/useFeed';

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
  } = useOutletContext<ReturnType<typeof useFeed>>();

  return (
    <div className="space-y-6">
      {/* post composer */}
      <PostComposer currentUser={currentUser} onPostCreate={createPost} />

      {/* post list*/}
      <div className="space-y-4">
        {posts.length === 0 ? (
          <Card className="p-8 text-center text-brand-muted text-xs sm:text-sm">
            {searchQuery
              ? `No posts found matching "${searchQuery}"`
              : 'No posts yet! Be the first to post something.'}
          </Card>
        ) : (
          posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              currentUser={currentUser}
              onDeletePost={deletePost}
              onToggleLike={toggleLike}
              onAddComment={addComment}
              onDeleteComment={deleteComment}
              onReblogPost={reblogPost}
              onTagClick={handleTagClick}
            />
          ))
        )}
      </div>
    </div>
  );
};