import React from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '../ui/Card';
import { Avatar } from '../ui/Avatar';
import { Badge } from '../ui/Badge';
import { RoleBadge } from '../ui/RoleBadge';
import { useAuth } from '../../hooks/useAuth';
import { useSocket } from '../../hooks/useSocket';

export const UserProfileCard: React.FC = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  //its our own card so "online" really means "our socket is connected" goes offline if the backend drops
  const { isConnected } = useSocket();
  if (!user) return null;

  const name = user.displayName || user.username;

  return (
    <Card className="md:col-span-2 flex flex-col justify-between p-8">
      <div className="flex items-start justify-between gap-4 min-w-0">
        <div className="flex items-center gap-5 min-w-0">
          <Avatar src={user.avatarUrl ?? undefined} alt={name} size="lg" isOnline={isConnected} />
          <div className="space-y-1 min-w-0 flex-1">
            <h2 className="flex items-center gap-2 min-w-0 text-2xl font-bold text-brand-text tracking-normal leading-snug">
              <span className="truncate min-w-0">{name}</span>
              <RoleBadge role={user.role} className="w-5 h-5" />
            </h2>
            <p className="text-xs text-brand-muted font-medium truncate leading-normal">
              @{user.username} • {t('auth.welcome', 'Welcome back')}
            </p>
          </div>
        </div>
        {isConnected ? (
          <Badge variant="success" className="shrink-0">{t('profile.online', 'Online')}</Badge>
        ) : (
          <Badge variant="secondary" className="shrink-0">{t('profile.offline', 'Offline')}</Badge>
        )}
      </div>

      {user.bio && (
        <p className="text-sm font-medium text-brand-text/80 leading-relaxed my-6 [overflow-wrap:anywhere] whitespace-pre-line">
          {user.bio}
        </p>
      )}

      <div className={`flex flex-wrap gap-2.5 ${user.bio ? '' : 'mt-6'}`}>
        <Badge variant="primary">#ft_transcendence</Badge>
        <Badge variant="secondary" className="capitalize">{user.role}</Badge>
      </div>
    </Card>
  );
};
