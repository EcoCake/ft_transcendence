import React from 'react';
import { useParams, useOutletContext } from 'react-router-dom';
import { UserProfile } from '../components/profile/UserProfile';
import type { useFeed } from '../hooks/useFeed';

export const ProfilePage: React.FC = () => {
  const { username } = useParams<{ username?: string }>();
  const {
    currentUser,
    posts,
    deletePost,
    toggleLike,
    reblogPost,
    addComment,
    deleteComment,
    handleTagClick,
  } = useOutletContext<ReturnType<typeof useFeed>>();

  //if a username is passed in the url (/profile/naerizz), filter for that
  //user; otherwise default to showing the current logged-in user's profile
  const targetUsername = username || currentUser.username;
  const userPosts = posts.filter(
    (p) => p.author.username.toLowerCase() === targetUsername.toLowerCase()
  );

  return (
    <div className="py-2">
      <UserProfile
        currentUser={currentUser}
        userPosts={userPosts}
        onDeletePost={deletePost}
        onToggleLike={toggleLike}
        onReblogPost={reblogPost}
        onAddComment={addComment}
        onDeleteComment={deleteComment}
        onTagClick={handleTagClick}
      />
    </div>
  );
};