import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card } from '../ui/Card';
import { Avatar } from '../ui/Avatar';
import { Badge } from '../ui/Badge';
import { CommentSection } from './CommentSection';
import type { Post, PostAuthor } from '../../types/post';

interface PostCardProps {
  post: Post;
  currentUser: PostAuthor;
  onDeletePost: (postId: string) => void;
  onToggleLike: (postId: string) => void;
  onAddComment: (postId: string, content: string) => void;
  onDeleteComment: (postId: string, commentId: string) => void;
}

export const PostCard: React.FC<PostCardProps> = ({
  post,
  currentUser,
  onDeletePost,
  onToggleLike,
  onAddComment,
  onDeleteComment,
}) => {
  const [showComments, setShowComments] = useState(false);
  const isOwner = currentUser.id === post.author.id;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.2 }}
    >
      <Card className="p-6 space-y-4">
        <div className="flex items-center justify-between pb-1">
          <div className="flex items-center gap-3.5 min-w-0">
            <Avatar alt={post.author.name} size="md" isOnline={post.author.isOnline} />
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-sm text-brand-text truncate">
                  {post.author.name}
                </span>
                <span className="text-xs text-brand-muted truncate">
                  @{post.author.username}
                </span>
              </div>
              <span className="text-xs text-brand-muted/70 block">
                {post.createdAt}
              </span>
            </div>
          </div>

          {isOwner && (
            <button
              onClick={() => onDeletePost(post.id)}
              className="text-brand-muted hover:text-rose-500 text-xs font-bold transition-colors p-1.5 rounded-lg hover:bg-brand-surface/50"
              title="Delete post"
            >
              ✕
            </button>
          )}
        </div>

        {/* 2. post+ image */}
        <div className="py-1 space-y-3">
          {post.content && (
            <p className="text-sm sm:text-base text-brand-text leading-relaxed break-words font-normal">
              {post.content}
            </p>
          )}

          {post.imageUrl && (
            <div className="overflow-hidden rounded-2xl border border-brand-muted/15 bg-brand-surface/30">
              <img
                src={post.imageUrl}
                alt="Post attachment"
                className="w-full max-h-[420px] object-cover hover:scale-[1.01] transition-transform duration-200"
                loading="lazy"
              />
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-brand-muted/15 text-xs font-semibold text-brand-muted">
          <div className="flex items-center gap-2">
            {/* like toggle */}
            <button
              onClick={() => onToggleLike(post.id)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl transition-all ${
                post.isLiked
                  ? 'text-rose-500 bg-rose-500/10 font-bold'
                  : 'hover:text-brand-text hover:bg-brand-surface/50'
              }`}
            >
              <span>{post.isLiked ? '♥' : '♡'}</span>
              <span>{post.likesCount}</span>
            </button>

            <button
              onClick={() => setShowComments(!showComments)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl transition-all ${
                showComments
                  ? 'text-brand-text bg-brand-surface/60 font-bold'
                  : 'hover:text-brand-text hover:bg-brand-surface/50'
              }`}
            >
              <span>💬</span>
              <span>{post.comments.length}</span>
            </button>
          </div>

          {post.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 items-center max-w-full overflow-hidden">
              {post.tags.map((tag) => (
                <Badge
                  key={tag}
                  variant="secondary"
                  className="max-w-[160px] truncate"
                >
                  {tag}
                </Badge>
              ))}
            </div>
          )}
        </div>

        <AnimatePresence>
          {showComments && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="pt-2"
            >
              <CommentSection
                comments={post.comments}
                currentUser={currentUser}
                onAddComment={(content) => onAddComment(post.id, content)}
                onDeleteComment={(commentId) => onDeleteComment(post.id, commentId)}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </Card>
    </motion.div>
  );
};