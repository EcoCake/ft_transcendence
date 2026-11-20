import React, { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Card } from '../ui/Card';
import { Avatar } from '../ui/Avatar';
import { Badge } from '../ui/Badge';
import { RoleBadge } from '../ui/RoleBadge';
import { CommentSection } from './CommentSection';
import { HeartIcon, CommentIcon, RepeatIcon } from '../ui/Icons';
import { isSafeUrl } from '../../utils/sanitize';
import { formatRelativeTime } from '../../utils/time';
import { isStaff } from '../../utils/roles';
import type { Post, PostAuthor } from '../../types/post';

interface PostCardProps {
  post: Post;
  currentUser: PostAuthor;
  onDeletePost: (postId: string) => void;
  onToggleLike: (postId: string) => void;
  onLoadComments: (postId: string) => void;
  onAddComment: (postId: string, content: string) => Promise<void>;
  onDeleteComment: (postId: string, commentId: string) => void;
  onReblogPost?: (postId: string) => void;
  onTagClick?: (tag: string) => void;
  defaultShowComments?: boolean; //post page opens with the comments already showing
  onImageSize?: (postId: string, width: number, height: number) => void; //natural px size, feed grid sizes the tile with it
}

export const PostCard: React.FC<PostCardProps> = ({
  post,
  currentUser,
  onDeletePost,
  onToggleLike,
  onLoadComments,
  onAddComment,
  onDeleteComment,
  onReblogPost,
  onTagClick,
  defaultShowComments = false,
  onImageSize,
}) => {
  const { t, i18n } = useTranslation();
  const [showComments, setShowComments] = useState(defaultShowComments);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const deleteRef = useRef<HTMLDivElement>(null);
  const isOwner = currentUser.id === post.author.id;
  //mods/admins get the delete button on everyones posts, the backend checks the role again
  const canDelete = isOwner || isStaff(currentUser.role);
  const commentsMissing = post.comments === null;

  //fetch the comments the first time the section opens, and again if they got dropped
  //(reconnect refetches the feed and resets them to null while the section is still open)
  useEffect(() => {
    if (showComments && commentsMissing) onLoadComments(post.id);
  }, [showComments, commentsMissing, onLoadComments, post.id]);

  //close the "are you sure" popover on outside click or escape, only listening while its open
  useEffect(() => {
    if (!confirmingDelete) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (deleteRef.current && !deleteRef.current.contains(event.target as Node)) {
        setConfirmingDelete(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setConfirmingDelete(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [confirmingDelete]);

  return (
    //z-20 while the popover is open so it sits above the next card in the grid
    <motion.div
      className={`relative ${confirmingDelete ? 'z-20' : ''}`}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.2 }}
    >
      <Card className="px-5 sm:px-6 pt-2 sm:pt-2.5 pb-5">
        <div className="flex items-start justify-between min-w-0 mb-3">
          <div className="flex items-center gap-3 min-w-0">
            {/* avatar + name open the authors profile (follow / message from there) */}
            <Link to={`/profile/${post.author.username}`} className="shrink-0 rounded-full hover:opacity-90 transition-opacity">
              <Avatar src={post.author.avatar} alt={post.author.name} size="md" isOnline={post.author.isOnline} />
            </Link>
            <div className="min-w-0 space-y-0.5">
              <Link
                to={`/profile/${post.author.username}`}
                className="group flex items-center gap-2 flex-wrap min-w-0"
              >
                <span className="flex items-center gap-1 min-w-0">
                  <span className="font-bold text-sm text-brand-text truncate group-hover:underline">
                    {post.author.name}
                  </span>
                  <RoleBadge role={post.author.role} />
                </span>
                <span className="text-xs text-brand-muted truncate">
                  @{post.author.username}
                </span>
              </Link>
              {/* the time is the posts own link (/post/:id), same spot most sites put the permalink */}
              <Link
                to={`/post/${post.id}`}
                className="text-xs text-brand-muted/70 block hover:underline hover:text-brand-muted"
              >
                {formatRelativeTime(post.createdAt, i18n.language)}
              </Link>
            </div>
          </div>

          {canDelete && (
            <div className="relative shrink-0" ref={deleteRef}>
              <button
                onClick={() => setConfirmingDelete((open) => !open)}
                className="text-brand-muted hover:text-rose-500 text-xs font-bold transition-colors p-1 rounded-lg hover:bg-brand-surface/50 -mr-1"
                title={isOwner ? t('feed.deletePost', 'Delete post') : t('feed.modDeletePost', 'Delete post (moderation)')}
                aria-expanded={confirmingDelete}
              >
                ✕
              </button>

              <AnimatePresence>
                {confirmingDelete && (
                  <motion.div
                    initial={{ opacity: 0, y: -8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.98 }}
                    transition={{ duration: 0.15 }}
                    role="alertdialog"
                    className="absolute right-0 top-full mt-1 z-50 bg-brand-surface border border-brand-muted/30 rounded-xl shadow-xl px-3 py-2 whitespace-nowrap"
                  >
                    <p className="text-xs font-bold text-brand-text mb-1.5">
                      {t('feed.deleteConfirmTitle', 'Delete post?')}
                    </p>
                    {!isOwner && (
                      <p className="text-[10px] text-brand-muted mb-1.5">
                        {t('feed.modDeleteHint', "You're deleting @{{username}}'s post", { username: post.author.username })}
                      </p>
                    )}
                    <div className="flex items-center justify-end gap-3">
                      <button
                        onClick={() => setConfirmingDelete(false)}
                        className="text-xs font-bold text-brand-muted hover:text-brand-text transition-colors"
                      >
                        {t('feed.cancel', 'Cancel')}
                      </button>
                      <button
                        onClick={() => {
                          setConfirmingDelete(false);
                          onDeletePost(post.id);
                        }}
                        className="text-xs font-bold text-white bg-rose-500 hover:bg-rose-600 rounded-full px-2.5 py-1 transition-colors"
                      >
                        {t('feed.confirmDelete', 'Delete')}
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>

        {/* 2. post+ image */}
        <div className="space-y-3">
          {post.type === 'quote' ? (
            <blockquote className="border-l-4 border-brand-accent pl-4 py-1 space-y-2 min-w-0">
              {post.content && (
                <p className="text-base sm:text-lg italic text-brand-text leading-relaxed break-words font-medium">
                  &ldquo;{post.content}&rdquo;
                </p>
              )}
              {post.quoteAttribution && (
                <footer className="text-xs font-semibold text-brand-muted truncate">
                  — {post.quoteAttribution}
                </footer>
              )}
            </blockquote>
          ) : (
            post.content && (
              <p className="text-sm sm:text-base text-brand-text leading-relaxed break-words font-normal">
                {post.content}
              </p>
            )
          )}

          {/* composer already blocks unsafe schemes, but this href is rendered
              from stored post data so it gets its own check too — a javascript:
              URI here would run in the clicking user's session */}
          {post.type === 'link' && post.linkUrl && isSafeUrl(post.linkUrl) && (
            <a
              href={post.linkUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 min-w-0 rounded-xl border border-brand-muted/20 bg-brand-surface/40 px-3 py-2.5 text-sky-600 hover:bg-brand-surface/70 transition-colors"
            >
              <span className="shrink-0">🔗</span>
              <span className="text-sm font-semibold truncate min-w-0">
                {post.linkUrl}
              </span>
            </a>
          )}

          {post.imageUrl && (
            //photo tiles span 2 columns on desktop, object-cover cut tall images to a wide strip. flex centers the
            //image at its own aspect ratio instead: wide ones still fill the width (max-w-full), tall ones stop at
            //max-h and shrink their width to match, the border hugs the picture so no grey bars on the sides
            <div className="flex justify-center min-w-0">
              <img
                src={post.imageUrl}
                alt={t('feed.attachmentAlt', 'Post attachment')}
                onLoad={(e) => {
                  const img = e.currentTarget;
                  onImageSize?.(post.id, img.naturalWidth, img.naturalHeight);
                }}
                className="block w-auto h-auto max-w-full max-h-[600px] rounded-2xl border border-brand-muted/15 bg-brand-surface/30"
                loading="lazy"
              />
            </div>
          )}
        </div>

        {/* 3. action bar and hashtags */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 mt-3 border-t border-brand-muted/15 text-xs font-semibold text-brand-muted">
          {/* flex-wrap + min-w-0: in a narrow 2-column tile on phones the 3 buttons dont fit on one line,
              without these they pushed past the card edge and made the whole page scroll sideways */}
          <div className="flex flex-wrap items-center gap-1 sm:gap-2 min-w-0">
            <button
              onClick={() => onToggleLike(post.id)}
              className={`flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1.5 rounded-xl transition-all ${
                post.isLiked
                  ? 'text-rose-500 bg-rose-500/10 font-bold'
                  : 'hover:text-brand-text hover:bg-brand-surface/50'
              }`}
            >
              <HeartIcon className="w-4 h-4" filled={post.isLiked} />
              <span>{post.likesCount}</span>
            </button>

            <button
              onClick={() => setShowComments(!showComments)}
              className={`flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1.5 rounded-xl transition-all ${
                showComments
                  ? 'text-brand-text bg-brand-surface/60 font-bold'
                  : 'hover:text-brand-text hover:bg-brand-surface/50'
              }`}
            >
              <CommentIcon className="w-4 h-4" />
              <span>{post.commentsCount}</span>
            </button>

            <button
              onClick={() => onReblogPost?.(post.id)}
              className={`flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1.5 rounded-xl transition-all ${
                post.isReblogged
                  ? 'text-emerald-500 bg-emerald-500/10 font-bold'
                  : 'text-brand-muted hover:text-brand-text hover:bg-brand-surface/50'
              }`}
              title={t('feed.reblogPost', 'Reblog post')}
            >
              <RepeatIcon className="w-4 h-4" />
              <span>{post.reblogsCount || 0}</span>
            </button>
          </div>

          {post.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 items-center max-w-full overflow-hidden">
              {post.tags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => onTagClick?.(tag)}
                  className="hover:opacity-80 transition-opacity focus:outline-none"
                >
                  <Badge
                    variant="secondary"
                    className="max-w-[160px] truncate cursor-pointer"
                  >
                    {tag}
                  </Badge>
                </button>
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
              className="pt-1"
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