import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Card } from '../ui/Card';
import { RoleBadge } from '../ui/RoleBadge';
import { Avatar } from '../ui/Avatar';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Spinner } from '../ui/Spinner';
import { useChat } from '../../hooks/useChat';
import { usePresence } from '../../hooks/usePresence';
import type { UserSearchResult } from '../../types/user';

interface UserSearchResultsProps {
  users: UserSearchResult[];
  isSearching: boolean;
  failed: boolean;
  currentUserId: string;
}

//"People" box above the posts when searching @users: click a row for the profile, or message them right away
export const UserSearchResults: React.FC<UserSearchResultsProps> = ({
  users,
  isSearching,
  failed,
  currentUserId,
}) => {
  const { t } = useTranslation();
  const { openChatWithUser } = useChat();
  const { isUserOnline } = usePresence();

  return (
    <Card className="p-4 space-y-3">
      <h2 className="text-sm font-bold text-brand-text">{t('feed.people', 'People')}</h2>

      {isSearching ? (
        <div className="flex justify-center py-2">
          <Spinner size="sm" />
        </div>
      ) : failed ? (
        <p className="text-xs text-danger">{t('feed.peopleError', 'Could not search users')}</p>
      ) : users.length === 0 ? (
        <p className="text-xs text-brand-muted">{t('feed.noPeople', 'No users found')}</p>
      ) : (
        <ul className="grid gap-1 sm:grid-cols-2">
          {users.map((user) => (
            <li key={user.id} className="flex items-center gap-2 min-w-0 rounded-xl px-2 py-1.5 hover:bg-brand-muted/10">
              <Link to={`/profile/${user.username}`} className="flex items-center gap-3 min-w-0 flex-1">
                <Avatar
                  src={user.avatar}
                  alt={user.username}
                  size="sm"
                  isOnline={isUserOnline(user.id)}
                  className="shrink-0"
                />
                <span className="min-w-0">
                  <span className="flex items-center gap-1 min-w-0">
                    <span className="truncate text-xs font-bold text-brand-text">{user.name}</span>
                    <RoleBadge role={user.role} className="w-3 h-3" />
                  </span>
                  <span className="block truncate text-[11px] text-brand-muted">@{user.username}</span>
                </span>
              </Link>
              {user.id === currentUserId ? (
                <Badge className="shrink-0">{t('feed.you', 'You')}</Badge>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void openChatWithUser(user.id)}
                  className="shrink-0 whitespace-nowrap !py-1"
                >
                  {t('profile.message', 'Message')}
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
};
