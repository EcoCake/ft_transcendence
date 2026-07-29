import React from 'react';
import { AnimatePresence } from 'framer-motion';
import { PostComposer } from './PostComposer';
import { PostCard } from './PostCard';
import { useFeed } from '../../hooks/useFeed';

export const FeedSection: React.FC = () => {
  const {
    currentUser,
    posts,
    createPost,
    deletePost,
    toggleLike,
    addComment,
    deleteComment,
  } = useFeed();

  return (
    <div className="space-y-6">
      <PostComposer currentUser={currentUser} onPostCreate={createPost} />

      <div className="space-y-4">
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
            />
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
};