import React, { useState, useRef, useEffect } from 'react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { PostCard } from '../feed/PostCard';
import type { Post, PostAuthor } from '../../types/post';

interface UserProfileProps {
  currentUser: PostAuthor;
  userPosts: Post[];
  onDeletePost: (postId: string) => void;
  onToggleLike: (postId: string) => void;
  onAddComment: (postId: string, content: string) => void;
  onDeleteComment: (postId: string, commentId: string) => void;
  onReblogPost?: (postId: string) => void;
  onTagClick?: (tag: string) => void;
}

export const UserProfile: React.FC<UserProfileProps> = ({
  currentUser,
  userPosts,
  onDeletePost,
  onToggleLike,
  onAddComment,
  onDeleteComment,
  onReblogPost,
  onTagClick,
}) => {
  // img states
  const [bannerUrl, setBannerUrl] = useState<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  // bio states (empty on default)
  const [bio, setBio] = useState('');
  const [isEditingBio, setIsEditingBio] = useState(false);
  const [tempBio, setTempBio] = useState(bio);

  // file input refs
  const bannerInputRef = useRef<HTMLInputElement>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  // revoke on replacement and on unmount, each url tracked independently
  // so replacing one doesn't revoke the other's still-displayed blob url
  useEffect(() => {
    return () => {
      if (bannerUrl) URL.revokeObjectURL(bannerUrl);
    };
  }, [bannerUrl]);

  useEffect(() => {
    return () => {
      if (avatarUrl) URL.revokeObjectURL(avatarUrl);
    };
  }, [avatarUrl]);

  // img uploasd handler
  const handleBannerUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
      setBannerUrl(URL.createObjectURL(file));
    }
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
      setAvatarUrl(URL.createObjectURL(file));
    }
  };

  // bio handler
  const handleSaveBio = () => {
    setBio(tempBio.trim());
    setIsEditingBio(false);
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      {/* header card) */}
      <Card className="overflow-hidden p-0 border border-brand-muted/20">
        
        {/* banner*/}
        <div className="relative h-48 sm:h-56 w-full bg-brand-accent/20 group overflow-hidden">
          {bannerUrl ? (
            <img
              src={bannerUrl}
              alt="Profile banner"
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-xs text-brand-muted font-medium">
              Hover to add banner
            </div>
          )}

          {/* translucent overlay */}
          <button
            type="button"
            onClick={() => bannerInputRef.current?.click()}
            className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer backdrop-blur-[2px]"
            title="Upload banner photo"
          >
            <div className="w-11 h-11 rounded-full bg-white/20 text-white text-2xl font-light flex items-center justify-center border border-white/40 shadow-lg hover:scale-110 transition-transform">
              +
            </div>
          </button>

          <input
            ref={bannerInputRef}
            type="file"
            accept="image/*"
            onChange={handleBannerUpload}
            className="hidden"
          />
        </div>

        {/* pfp section */}
        <div className="relative flex justify-center -mt-16 sm:-mt-20 z-10">
          <div className="relative group w-32 h-32 sm:w-36 sm:h-36 rounded-full border-4 border-brand-surface bg-brand-surface overflow-hidden shadow-xl">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={currentUser.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-brand-accent/20 flex items-center justify-center text-3xl font-bold text-brand-accent">
                {currentUser.name.charAt(0).toUpperCase()}
              </div>
            )}

            {/* translucent plus overlay on hover*/}
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer backdrop-blur-[2px]"
              title="Upload profile picture"
            >
              <div className="w-9 h-9 rounded-full bg-white/20 text-white text-xl font-light flex items-center justify-center border border-white/40 shadow-lg hover:scale-110 transition-transform">
                +
              </div>
            </button>

            <input
              ref={avatarInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarUpload}
              className="hidden"
            />
          </div>
        </div>

        {/* user meta and bio info */}
        <div className="text-center px-6 pt-3 pb-6 space-y-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-brand-text">
              {currentUser.name}
            </h1>
            <p className="text-xs sm:text-sm text-brand-muted">
              @{currentUser.username}
            </p>
          </div>

          {/* Bio Display or Editor */}
          <div className="pt-1">
            {isEditingBio ? (
              <div className="max-w-md mx-auto space-y-2">
                <textarea
                  value={tempBio}
                  onChange={(e) => setTempBio(e.target.value)}
                  maxLength={160}
                  rows={3}
                  className="w-full p-3 rounded-xl border border-brand-muted/30 bg-brand-surface/80 text-xs sm:text-sm text-brand-text focus:outline-none focus:border-brand-accent resize-none text-center"
                  placeholder="Click here to add a Bio."
                  autoFocus
                />
                <div className="flex justify-center gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setTempBio(bio);
                      setIsEditingBio(false);
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={handleSaveBio}
                  >
                    Save
                  </Button>
                </div>
              </div>
            ) : (
              <div className="max-w-md mx-auto">
                <button
                  type="button"
                  onClick={() => {
                    setTempBio(bio);
                    setIsEditingBio(true);
                  }}
                  className="text-xs sm:text-sm text-brand-muted hover:text-brand-text italic leading-relaxed transition-colors focus:outline-none"
                >
                  {bio ? `"${bio}"` : 'Click here to add a Bio.'}
                </button>
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* user posts feed */}
      <div className="space-y-4">
        <h2 className="text-sm font-bold text-brand-muted uppercase tracking-wider px-1">
          Posts ({userPosts.length})
        </h2>

        {userPosts.length === 0 ? (
          <Card className="p-8 text-center text-brand-muted text-xs sm:text-sm">
            No posts created yet!
          </Card>
        ) : (
          userPosts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              currentUser={currentUser}
              onDeletePost={onDeletePost}
              onToggleLike={onToggleLike}
              onAddComment={onAddComment}
              onDeleteComment={onDeleteComment}
              onReblogPost={onReblogPost}
              onTagClick={onTagClick}
            />
          ))
        )}
      </div>
    </div>
  );
};