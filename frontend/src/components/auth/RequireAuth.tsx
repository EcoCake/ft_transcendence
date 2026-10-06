import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useTranslation } from 'react-i18next';
import { Spinner } from '../ui/Spinner';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';

//gate for every loggedin route. waits for the initial /auth/me check so a
//page refresh doesnt flash the login screen for users who are signed in
export const RequireAuth: React.FC = () => {
  const { t } = useTranslation();
  const { user, isLoading, sessionError, checkSession } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-brand-bg">
        <Spinner />
      </div>
    );
  }

  //couldnt reach the backend, so we dont actually know if theyre logged in.
  //show the error instead of bouncing them to /login
  if (sessionError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-brand-bg px-4">
        <Card className="w-full max-w-sm p-8">
          <div className="text-center space-y-4">
            <h1 className="text-lg font-black text-brand-text break-words">
              {t('auth.sessionErrorTitle', "Can't reach the server")}
            </h1>
            <p className="text-sm text-brand-muted break-words">
              {t('auth.sessionErrorBody', 'Something went wrong on our end. Please try again in a moment.')}
            </p>
            <Button onClick={() => void checkSession()}>{t('common.retry', 'Try again')}</Button>
          </div>
        </Card>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return <Outlet />;
};
