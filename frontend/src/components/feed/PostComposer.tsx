import React, { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Avatar } from '../ui/Avatar';
import { Badge } from '../ui/Badge';
import { TextArea } from '../ui/TextArea';
import { Input } from '../ui/Input';
import { parseHashtags } from '../../utils/hashtags';
import { isSafeUrl } from '../../utils/sanitize';
import type { PostAuthor, PostType, CreatePostHandler } from '../../types/post';
import { isValidImage } from '../../utils/upload';

interface PostComposerProps {
  currentUser: PostAuthor;
  onPostCreate: CreatePostHandler;
  maxLength?: number;
  postType?: PostType;
  bare?: boolean;
}

export const PostComposer: React.FC<PostComposerProps> = ({
  currentUser,
  onPostCreate,
  maxLength = 500,
  postType = 'text',
  bare = false,
}) => {
  const { t } = useTranslation();

  const [content, setContent] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null); //the real file to upload, imagePreview is only for showing it
  const [isDragging, setIsDragging] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [attribution, setAttribution] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fileError, setFileError] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  //picking "photo" from the FAB wheel should jump straight to the file
  //picker, only run once on mount so it doesn't refire on every rerender
  useEffect(() => {
    if (postType === 'photo') fileInputRef.current?.click();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const remainingChars = maxLength - content.length;
  const isMaxTags = tags.length >= 5;
  //isSafeUrl (not just non-empty) gates submission so javascript:/data: links
  //can't be posted — type="url" alone doesn't reject those schemes
  const isValid =
    postType === 'link'
      ? isSafeUrl(linkUrl)
      : content.trim().length > 0 || imagePreview !== null;

  //an image turns the post into a photo post, so link/quote posts cant take one
  //(it would silently drop their link/attribution)
  const canAttachImage = postType === 'text' || postType === 'photo';

  const processFile = (file: File) => {
    if (!canAttachImage) return;
    //drag and drop skips the pickers accept list, so check the type here too
    if (!isValidImage(file)) {
      setFileError(true);
      return;
    }
    setFileError(false);
    if (imagePreview) URL.revokeObjectURL(imagePreview); //if picked 2nd image: free the 1st preview
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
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
    setImageFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault(); //still needed so dropping a file doesnt make the browser open it
    if (canAttachImage) setIsDragging(true);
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid || isSubmitting) return;

    setIsSubmitting(true);
    try {
      await onPostCreate(content.trim(), tags, imageFile ?? undefined, postType, {
        linkUrl: linkUrl.trim() || undefined,
        quoteAttribution: attribution.trim() || undefined,
      });
    } catch {
      //useFeed already surfaces the error as a toast, just keep the draft
      return;
    } finally {
      setIsSubmitting(false);
    }

    //reset state
    setContent('');
    setTags([]);
    setTagInput('');
    if (imagePreview) URL.revokeObjectURL(imagePreview); //free the preview, the real image comes from server
    setImagePreview(null);
    setImageFile(null);
    setLinkUrl('');
    setAttribution('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  //bare skips the Card wrapper (bg/border/shadow) so we don't get a
  //card-inside-a-card look when this is rendered inside CreatePostModal
  const wrapperClassName = `${bare ? '' : 'p-6'} space-y-5 relative transition-colors ${
    isDragging ? 'border-brand-accent bg-brand-surface/80 ring-2 ring-brand-accent/30' : ''
  }`;

  const dragHandlers = {
    onDragOver: handleDragOver,
    onDragLeave: handleDragLeave,
    onDrop: handleDrop,
  };

  //same form markup either way, only the outer wrapper differs, so build
  //it once and swap the wrapper below instead of duplicating this block
  const body = (
    <>
      {isDragging && (
        <div className="absolute inset-0 bg-brand-surface/90 backdrop-blur-xs z-30 rounded-2xl flex items-center justify-center border-2 border-dashed border-brand-accent">
          <p className="text-sm font-bold text-brand-text flex items-center gap-2">
            <span>📷</span> {t('composer.dropImage', 'Drop image here to attach')}
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="flex gap-4 items-start">
          <Avatar src={currentUser.avatar} alt={currentUser.name} size="md" />
          <div className="flex-1 space-y-3 min-w-0">
            {postType === 'link' && (
              <Input
                type="url"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder={t('composer.linkUrlPlaceholder', 'https://example.com')}
                error={
                  linkUrl.trim().length > 0 && !isSafeUrl(linkUrl)
                    ? t('composer.linkUrlInvalid', 'Enter a valid http(s) link')
                    : undefined
                }
              />
            )}

            <TextArea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={
                postType === 'link'
                  ? t('composer.linkCaptionPlaceholder', 'Say something about this link (optional)')
                  : postType === 'quote'
                  ? t('composer.quotePlaceholder', 'Enter a quote...')
                  : t('composer.placeholder', "What's on your mind?")
              }
              rows={postType === 'quote' ? 4 : 3}
              maxLength={maxLength}
              className={postType === 'quote' ? 'italic' : ''}
            />

            {postType === 'quote' && (
              <Input
                value={attribution}
                onChange={(e) => setAttribution(e.target.value)}
                placeholder={t('composer.attributionPlaceholder', '— Attribution (optional)')}
              />
            )}

            {imagePreview && (
              <div className="relative inline-block max-w-full group">
                <img
                  src={imagePreview}
                  alt={t('composer.previewAlt', 'Attachment preview')}
                  className="max-h-56 w-auto rounded-xl border border-brand-muted/20 object-cover"
                />
                <button
                  type="button"
                  onClick={handleRemoveImage}
                  className="absolute top-2 right-2 bg-slate-900/80 hover:bg-rose-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold transition-colors shadow-md"
                  title={t('composer.removeImage', 'Remove image')}
                >
                  ✕
                </button>
              </div>
            )}

            {fileError && (
              <p className="text-xs text-rose-500">
                {t('composer.fileInvalid', 'Use a JPG, PNG, WEBP or GIF under 5 MB.')}
              </p>
            )}

            {tags.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {tags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => handleRemoveTag(tag)}
                    className="group focus:outline-none max-w-[160px]"
                    title={t('composer.removeTag', 'Click to remove tag')}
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

        <div className="flex items-center justify-between gap-3 border-t border-brand-muted/15 pt-4">
          <div className="flex items-center gap-3 flex-1 min-w-0 max-w-sm">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleFileChange}
              className="hidden"
            />

            {canAttachImage && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-brand-muted hover:text-brand-text p-1.5 rounded-lg hover:bg-brand-surface/60 transition-colors flex items-center gap-1 text-xs font-semibold shrink-0"
                title={t('composer.attachImage', 'Attach image')}
              >
                <span>🖼️</span>
                <span className="hidden sm:inline">
                  {t('composer.image', 'Image')}
                </span>
              </button>
            )}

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
                className="bg-transparent text-xs text-brand-text placeholder:text-brand-muted/60 focus:outline-none w-full min-w-0 text-ellipsis disabled:opacity-50 disabled:cursor-not-allowed"
              />
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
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
              disabled={!isValid || isSubmitting}
            >
              {t('composer.post', 'Post')}
            </Button>
          </div>
        </div>
      </form>
    </>
  );

  if (bare) {
    return (
      <div className={wrapperClassName} {...dragHandlers}>
        {body}
      </div>
    );
  }

  return (
    <Card className={wrapperClassName} {...dragHandlers}>
      {body}
    </Card>
  );
};