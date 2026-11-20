import React from 'react';
import { Link, Outlet } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../hooks/useAuth';
import { MainLayout } from './MainLayout';
import { Footer } from './Footer';
import { Spinner } from '../ui/Spinner';
import { LanguageSwitcher } from '../ui/LanguageSwitcher';

//privacy/terms have to be readable before signing up, so they cant sit behind
//RequireAuth. logged in users still get the normal app chrome around them,
//MainLayout cant be used logged out though (useFeed needs a user)
export const PolicyLayout: React.FC = () => {
  const { t } = useTranslation();
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-brand-bg">
        <Spinner />
      </div>
    );
  }

  if (user) return <MainLayout />;

  return (
    //dvh not screen: 100vh on mobile ignores the browser toolbar, so the page was
    //taller than the visible area and the fixed footer hid under the toolbar
    <div className="min-h-dvh flex flex-col bg-brand-bg text-brand-text">
      <header className="px-4 py-2.5 border-b border-brand-muted/15 bg-brand-surface/90">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          {/* logo is the part that gives way on narrow phones: if this row overflows the
              page gets wider than the screen and mobile browsers push the fixed footer
              below the visible area */}
          <Link to="/login" className="text-base sm:text-lg font-black min-w-0 truncate hover:opacity-80 transition-opacity">
            ft_transcendence<span className="text-brand-accent">.</span>
          </Link>
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <LanguageSwitcher />
            <Link
              to="/login"
              className="px-2 sm:px-3 py-1.5 rounded-xl text-xs font-bold text-brand-muted hover:text-brand-text transition-colors shrink-0 whitespace-nowrap"
            >
              {t('auth.login', 'Log In')}
            </Link>
          </div>
        </div>
      </header>

      {/* pb-24 clears the fixed Footer bar, same as MainLayout */}
      <main className="flex-1 pb-24 mx-auto px-4 pt-6 w-full max-w-2xl">
        <Outlet />
      </main>

      <Footer />
    </div>
  );
};
