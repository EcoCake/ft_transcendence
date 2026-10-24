import React from 'react';
import { useParams, useOutletContext } from 'react-router-dom';
import { UserProfile } from '../components/profile/UserProfile';
import { useAuth } from '../hooks/useAuth';
import { useProfile } from '../hooks/useProfile';
import type { useFeed } from '../hooks/useFeed';
import type { PostAuthor } from '../types/post';

type FeedState = ReturnType<typeof useFeed>;

interface ProfileContentProps {
  feed: FeedState;
  profileUser: PostAuthor;
  isOwnProfile: boolean;
}

//keyed by username in ProfilePage so switching profiles remounts this and
//useProfile starts clean instead of briefly showing the previous persons data
const ProfileContent: React.FC<ProfileContentProps> = ({ feed, profileUser, isOwnProfile }) => {
  const { user, updateProfile } = useAuth();
  const profile = useProfile(profileUser.id);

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
      bio={isOwnProfile ? user?.bio ?? '' : ''}
      onSaveBio={(bio) => updateProfile({ bio })}
      userPosts={userPosts}
      rebloggedPosts={rebloggedPosts}
      followersCount={profile.followers.length}
      followingCount={profile.following.length}
      isFollowing={profile.isFollowing}
      canFollow={Boolean(profileUser.id)}
      isTogglingFollow={profile.isTogglingFollow}
      followError={profile.error}
      onToggleFollow={profile.toggleFollow}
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

  //TODO(backend): no GET /users/:username yet, so other peoples header info
  //(and their id, needed for follows) comes from the author block on their
  //posts. someone with zero posts shows with no id -> no follow button
  const profileUser: PostAuthor = isOwnProfile
    ? currentUser
    : posts.find((p) => p.author.username.toLowerCase() === targetUsername)?.author ?? {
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
      />
    </div>
  );
};
