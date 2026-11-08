import React, { useState, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Avatar } from '../ui/Avatar';
import { Button } from '../ui/Button';
import { Spinner } from '../ui/Spinner';
import type { Comment, PostAuthor } from '../../types/post';
import { formatRelativeTime } from '../../utils/time';

interface CommentSectionProps {
  comments: Comment[] | null; //null = still loading
  currentUser: PostAuthor;
  onAddComment: (content: string) => Promise<void>;
  onDeleteComment: (commentId: string) => void;
}

export const CommentSection: React.FC<CommentSectionProps> = ({
  comments,
  currentUser,
  onAddComment,
  onDeleteComment,
}) => {
  const { t, i18n } = useTranslation();
  const [newComment, setNewComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const isValid = newComment.trim().length > 0 && newComment.length <= 200 && !isSubmitting;

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setNewComment(e.target.value);

    if (textareaRef.current) {
      //reset to auto first so scrollHeight reflects the new content instead
      //of the previously-set fixed height; 120px is the spec'd max before
      //it switches to internal scrolling (see max-h-[120px] on the element)
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(
        textareaRef.current.scrollHeight,
        120
      )}px`;
    }
  };

  //draft only cleared once the api saved it, on failure the toast shows and the text stays
  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!isValid) return;

    setIsSubmitting(true);
    try {
      await onAddComment(newComment.trim());
      setNewComment('');
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    } catch {
      //already reported by useFeed
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="pt-4 border-t border-brand-muted/15 space-y-4">
      <form onSubmit={handleSubmit} className="flex gap-3 items-start">
        <Avatar
          src={currentUser.avatar}
          alt={currentUser.name}
          size="sm"
          isOnline={currentUser.isOnline}
          className="mt-1"
        />
        <div className="flex-1 flex gap-2 items-end bg-brand-surface/50 rounded-xl p-2.5 border border-brand-muted/20 focus-within:border-brand-accent/50 transition-colors min-w-0">
          <textarea
            ref={textareaRef}
            rows={1}
            value={newComment}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder={t('feed.writeComment', 'Write a comment...')}
            className="flex-1 min-w-0 bg-transparent text-xs text-brand-text placeholder:text-brand-muted focus:outline-none resize-none leading-relaxed max-h-[120px] overflow-y-auto"
            maxLength={200}
          />
          <Button
            type="submit"
            variant="primary"
            size="sm"
            disabled={!isValid}
            className="shrink-0 whitespace-nowrap !py-1 !px-3.5 text-xs"
          >
            {t('feed.reply', 'Reply')}
          </Button>
        </div>
      </form>

      <div className="space-y-2.5">
        <AnimatePresence initial={false}>
          {comments?.map((comment) => (
            <motion.div
              key={comment.id}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.15 }}
              className="flex gap-3 items-start text-xs bg-brand-surface/30 p-3 rounded-xl border border-brand-muted/10"
            >
              <Link to={`/profile/${comment.author.username}`} className="shrink-0 rounded-full hover:opacity-90 transition-opacity">
                <Avatar
                  src={comment.author.avatar}
                  alt={comment.author.name}
                  size="sm"
                  isOnline={comment.author.isOnline}
                />
              </Link>
              <div className="flex-1 min-w-0 space-y-0.5">
                {/* min-w-0 on the name + shrink-0 on the time, else "3 minutes ago" wrapped onto 3 lines in narrow cards */}
                <div className="flex items-center justify-between gap-2 min-w-0">
                  <Link
                    to={`/profile/${comment.author.username}`}
                    className="font-bold text-brand-text truncate min-w-0 hover:underline"
                  >
                    {comment.author.name}{' '}
                    <span className="font-normal text-brand-muted text-[10px]">
                      @{comment.author.username}
                    </span>
                  </Link>
                  <span className="text-[10px] text-brand-muted/70 shrink-0 whitespace-nowrap">
                    {formatRelativeTime(comment.createdAt, i18n.language)}
                  </span>
                </div>
                <p className="text-brand-text/90 leading-relaxed break-words font-medium whitespace-pre-wrap">
                  {comment.content}
                </p>
              </div>

              {currentUser.id === comment.author.id && (
                <button
                  onClick={() => onDeleteComment(comment.id)}
                  className="shrink-0 text-brand-muted hover:text-rose-500 text-[10px] font-bold p-1 transition-colors"
                  title={t('feed.deleteComment', 'Delete comment')}
                >
                  ✕
                </button>
              )}
            </motion.div>
          ))}
        </AnimatePresence>

        {comments === null && (
          <div className="flex justify-center py-1">
            <Spinner size="sm" />
          </div>
        )}

        {comments?.length === 0 && (
          <p className="text-xs text-brand-muted text-center py-1 italic">
            {t('feed.noComments', 'No comments yet. Be the first to reply!')}
          </p>
        )}
      </div>
    </div>
  );
};