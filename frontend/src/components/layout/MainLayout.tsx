import React, { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { FloatingActionButton } from '../feed/FloatingActionButton';
import { CreatePostModal } from '../feed/CreatePostModal';
import { Toast } from '../ui/Toast';
import { useFeed } from '../../hooks/useFeed';
import type { PostType } from '../../types/post';

export const MainLayout: React.FC = () => {
  const feedState = useFeed();
  const navigate = useNavigate();
  const location = useLocation();
  const [composerType, setComposerType] = useState<PostType | null>(null);

  const handleSelectType = (type: PostType) => setComposerType(type);

  //the FAB is reachable from any page (profile, settings, ...) but new
  //posts always land at the top of the feed so jump there after creating
  //one instead of leaving the user on a page that wont show it
  const handlePostCreate: typeof feedState.createPost = async (
    content,
    tags,
    imageUrl,
    type,
    extra
  ) => {
    await feedState.createPost(content, tags, imageUrl, type, extra);
    if (location.pathname !== '/feed') navigate('/feed');
  };

  // the feeds bento grid needs more space than singlecolumn pages
  const isFeedRoute = location.pathname === '/feed';

  return (
    <div className="min-h-screen flex flex-col bg-brand-bg text-brand-text">
      <Navbar
        searchQuery={feedState.searchQuery}
        onSearchChange={feedState.setSearchQuery}
        activeFilter={feedState.filterType}
        onFilterChange={feedState.setFilterType}
      />

      {/* pb-24 clears the fixed Footer bar so content never sits behind it */}
      <main
        className={`flex-1 pb-24 mx-auto px-4 pt-6 w-full ${
          isFeedRoute ? 'max-w-6xl' : 'max-w-2xl'
        }`}
      >
        <Outlet context={feedState} />
      </main>

      <Footer />

      <FloatingActionButton onSelectType={handleSelectType} />

      {composerType && (
        <CreatePostModal
          isOpen={composerType !== null}
          onClose={() => setComposerType(null)}
          postType={composerType}
          currentUser={feedState.currentUser}
          onPostCreate={handlePostCreate}
        />
      )}

      {feedState.error && (
        <Toast message={feedState.error} type="error" onClose={feedState.clearError} />
      )}
    </div>
  );
};