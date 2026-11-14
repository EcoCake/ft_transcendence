import React from 'react';
import { useTranslation } from 'react-i18next';
import { ShieldIcon, SwordIcon } from './Icons';
import type { UserRole } from '../../types/user';

interface RoleBadgeProps {
  role?: UserRole;
  className?: string;
}

//little shield (mod) or sword (admin) right after a name, nothing for normal users
export const RoleBadge: React.FC<RoleBadgeProps> = ({ role, className = 'w-3.5 h-3.5' }) => {
  const { t } = useTranslation();
  if (role !== 'mod' && role !== 'admin') return null;

  const label = role === 'admin' ? t('roles.admin', 'Admin') : t('roles.mod', 'Moderator');
  const Icon = role === 'admin' ? SwordIcon : ShieldIcon;

  //plain outline in the text color, same as the bell/dms icons
  return (
    <span
      title={label}
      aria-label={label}
      role="img"
      className="inline-flex shrink-0 text-brand-text"
    >
      <Icon className={className} />
    </span>
  );
};
