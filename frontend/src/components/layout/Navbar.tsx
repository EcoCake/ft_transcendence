import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../hooks/useAuth';
import { NotificationBell } from './NotificationBell';
import { MessagesButton } from './MessagesButton';

interface NavbarProps {
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  activeFilter?: 'tags' | 'users';
  onFilterChange?: (filter: 'tags' | 'users') => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  searchQuery = '',
  onSearchChange,
  activeFilter = 'tags',
  onFilterChange,
}) => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { pathname } = useLocation();

  //NavLink's own matching treats /profile/anyone as "inside" /profile, so it
  //lit up on other peoples profiles too. only highlight for our own
  const ownProfilePath = user ? `/profile/${user.username}`.toLowerCase() : null;
  const isOwnProfileActive =
    pathname === '/profile' || pathname.toLowerCase() === ownProfilePath;

  return (
    <header className="sticky top-0 z-40 bg-brand-surface/90 backdrop-blur-md border-b border-brand-muted/15 px-4 py-2.5">
      <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-3 sm:gap-4">

        {/* logo */}
        <NavLink
          to="/feed"
          className="text-lg font-black text-brand-text shrink-0 hover:opacity-80 transition-opacity"
        >
          ft_transcendence<span className="text-brand-accent">.</span>
        </NavLink>

        {/* embedded compact searchbar - wraps to its own row below sm breakpoint so it never fights nav links for space */}
        <div className="order-3 w-full sm:order-none sm:w-auto sm:flex-1 min-w-0 max-w-md relative flex items-center gap-2 bg-brand-bg/60 border border-brand-muted/25 rounded-2xl px-3 py-1.5 focus-within:border-brand-accent transition-colors">
          <span className="text-brand-muted text-xs shrink-0">🔍</span>

          <input
            type="text"
            value={searchQuery}
            maxLength={activeFilter === 'users' ? 50 : 124} //50 for users and 124 for 5tags of 24 + 4 spaces
            onChange={(e) => onSearchChange?.(e.target.value)}
            placeholder={
              activeFilter === 'tags'
                ? t('nav.searchTags', 'Search #tags...')
                : t('nav.searchUsers', 'Search @users...')
            }
            className="w-full min-w-0 bg-transparent text-xs text-brand-text placeholder:text-brand-muted/60 focus:outline-none"
          />

          {/* clear button */}
          {searchQuery && (
            <button
              onClick={() => onSearchChange?.('')}
              className="text-brand-muted hover:text-brand-text text-xs font-bold px-1"
            >
              ✕
            </button>
          )}

          {/* filter pills toggle */}
          <div className="flex items-center gap-1 border-l border-brand-muted/20 pl-2 shrink-0">
            <button
              type="button"
              onClick={() => onFilterChange?.('tags')}
              className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-colors ${
                activeFilter === 'tags'
                  ? 'bg-brand-accent/20 text-brand-accent'
                  : 'text-brand-muted hover:text-brand-text'
              }`}
            >
              {t('nav.filterTags', '#Tags')}
            </button>
            <button
              type="button"
              onClick={() => onFilterChange?.('users')}
              className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-colors ${
                activeFilter === 'users'
                  ? 'bg-brand-accent/20 text-brand-accent'
                  : 'text-brand-muted hover:text-brand-text'
              }`}
            >
              {t('nav.filterUsers', '@Users')}
            </button>
          </div>
        </div>

        {/* nav links. admins get a 4th link and on a ~375px phone the row no longer fit: a shrink-0 row pushed
            the page wider than the screen (the empty bar on iphone), wrapping dropped the icons on their own line.
            so the row stays one line and only the text links scroll sideways if they ever overflow. the icons sit
            outside that scroller on purpose, an overflow container would clip their dropdowns */}
        <nav className="flex items-center gap-1 min-w-0 max-w-full">
          <div className="flex items-center gap-0.5 sm:gap-1 min-w-0 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <NavLink
              to="/feed"
              className={({ isActive }) =>
                `shrink-0 px-2 sm:px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                  isActive
                    ? 'bg-brand-accent/15 text-brand-accent'
                    : 'text-brand-muted hover:text-brand-text'
                }`
              }
            >
              {t('nav.feed', 'Feed')}
            </NavLink>

            <NavLink
              to="/profile"
              end
              className={() =>
                `shrink-0 px-2 sm:px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                  isOwnProfileActive
                    ? 'bg-brand-accent/15 text-brand-accent'
                    : 'text-brand-muted hover:text-brand-text'
                }`
              }
            >
              {t('nav.profile', 'My Profile')}
            </NavLink>

            <NavLink
              to="/settings"
              className={({ isActive }) =>
                `shrink-0 px-2 sm:px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                  isActive
                    ? 'bg-brand-accent/15 text-brand-accent'
                    : 'text-brand-muted hover:text-brand-text'
                }`
              }
            >
              {t('nav.settings', 'Settings')}
            </NavLink>

            {/* admin dashboard link, only admins (the page and the api check again) */}
            {user?.role === 'admin' && (
              <NavLink
                to="/admin"
                className={({ isActive }) =>
                  `shrink-0 px-2 sm:px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                    isActive
                      ? 'bg-brand-accent/15 text-brand-accent'
                      : 'text-brand-muted hover:text-brand-text'
                  }`
                }
              >
                {t('nav.admin', 'Admin')}
              </NavLink>
            )}
          </div>

          <div className="flex items-center shrink-0">
            <MessagesButton />
            <NotificationBell />
          </div>
        </nav>

      </div>
    </header>
  );
};