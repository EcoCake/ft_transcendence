import React from 'react';
import { Link } from 'react-router-dom';

export const Footer: React.FC = () => {
  return (
    <footer className="relative z-10 w-full border-t border-brand-muted/20 bg-brand-surface/40 backdrop-blur-md py-3.5 px-8 mt-auto">
      <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-mono text-brand-muted">
        <div>
          © 2026 <span className="font-bold text-brand-text">ft_transcendence</span>
        </div>

        <nav aria-label="Footer Navigation" className="flex gap-6">
          <Link
            to="/privacy"
            className="hover:text-brand-text transition-colors duration-150 underline-offset-4 hover:underline"
          >
            Privacy Policy
          </Link>
          <Link
            to="/terms"
            className="hover:text-brand-text transition-colors duration-150 underline-offset-4 hover:underline"
          >
            Terms of Service
          </Link>
        </nav>
      </div>
    </footer>
  );
};