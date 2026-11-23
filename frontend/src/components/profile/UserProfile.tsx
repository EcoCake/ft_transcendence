import React, { useState, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { PostCard } from '../feed/PostCard';
import { RoleBadge } from '../ui/RoleBadge';
import { FollowListModal } from './FollowListModal';
import type { FollowTab } from './FollowListModal';
import type { FollowUser } from '../../types/follow';
import type { Post, PostAuthor } from '../../types/post';
import { isValidImage } from '../../utils/upload';

interface UserProfileProps {
  currentUser: PostAuthor;
  profileUser: PostAuthor;
  isOwnProfile: boolean;
  bio: string;
  onSaveBio: (bio: string) => Promise<void>;
  onUploadAvatar: (file: File) => Promise<void>;
  onUploadBanner: (file: File) => Promise<void>;
  banner?: string; //saved banner url
  userPosts: Post[];
  rebloggedPosts: Post[];
  followers: FollowUser[];
  following: FollowUser[];
  isFollowing: boolean;
  canFollow: boolean;
  isTogglingFollow: boolean;
  followError: string | null;
  onToggleFollow: () => void;
  onRemoveFollower: (id: string) => Promise<void>;
  onMessage?: () => void; //opens a chat window with this user
  onDeletePost: (postId: string) => void;
  onToggleLike: (postId: string) => void;
  onLoadComments: (postId: string) => void;
  onAddComment: (postId: string, content: string) => Promise<void>;
  onDeleteComment: (postId: string, commentId: string) => void;
  onReblogPost?: (postId: string) => void;
  onTagClick?: (tag: string) => void;
  profileMenu?: React.ReactNode; //the 3 dots (block + mod/admin tools), only on other peoples profiles
  menuError?: string | null; //a block/role/delete from that menu failed
}

export const UserProfile: React.FC<UserProfileProps> = ({
  currentUser,
  profileUser,
  isOwnProfile,
  bio,
  onSaveBio,
  onUploadAvatar,
  onUploadBanner,
  banner,
  userPosts,
  rebloggedPosts,
  followers,
  following,
  isFollowing,
  canFollow,
  isTogglingFollow,
  followError,
  onToggleFollow,
  onRemoveFollower,
  onMessage,
  onDeletePost,
  onToggleLike,
  onLoadComments,
  onAddComment,
  onDeleteComment,
  onReblogPost,
  onTagClick,
  profileMenu,
  menuError,
}) => {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<'posts' | 'reblogs'>('posts');
  const [followList, setFollowList] = useState<FollowTab | null>(null); //which list the modal shows, null = closed
  const followersCount = followers.length;
  const followingCount = following.length;
  const visiblePosts = activeTab === 'posts' ? userPosts : rebloggedPosts;

  // upload states
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // bio states, saved bio comes from the backend via props
  const [isEditingBio, setIsEditingBio] = useState(false);
  const [tempBio, setTempBio] = useState(bio);
  const [isSavingBio, setIsSavingBio] = useState(false);
  const [bioError, setBioError] = useState<string | null>(null);

  // file input refs
  const bannerInputRef = useRef<HTMLInputElement>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);


  //sends the picked file to the page (which uploads it), the new picture then comes back through the props
  const handleUpload = async (
    e: React.ChangeEvent<HTMLInputElement>, //file was picked event, fired from onChange
    upload: (file: File) => Promise<void>,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = ''; //empty the picker so choosing the same file again still works
    if (!file) return;
    if (!isValidImage(file)) {
      setUploadError(t('profile.uploadError', 'Could not upload the image. Use a JPG, PNG, WEBP or GIF under 5 MB.'));
      return;
    }

    setIsUploading(true);
    setUploadError(null);
    try {
      await upload(file);
    } catch {
      setUploadError(t('profile.uploadError', 'Could not upload the image. Use a JPG, PNG, WEBP or GIF under 5 MB.'));
    } finally {
      setIsUploading(false);
    }
  };


  // bio handler
  const handleSaveBio = async () => {
    setIsSavingBio(true);
    setBioError(null);
    try {
      await onSaveBio(tempBio.trim());
      setIsEditingBio(false);
    } catch (err) {
      setBioError(err instanceof Error ? err.message : t('profile.bioSaveError', 'Could not save bio'));
    } finally {
      setIsSavingBio(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      {/* header card) */}
      {/* no overflow-hidden on the card (the banner rounds its own corners), else the 3 dots menu got cut off */}
      <Card className="p-0 border border-brand-muted/20">
        {/* 3 dots in the banners top right corner. a sibling over the banner, not inside it:
            the banner is overflow-hidden (rounds the image) and would cut the open menu off */}
        {profileMenu && <div className="absolute right-3 top-3 z-20">{profileMenu}</div>}

        
        {/* banner*/}
        <div className="relative h-48 sm:h-56 w-full bg-brand-accent/20 group overflow-hidden rounded-t-2xl">
          {banner ? (
            <img
              src={banner}
              alt={t('profile.bannerAlt', 'Profile banner')}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-xs text-brand-muted font-medium">
              {isOwnProfile && t('profile.addBanner', 'Hover to add banner')}
            </div>
          )}

          {/* translucent overlay */}
          {isOwnProfile && (
            <button
              type="button"
              onClick={() => bannerInputRef.current?.click()}
              disabled={isUploading}
              className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer backdrop-blur-[2px]"
              title={t('profile.uploadBanner', 'Upload banner photo')}
            >
              <div className="w-11 h-11 rounded-full bg-white/20 text-white text-2xl font-light flex items-center justify-center border border-white/40 shadow-lg hover:scale-110 transition-transform">
                +
              </div>
            </button>
          )}

          <input
            ref={bannerInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={(e) => handleUpload(e, onUploadBanner)}
            className="hidden"
          />
        </div>

        {/* pfp section */}
        <div className="relative flex justify-center -mt-16 sm:-mt-20 z-10">
          <div className="relative group w-32 h-32 sm:w-36 sm:h-36 rounded-full border-4 border-brand-surface bg-brand-surface overflow-hidden shadow-xl">
            {profileUser.avatar ? (
              <img
                src={profileUser.avatar}
                alt={profileUser.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-brand-accent/20 flex items-center justify-center text-3xl font-bold text-brand-accent">
                {profileUser.name.charAt(0).toUpperCase()}
              </div>
            )}

            {/* translucent plus overlay on hover*/}
            {isOwnProfile && (
              <button
                type="button"
                onClick={() => avatarInputRef.current?.click()}
                disabled={isUploading}
                className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer backdrop-blur-[2px]"
                title={t('profile.uploadAvatar', 'Upload profile picture')}
              >
                <div className="w-9 h-9 rounded-full bg-white/20 text-white text-xl font-light flex items-center justify-center border border-white/40 shadow-lg hover:scale-110 transition-transform">
                  +
                </div>
              </button>
            )}

            <input
              ref={avatarInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={(e) => handleUpload(e, onUploadAvatar)}
              className="hidden"
            />
          </div>
        </div>

        {/* user meta and bio info */}
        <div className="text-center px-6 pt-3 pb-6 space-y-3">
          {isUploading && (
            <p className="text-xs font-semibold text-brand-muted" role="status">
              {t('profile.uploading', 'Uploading…')}
            </p>
          )}
          {uploadError && (
            <p className="text-xs font-semibold text-danger break-words" role="alert">
              {uploadError}
            </p>
          )}

          <div>
            <h1 className="flex items-center justify-center gap-1.5 min-w-0 text-xl sm:text-2xl font-bold text-brand-text">
              <span className="truncate min-w-0">{profileUser.name}</span>
              <RoleBadge role={profileUser.role} className="w-5 h-5" />
            </h1>
            <p className="text-xs sm:text-sm text-brand-muted">
              @{profileUser.username}
            </p>
          </div>

          {/* follow counts + follow button */}
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs sm:text-sm text-brand-muted">
            {/* the counts open the actual lists */}
            <button
              type="button"
              onClick={() => setFollowList('followers')}
              className="rounded-lg px-1 -mx-1 hover:text-brand-text hover:underline transition-colors"
            >
              <span className="font-bold text-brand-text">{followersCount}</span>{' '}
              {t('profile.followers', 'followers', { count: followersCount })}
            </button>
            <button
              type="button"
              onClick={() => setFollowList('following')}
              className="rounded-lg px-1 -mx-1 hover:text-brand-text hover:underline transition-colors"
            >
              <span className="font-bold text-brand-text">{followingCount}</span>{' '}
              {t('profile.following', 'following', { count: followingCount })}
            </button>
            {!isOwnProfile && canFollow && (
              <Button
                type="button"
                variant={isFollowing ? 'secondary' : 'primary'}
                size="sm"
                onClick={onToggleFollow}
                disabled={isTogglingFollow}
                className="shrink-0 whitespace-nowrap !py-1.5"
              >
                {isFollowing ? t('profile.unfollow', 'Unfollow') : t('profile.follow', 'Follow')}
              </Button>
            )}
            {!isOwnProfile && canFollow && onMessage && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onMessage}
                className="shrink-0 whitespace-nowrap !py-1.5"
              >
                {t('profile.message', 'Message')}
              </Button>
            )}
          </div>
          {followError && (
            <p className="text-xs font-semibold text-danger break-words">{followError}</p>
          )}
          {menuError && (
            <p className="text-xs font-semibold text-danger break-words" role="alert">{menuError}</p>
          )}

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
                  placeholder={t('profile.addBio', 'Click here to add a Bio.')}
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
                    {t('settings.cancel', 'Cancel')}
                  </Button>
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={handleSaveBio}
                    disabled={isSavingBio}
                  >
                    {t('quickActions.save', 'Save')}
                  </Button>
                </div>
                {bioError && (
                  <p className="text-xs font-semibold text-danger break-words">{bioError}</p>
                )}
              </div>
            ) : isOwnProfile ? (
              <div className="max-w-md mx-auto">
                {/* overflow-wrap:anywhere (not break-words) because a button sizes to its
                    content, so break-word never kicks in for one long unbroken word (#13).
                    pre-line keeps the newlines typed into the bio textarea */}
                <button
                  type="button"
                  onClick={() => {
                    setTempBio(bio);
                    setIsEditingBio(true);
                  }}
                  className="w-full text-xs sm:text-sm text-brand-muted hover:text-brand-text italic leading-relaxed transition-colors focus:outline-none [overflow-wrap:anywhere] whitespace-pre-line"
                >
                  {bio ? `"${bio}"` : t('profile.addBio', 'Click here to add a Bio.')}
                </button>
              </div>
            ) : (
              bio && (
                <p className="max-w-md mx-auto text-xs sm:text-sm text-brand-muted italic leading-relaxed [overflow-wrap:anywhere] whitespace-pre-line">
                  "{bio}"
                </p>
              )
            )}
          </div>
        </div>
      </Card>

      {/* posts / reblogs tabs */}
      <div className="space-y-4">
        <div className="flex items-center gap-1 px-1" role="tablist">
          {(['posts', 'reblogs'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={activeTab === tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-bold uppercase tracking-wider transition-colors ${
                activeTab === tab
                  ? 'bg-brand-accent/15 text-brand-accent'
                  : 'text-brand-muted hover:text-brand-text'
              }`}
            >
              {tab === 'posts'
                ? t('profile.postsTab', 'Posts ({{count}})', { count: userPosts.length })
                : t('profile.reblogsTab', 'Reblogs ({{count}})', { count: rebloggedPosts.length })}
            </button>
          ))}
        </div>

        {visiblePosts.length === 0 ? (
          <Card className="p-8 text-center text-brand-muted text-xs sm:text-sm">
            {activeTab === 'posts'
              ? t('profile.noPosts', 'No posts created yet!')
              : t('profile.noReblogs', 'No reblogs yet!')}
          </Card>
        ) : (
          visiblePosts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              currentUser={currentUser}
              onDeletePost={onDeletePost}
              onToggleLike={onToggleLike}
              onLoadComments={onLoadComments}
              onAddComment={onAddComment}
              onDeleteComment={onDeleteComment}
              onReblogPost={onReblogPost}
              onTagClick={onTagClick}
            />
          ))
        )}
      </div>
      <FollowListModal
        tab={followList}
        onTabChange={setFollowList}
        onClose={() => setFollowList(null)}
        followers={followers}
        following={following}
        onRemoveFollower={isOwnProfile ? onRemoveFollower : undefined}
      />
    </div>
  );
};