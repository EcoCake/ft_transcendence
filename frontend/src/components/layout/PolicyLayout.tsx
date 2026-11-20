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
    <div className="min-h-screen flex flex-col bg-brand-bg text-brand-text">
      <header className="px-4 py-2.5 border-b border-brand-muted/15 bg-brand-surface/90">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <Link to="/login" className="text-lg font-black shrink-0 hover:opacity-80 transition-opacity">
            ft_transcendence<span className="text-brand-accent">.</span>
          </Link>
          <div className="flex items-center gap-2 min-w-0">
            <LanguageSwitcher />
            <Link
              to="/login"
              className="px-3 py-1.5 rounded-xl text-xs font-bold text-brand-muted hover:text-brand-text transition-colors shrink-0 whitespace-nowrap"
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
