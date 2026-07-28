import React from 'react';
import { Link, Outlet } from 'react-router-dom';
import { FloatingSpecks } from '../ui/FloatingSpecks';
import { Footer } from './Footer';

export const AppShell: React.FC = () => {
  return (
    <div className="relative min-h-screen bg-brand-bg flex flex-col justify-between">
      <FloatingSpecks />

      <header className="relative z-20 w-full border-b border-brand-muted/20 bg-brand-surface/70 backdrop-blur-md px-6 py-5">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <Link to="/" className="text-lg font-bold text-brand-text tracking-tight hover:opacity-80 transition-opacity">
            TRANSCENDENCE
          </Link>
          <nav className="flex items-center gap-4 text-xs font-bold text-brand-text">
            <Link to="/" className="hover:text-brand-accent transition-colors">Dashboard</Link>
          </nav>
        </div>
      </header>

      <main className="relative z-10 flex-1 w-full max-w-5xl mx-auto px-6 py-10 md:py-16">
        <Outlet />
      </main>

      <Footer />
    </div>
  );
};