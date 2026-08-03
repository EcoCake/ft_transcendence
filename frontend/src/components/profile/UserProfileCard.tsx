import React from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '../ui/Card';
import { Avatar } from '../ui/Avatar';
import { Badge } from '../ui/Badge';

export const UserProfileCard: React.FC = () => {
  const { t } = useTranslation();

  return (
    <Card className="md:col-span-2 flex flex-col justify-between p-8">
      <div className="flex items-start justify-between gap-4 min-w-0">
        <div className="flex items-center gap-5 min-w-0">
          <Avatar alt="Alicia" size="lg" isOnline={true} />
          <div className="space-y-1 min-w-0 flex-1">
            <h2 className="text-2xl font-bold text-brand-text tracking-normal leading-snug truncate">
              Alicia
            </h2>
            <p className="text-xs text-brand-muted font-medium truncate leading-normal">
              @alicia • {t('auth.welcome', 'Welcome back')}
            </p>
          </div>
        </div>
        <Badge variant="success" className="shrink-0">Online</Badge>
      </div>

      <p className="text-sm font-medium text-brand-text/80 leading-relaxed my-6 break-words">
        Frontend developer working on the Transcendence project.
      </p>

      <div className="flex flex-wrap gap-2.5">
        <Badge variant="primary">#ft_transcendence</Badge>
        <Badge variant="secondary">Frontend Lead</Badge>
      </div>
    </Card>
  );
};