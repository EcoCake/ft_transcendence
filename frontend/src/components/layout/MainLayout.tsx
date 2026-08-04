import React from 'react';
import { Outlet } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { useFeed } from '../../hooks/useFeed';

export const MainLayout: React.FC = () => {
  const feedState = useFeed();

  return (
    <div className="min-h-screen flex flex-col bg-brand-bg text-brand-text">
      <Navbar
        searchQuery={feedState.searchQuery}
        onSearchChange={feedState.setSearchQuery}
        activeFilter={feedState.filterType}
        onFilterChange={feedState.setFilterType}
      />

      <main className="flex-1 pb-12 max-w-2xl mx-auto px-4 pt-6 w-full">
        <Outlet context={feedState} />
      </main>

      <Footer />
    </div>
  );
};