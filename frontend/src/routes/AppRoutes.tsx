import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { MainLayout } from '../components/layout/MainLayout';
import { PolicyLayout } from '../components/layout/PolicyLayout';
import { RequireAuth } from '../components/auth/RequireAuth';
import { FeedSection } from '../components/feed/FeedSection';
import { LoginPage } from '../pages/LoginPage';
import { ProfilePage } from '../pages/ProfilePage';
import { SettingsPage } from '../pages/SettingsPage';
import { PostPage } from '../pages/PostPage';
import { NotificationsPage } from '../pages/NotificationsPage';
import { AdminPage } from '../pages/AdminPage';
import { PrivacyPolicy } from '../pages/PrivacyPolicy';
import { TermsOfService } from '../pages/TermsOfService';

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      {/* everything below needs a session, RequireAuth bounces to /login otherwise */}
      <Route element={<RequireAuth />}>
        <Route element={<MainLayout />}>
          {/* redirect root to /feed */}
          <Route path="/" element={<Navigate to="/feed" replace />} />

          {/* main app routes */}
          <Route path="/feed" element={<FeedSection />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/profile/:username" element={<ProfilePage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/post/:postId" element={<PostPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/admin" element={<AdminPage />} />
        </Route>
      </Route>

      {/* policy pages are public, PolicyLayout picks app vs logged-out chrome */}
      <Route element={<PolicyLayout />}>
        <Route path="/privacy" element={<PrivacyPolicy />} />
        <Route path="/terms" element={<TermsOfService />} />
      </Route>

      {/* fallback redirect */}
      <Route path="*" element={<Navigate to="/feed" replace />} />
    </Routes>
  );
};
