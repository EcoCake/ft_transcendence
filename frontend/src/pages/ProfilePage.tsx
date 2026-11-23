import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams, useOutletContext, useNavigate } from 'react-router-dom';
import { UserProfile } from '../components/profile/UserProfile';
import { ProfileMenu } from '../components/profile/ProfileMenu';
import { EditUserModal } from '../components/profile/EditUserModal';
import { useAuth } from '../hooks/useAuth';
import { useProfile } from '../hooks/useProfile';
import type { useFeed } from '../hooks/useFeed';
import type { PostAuthor } from '../types/post';
import { usePublicProfile } from '../hooks/usePublicProfile';
import { useModeration } from '../hooks/useModeration';
import type { UserRole } from '../types/user';
import { useChat } from '../hooks/useChat';
import { api } from '../lib/api';

type FeedState = ReturnType<typeof useFeed>;

interface ProfileContentProps {
  feed: FeedState;
  profileUser: PostAuthor;
  isOwnProfile: boolean;
  profileBio: string;
  profileBanner?: string;
  onRoleChanged: (userId: string, role: UserRole) => void;
  onProfileChanged: (userId: string, name: string, bio: string | null) => void;
}

//keyed by username in ProfilePage so switching profiles remounts this and
//useProfile starts clean instead of briefly showing the previous persons data
const ProfileContent: React.FC<ProfileContentProps> = ({ feed, profileUser, isOwnProfile, profileBio, profileBanner, onRoleChanged, onProfileChanged }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, updateProfile, refreshUser } = useAuth();
  const moderation = useModeration(profileUser.id);

  const { openChatWithUser, blockedIds, setBlocked } = useChat();
  const isBlocked = blockedIds.has(profileUser.id);
  const [blockError, setBlockError] = useState<string | null>(null);
  const [isBlocking, setIsBlocking] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  //fetch this persons posts + reblogs once the profile is known (id is empty while it loads)
  const { loadProfilePosts } = feed;
  useEffect(() => {
    if (profileUser.id) void loadProfilePosts(profileUser.id);
  }, [profileUser.id, loadProfilePosts]);

  //admin edit, the modal shows the error itself so this just rethrows. badge/name update right away
  //(the socket echo does the same for everyone else)
  const handleSaveProfile = async (displayName: string, bio: string) => {
    await moderation.updateProfile(displayName, bio);
    onProfileChanged(profileUser.id, displayName || profileUser.name, bio || null);
    feed.notify(t('admin.profileSaved', "Saved @{{username}}'s profile", { username: profileUser.username }));
  };

  const handleToggleBlock = async () => {
    setIsBlocking(true);
    setBlockError(null);
    try {
      await setBlocked(profileUser.id, !isBlocked);
      feed.notify(
        isBlocked
          ? t('chat.unblockedToast', 'You unblocked @{{username}}', { username: profileUser.username })
          : t('chat.blockedToast', 'You blocked @{{username}}', { username: profileUser.username })
      );
    } catch (err) {
      setBlockError(err instanceof Error ? err.message : t('common.genericError', 'Something went wrong'));
    } finally {
      setIsBlocking(false);
    }
  };

  //failures show under the name (menuError), only success gets the toast
  const handleChangeRole = async (role: UserRole) => {
    try {
      await moderation.changeRole(role);
      onRoleChanged(profileUser.id, role); //dont wait for the socket echo to update the badge
      const messages: Record<UserRole, string> = {
        admin: t('roles.nowAdmin', '@{{username}} is now an admin', { username: profileUser.username }),
        mod: t('roles.nowMod', '@{{username}} is now a moderator', { username: profileUser.username }),
        user: t('roles.nowUser', '@{{username}} is a regular user again', { username: profileUser.username }),
      };
      feed.notify(messages[role]);
    } catch {
      //shown under the name
    }
  };

  const handleDeleteUser = async () => {
    try {
      await moderation.deleteUser();
      feed.notify(t('roles.userDeleted', '@{{username}} was deleted', { username: profileUser.username }));
      navigate('/feed', { replace: true });
    } catch {
      //shown under the name
    }
  };
  const profile = useProfile(profileUser.id);

  //failures already show under the button (followError), only success gets the toast
  const handleToggleFollow = async () => {
    const nowFollowing = await profile.toggleFollow();
    if (nowFollowing === null) return;
    feed.notify(
      nowFollowing
        ? t('profile.followedToast', 'You followed @{{username}}', { username: profileUser.username })
        : t('profile.unfollowedToast', 'You no longer follow @{{username}}', { username: profileUser.username })
    );
  };

  //sends the picked image to the backend, then reloads our user so the new picture shows everywhere
  const uploadImage = async (kind: 'avatar' | 'banner', file: File) => {
    const box = new FormData();
    box.append('file', file); //"file" = the name the backend reads, FileInterceptor('file')
    await api.post(`/auth/me/${kind}`, box);
    await refreshUser();
  };

  const userPosts = feed.posts.filter((p) => p.author.id === profileUser.id);
  //own reblogs come straight from the feed state so reblogging from the feed
  //shows up here immediately, other users go by what the api returned
  const rebloggedPosts = isOwnProfile
    ? feed.posts.filter((p) => p.isReblogged)
    : feed.posts.filter((p) => profile.rebloggedPostIds.has(p.id));

  return (
    <>
      {isEditing && (
        <EditUserModal
          username={profileUser.username}
          initialName={profileUser.name === profileUser.username ? '' : profileUser.name}
          initialBio={profileBio}
          onClose={() => setIsEditing(false)}
          onSave={handleSaveProfile}
        />
      )}
      <UserProfile
        currentUser={feed.currentUser}
        profileUser={profileUser}
        isOwnProfile={isOwnProfile}
        bio={isOwnProfile ? user?.bio ?? '' : profileBio}
        onSaveBio={(bio) => updateProfile({ bio })}
        onUploadAvatar={(file) => uploadImage('avatar', file)}
        onUploadBanner={(file) => uploadImage('banner', file)}
        banner={isOwnProfile ? user?.bannerUrl ?? undefined : profileBanner}
        userPosts={userPosts}
        rebloggedPosts={rebloggedPosts}
        followers={profile.followers}
        following={profile.following}
        isFollowing={profile.isFollowing}
        canFollow={Boolean(profileUser.id)}
        isTogglingFollow={profile.isTogglingFollow}
        followError={profile.error}
        onToggleFollow={() => void handleToggleFollow()}
        onRemoveFollower={profile.removeFollower}
        onMessage={() => void openChatWithUser(profileUser.id)}
        onDeletePost={feed.deletePost}
        onToggleLike={feed.toggleLike}
        onReblogPost={feed.reblogPost}
        onLoadComments={feed.loadComments}
        onAddComment={feed.addComment}
        onDeleteComment={feed.deleteComment}
        onTagClick={feed.handleTagClick}
        menuError={moderation.error ?? blockError}
        profileMenu={
          !isOwnProfile && profileUser.id ? (
            <ProfileMenu
              actorRole={feed.currentUser.role}
              targetRole={profileUser.role}
              targetUsername={profileUser.username}
              isBlocked={isBlocked}
              isPending={moderation.isPending || isBlocking}
              onToggleBlock={() => void handleToggleBlock()}
              onEditProfile={() => setIsEditing(true)}
              onChangeRole={(role) => void handleChangeRole(role)}
              onDeleteUser={() => void handleDeleteUser()}
            />
          ) : undefined
        }
      />
    </>
  );
};

export const ProfilePage: React.FC = () => {
  const { username } = useParams<{ username?: string }>();
  const feed = useOutletContext<FeedState>();
  const { currentUser, posts } = feed;

  //if a username is passed in the url (/profile/naerizz), show that user;
  //otherwise default to the current logged-in user's profile
  const targetUsername = (username || currentUser.username).toLowerCase();
  const isOwnProfile = targetUsername === currentUser.username.toLowerCase();

  //other peoples header info comes from GET /users/:username. until it answers (or if it
  //fails) fall back to the author block on one of their posts, same as before
  const { profile: publicProfile, applyRole, applyProfile } = usePublicProfile(isOwnProfile ? null : username ?? null);

  const profileUser: PostAuthor = isOwnProfile
    ? currentUser
    : publicProfile ??
      posts.find((p) => p.author.username.toLowerCase() === targetUsername)?.author ?? {
        id: '',
        name: targetUsername,
        username: targetUsername,
      };

  return (
    <div className="py-2">
      <ProfileContent
        key={`${targetUsername}:${profileUser.id}`}
        feed={feed}
        profileUser={profileUser}
        isOwnProfile={isOwnProfile}
        //profileBio is required by ProfileContent, without it the build failed
        //and other peoples bios stayed empty. bio is null in the db when unset -> ''
        profileBio={publicProfile?.bio ?? ''}
        profileBanner={publicProfile?.banner}
        onRoleChanged={applyRole}
        onProfileChanged={applyProfile}
      />
    </div>
  );
};
