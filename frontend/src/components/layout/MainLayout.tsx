import React, { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { FloatingActionButton } from '../feed/FloatingActionButton';
import { CreatePostModal } from '../feed/CreatePostModal';
import { Toast } from '../ui/Toast';
import { ChatProvider } from '../chat/ChatProvider';
import { ChatDock } from '../chat/ChatDock';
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
    imageFile,
    type,
    extra
  ) => {
    await feedState.createPost(content, tags, imageFile, type, extra);
    if (location.pathname !== '/feed') navigate('/feed');
  };

  // the feeds bento grid needs more space than singlecolumn pages
  const isFeedRoute = location.pathname === '/feed';

  //the navbar search is on every page but results (posts + people) only render on the feed,
  //so typing somewhere else jumps there instead of silently doing nothing
  const handleSearchChange = (query: string) => {
    feedState.setSearchQuery(query);
    if (query.trim() && !isFeedRoute) navigate('/feed');
  };

  return (
    //ChatProvider here (not in App) because only logged in pages have chat, and this layout stays
    //mounted across page changes so open chat windows survive navigating around
    <ChatProvider>
      <div className="min-h-screen flex flex-col bg-brand-bg text-brand-text">
        <Navbar
          searchQuery={feedState.searchQuery}
          onSearchChange={handleSearchChange}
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

        {/* after the FAB so on phones an open chat sits on top of it */}
        <ChatDock />

        {composerType && (
          <CreatePostModal
            isOpen={composerType !== null}
            onClose={() => setComposerType(null)}
            postType={composerType}
            currentUser={feedState.currentUser}
            onPostCreate={handlePostCreate}
          />
        )}

        {/* both toasts sit in the same corner, an error wins over a success note */}
        {feedState.error ? (
          <Toast message={feedState.error} type="error" onClose={feedState.clearError} />
        ) : (
          feedState.notice && (
            //keyed so a second "post deleted" right after the first restarts the timer
            <Toast
              key={feedState.notice.id}
              message={feedState.notice.message}
              type="success"
              onClose={feedState.clearNotice}
            />
          )
        )}
      </div>
    </ChatProvider>
  );
};