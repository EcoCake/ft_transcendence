import React from 'react';
import { useParams, useOutletContext } from 'react-router-dom';
import { UserProfile } from '../components/profile/UserProfile';
import { useAuth } from '../hooks/useAuth';
import { useProfile } from '../hooks/useProfile';
import type { useFeed } from '../hooks/useFeed';
import type { PostAuthor } from '../types/post';
import { usePublicProfile } from '../hooks/usePublicProfile';
import { useChat } from '../hooks/useChat';
import { api } from '../lib/api';

type FeedState = ReturnType<typeof useFeed>;

interface ProfileContentProps {
  feed: FeedState;
  profileUser: PostAuthor;
  isOwnProfile: boolean;
  profileBio: string;
  profileBanner?: string;
}

//keyed by username in ProfilePage so switching profiles remounts this and
//useProfile starts clean instead of briefly showing the previous persons data
const ProfileContent: React.FC<ProfileContentProps> = ({ feed, profileUser, isOwnProfile, profileBio, profileBanner }) => {
  const { user, updateProfile, refreshUser } = useAuth();
  const profile = useProfile(profileUser.id);
  const { openChatWithUser } = useChat();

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
      followersCount={profile.followers.length}
      followingCount={profile.following.length}
      isFollowing={profile.isFollowing}
      canFollow={Boolean(profileUser.id)}
      isTogglingFollow={profile.isTogglingFollow}
      followError={profile.error}
      onToggleFollow={profile.toggleFollow}
      onMessage={() => void openChatWithUser(profileUser.id)}
      onDeletePost={feed.deletePost}
      onToggleLike={feed.toggleLike}
      onReblogPost={feed.reblogPost}
      onLoadComments={feed.loadComments}
      onAddComment={feed.addComment}
      onDeleteComment={feed.deleteComment}
      onTagClick={feed.handleTagClick}
    />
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
  const publicProfile = usePublicProfile(isOwnProfile ? null : username ?? null);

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
      />
    </div>
  );
};
