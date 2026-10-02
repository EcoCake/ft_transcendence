import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

export const Footer: React.FC = () => {
  const { t } = useTranslation();

  //fixed instead of sitting at the end of the page the feed scrolls
  //infinitely so theres no natural "bottom of page" to find these links at
  return (
    <footer className="fixed bottom-0 inset-x-0 z-40 h-12 flex items-center border-t border-brand-muted/20 bg-brand-surface/90 backdrop-blur-md px-4 sm:px-8">
      <div className="max-w-5xl mx-auto w-full flex items-center justify-between gap-3 text-[11px] sm:text-xs font-mono text-brand-muted">
        <div className="hidden sm:block truncate">
          © 2026 <span className="font-bold text-brand-text">ft_transcendence</span>
        </div>
        <nav aria-label={t('footer.navLabel', 'Footer navigation')} className="flex gap-4 sm:gap-6 mx-auto sm:mx-0">
          <Link
            to="/privacy"
            className="hover:text-brand-text transition-colors duration-150 underline-offset-4 hover:underline"
          >
            {t('footer.privacy', 'Privacy Policy')}
          </Link>
          <Link
            to="/terms"
            className="hover:text-brand-text transition-colors duration-150 underline-offset-4 hover:underline"
          >
            {t('footer.terms', 'Terms of Service')}
          </Link>
        </nav>
      </div>
    </footer>
  );
};