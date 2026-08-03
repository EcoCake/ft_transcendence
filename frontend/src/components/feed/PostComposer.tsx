import React, { useState, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Avatar } from '../ui/Avatar';
import { Badge } from '../ui/Badge';
import { TextArea } from '../ui/TextArea';
import { parseHashtags } from '../../utils/hashtags';
import type { PostAuthor } from '../../types/post';

interface PostComposerProps {
  currentUser: PostAuthor;
  onPostCreate: (content: string, tags: string[], imageUrl?: string) => void;
  maxLength?: number;
}

export const PostComposer: React.FC<PostComposerProps> = ({
  currentUser,
  onPostCreate,
  maxLength = 500,
}) => {
  const { t } = useTranslation();

  const [content, setContent] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const remainingChars = maxLength - content.length;
  const isMaxTags = tags.length >= 5;
  const isValid = content.trim().length > 0 || imagePreview !== null;

  const processFile = (file: File) => {
    if (!file.type.startsWith('image/')) return;
    const previewUrl = URL.createObjectURL(file);
    setImagePreview(previewUrl);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const handleRemoveImage = () => {
    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
    }
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  const handleAddTag = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (isMaxTags) return;

      const newWords = parseHashtags(tagInput, 24);

      if (newWords.length === 0) return;

      const updatedTags = [...tags];
      for (const tag of newWords) {
        if (updatedTags.length >= 5) break;
        if (!updatedTags.includes(tag)) {
          updatedTags.push(tag);
        }
      }

      setTags(updatedTags);
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((t) => t !== tagToRemove));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid) return;

    onPostCreate(content.trim(), tags, imagePreview || undefined);

    //reset state
    setContent('');
    setTags([]);
    setTagInput('');
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <Card
      className={`p-6 space-y-5 relative transition-colors ${
        isDragging
          ? 'border-brand-accent bg-brand-surface/80 ring-2 ring-brand-accent/30'
          : ''
      }`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {isDragging && (
        <div className="absolute inset-0 bg-brand-surface/90 backdrop-blur-xs z-30 rounded-2xl flex items-center justify-center border-2 border-dashed border-brand-accent">
          <p className="text-sm font-bold text-brand-text flex items-center gap-2">
            <span>📷</span> {t('composer.dropImage', 'Drop image here to attach')}
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="flex gap-4 items-start">
          <Avatar alt={currentUser.name} size="md" />
          <div className="flex-1 space-y-3 min-w-0">
            <TextArea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={t('composer.placeholder', "What's on your mind?")}
              rows={3}
              maxLength={maxLength}
            />

            {imagePreview && (
              <div className="relative inline-block max-w-full group">
                <img
                  src={imagePreview}
                  alt="Attachment preview"
                  className="max-h-56 w-auto rounded-xl border border-brand-muted/20 object-cover"
                />
                <button
                  type="button"
                  onClick={handleRemoveImage}
                  className="absolute top-2 right-2 bg-slate-900/80 hover:bg-rose-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold transition-colors shadow-md"
                  title="Remove image"
                >
                  ✕
                </button>
              </div>
            )}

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
          <div className="flex items-center gap-3 flex-1 max-w-sm">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="text-brand-muted hover:text-brand-text p-1.5 rounded-lg hover:bg-brand-surface/60 transition-colors flex items-center gap-1 text-xs font-semibold shrink-0"
              title="Attach image"
            >
              <span>🖼️</span>
              <span className="hidden sm:inline">
                {t('composer.image', 'Image')}
              </span>
            </button>

            <div className="flex items-center gap-1.5 flex-1 min-w-0">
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
                  isMaxTags
                    ? t('composer.maxTags', 'Max 5 tags reached')
                    : t('composer.addTag', 'Add tags (press Enter)')
                }
                maxLength={24}
                className="bg-transparent text-xs text-brand-text placeholder:text-brand-muted/60 focus:outline-none w-full disabled:opacity-50 disabled:cursor-not-allowed"
              />
            </div>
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
              {t('composer.post', 'Post')}
            </Button>
          </div>
        </div>
      </form>
    </Card>
  );
};