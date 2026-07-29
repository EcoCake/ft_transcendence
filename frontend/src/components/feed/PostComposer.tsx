import React, { useState } from 'react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Avatar } from '../ui/Avatar';
import { Badge } from '../ui/Badge';
import { TextArea } from '../ui/TextArea';
import type { PostAuthor } from '../../types/post';

interface PostComposerProps {
  currentUser: PostAuthor;
  onPostCreate: (content: string, tags: string[]) => void;
  maxLength?: number;
}

export const PostComposer: React.FC<PostComposerProps> = ({
  currentUser,
  onPostCreate,
  maxLength = 500, // Expanded limit to 500
}) => {
  const [content, setContent] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>(['#ft_transcendence']);

  const remainingChars = maxLength - content.length;
  const isValid = content.trim().length > 0;
  const isMaxTags = tags.length >= 5;

  const handleAddTag = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (isMaxTags) return;

      let formatted = tagInput.trim();
      if (!formatted) return;

      if (!formatted.startsWith('#')) formatted = `#${formatted}`;

      // trim tags to 24 characters max (1 hashtag + 23 chars)
      if (formatted.length > 24) {
        formatted = formatted.slice(0, 24);
      }

      if (!tags.includes(formatted)) {
        setTags([...tags, formatted]);
      }
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((t) => t !== tagToRemove));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid) return;

    onPostCreate(content.trim(), tags);
    setContent('');
  };

  return (
    <Card className="p-6 space-y-5">
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="flex gap-4 items-start">
          <Avatar alt={currentUser.name} size="md" />
          <div className="flex-1 space-y-3 min-w-0">
            <TextArea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="What's poppin girlypop?"
              rows={3}
              maxLength={maxLength} // enforces hard stop at 500 chars
            />

            {tags.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {tags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => handleRemoveTag(tag)}
                    className="group focus:outline-none max-w-[160px]"
                    title="Click to remove tag"
                  >
                    <Badge
                      variant="primary"
                      className="group-hover:opacity-75 transition-opacity max-w-full inline-flex items-center gap-1"
                    >
                      <span className="truncate">{tag}</span>
                      <span className="text-[10px] shrink-0">✕</span>
                    </Badge>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-brand-muted/15 pt-4">
          <div className="flex items-center gap-2 flex-1 max-w-xs">
            <span
              className={`text-xs font-bold ${
                isMaxTags ? 'text-brand-muted/40' : 'text-brand-muted'
              }`}
            >
              #
            </span>
            <input
              type="text"
              value={tagInput}
              disabled={isMaxTags}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={handleAddTag}
              placeholder={
                isMaxTags ? 'Max 5 tags reached' : 'Add tag (press Enter)'
              }
              maxLength={24}
              className="bg-transparent text-xs text-brand-text placeholder:text-brand-muted/60 focus:outline-none w-full disabled:opacity-50 disabled:cursor-not-allowed"
            />
          </div>

          <div className="flex items-center gap-4">
            <span
              className={`text-xs font-mono ${
                remainingChars <= 30
                  ? 'text-amber-500 font-bold'
                  : 'text-brand-muted'
              }`}
            >
              {remainingChars}
            </span>

            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={!isValid}
            >
              Post
            </Button>
          </div>
        </div>
      </form>
    </Card>
  );
};