import React from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Modal } from '../ui/Modal';
import { Avatar } from '../ui/Avatar';
import { RoleBadge } from '../ui/RoleBadge';
import { usePresence } from '../../hooks/usePresence';
import type { FollowUser } from '../../types/follow';

export type FollowTab = 'followers' | 'following';

interface FollowListModalProps {
  tab: FollowTab | null; //null = closed
  onTabChange: (tab: FollowTab) => void;
  onClose: () => void;
  followers: FollowUser[];
  following: FollowUser[];
  onRemoveFollower?: (id: string) => void;
}

//who follows this person / who they follow, opened from the counts on a profile. the lists come from
//useProfile so they stay live (someone follows while its open -> they show up)
export const FollowListModal: React.FC<FollowListModalProps> = ({ tab, onTabChange, onClose, followers, following, onRemoveFollower }) => {
  const { t } = useTranslation();
  const { isUserOnline } = usePresence();
  const users = tab === 'following' ? following : followers;

  const tabClass = (active: boolean) =>
    `px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
      active ? 'bg-brand-accent/15 text-brand-accent' : 'text-brand-muted hover:text-brand-text'
    }`;

  return (
    <Modal isOpen={tab !== null} onClose={onClose} title={t('profile.connections', 'Connections')}>
      <div className="space-y-4">
        <div className="flex items-center gap-1" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'followers'}
            onClick={() => onTabChange('followers')}
            className={tabClass(tab === 'followers')}
          >
            {t('profile.followersTab', 'Followers ({{count}})', { count: followers.length })}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'following'}
            onClick={() => onTabChange('following')}
            className={tabClass(tab === 'following')}
          >
            {t('profile.followingTab', 'Following ({{count}})', { count: following.length })}
          </button>
        </div>

        {users.length === 0 ? (
          <p className="text-xs text-brand-muted text-center py-6">
            {tab === 'following'
              ? t('profile.noFollowing', 'Not following anyone yet')
              : t('profile.noFollowers', 'No followers yet')}
          </p>
        ) : (
          <ul className="max-h-[60vh] overflow-y-auto -mx-2 space-y-0.5">
            {users.map((user) => (
              <li key={user.id} className="flex items-center gap-2">
                {/* closing on click: the profile page stays mounted when only the username changes */}
                <Link
                  to={`/profile/${user.username}`}
                  onClick={onClose}
                  className="flex flex-1 items-center gap-3 min-w-0 rounded-xl px-2 py-2 hover:bg-brand-muted/10 transition-colors"
                >
                  <Avatar
                    src={user.avatar}
                    alt={user.username}
                    size="sm"
                    isOnline={isUserOnline(user.id)}
                    className="shrink-0"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1 min-w-0">
                      <span className="truncate text-sm font-bold text-brand-text">
                        {user.displayName || user.username}
                      </span>
                      <RoleBadge role={user.role} />
                    </span>
                    <span className="block truncate text-xs text-brand-muted">@{user.username}</span>
                  </span>
                </Link>
                {/* own profile only (prop is undefined elsewhere). sits next to the Link, not inside, so clicking it doesnt open their profile */}
                {tab === 'followers' && onRemoveFollower && (
                  <button
                    type="button"
                    onClick={() => onRemoveFollower(user.id)}
                    className="shrink-0 px-2 py-1 rounded-lg text-xs font-bold text-brand-muted hover:text-danger transition-colors"
                  >
                    {t('profile.removeFollower', 'Remove')}
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Modal>
  );
};
