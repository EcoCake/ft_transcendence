import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useOutletContext } from 'react-router-dom';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { Spinner } from '../components/ui/Spinner';
import { AdminUserRow } from '../components/admin/AdminUserRow';
import { EditUserModal } from '../components/profile/EditUserModal';
import { useAdminUsers } from '../hooks/useAdminUsers';
import { usePresence } from '../hooks/usePresence';
import type { useFeed } from '../hooks/useFeed';
import type { AdminUser } from '../types/admin';

type FeedState = ReturnType<typeof useFeed>;

//admin dashboard: every account with search, role switch, edit and delete (the "view / edit / delete users"
//part of the permissions module). the backend only answers admins, the page also says so for everyone else
export const AdminPage: React.FC = () => {
  const { t } = useTranslation();
  const feed = useOutletContext<FeedState>();
  const isAdmin = feed.currentUser.role === 'admin';
  const { users, isLoading, error, reload, patchUser, updateUser, removeUser } = useAdminUsers(isAdmin);
  const { isUserOnline } = usePresence();
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<AdminUser | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/^@/, '');
    if (!q) return users;
    return users.filter((u) =>
      [u.username, u.displayName ?? '', u.email].some((field) => field.toLowerCase().includes(q))
    );
  }, [users, query]);

  const stats = [
    { label: t('admin.statUsers', 'Users'), value: users.length },
    { label: t('admin.statOnline', 'Online'), value: users.filter((u) => isUserOnline(u.id)).length },
    { label: t('admin.statMods', 'Moderators'), value: users.filter((u) => u.role === 'mod').length },
    { label: t('admin.statAdmins', 'Admins'), value: users.filter((u) => u.role === 'admin').length },
  ];

  if (!isAdmin) {
    return (
      <Card className="p-8 text-center text-xs sm:text-sm text-brand-muted">
        {t('admin.forbidden', 'Only admins can see this page.')}
      </Card>
    );
  }

  return (
    <div className="space-y-5 py-2">
      <div>
        <h1 className="text-xl font-bold text-brand-text">{t('admin.title', 'Admin')}</h1>
        <p className="text-xs text-brand-muted">{t('admin.subtitle', 'Manage accounts, roles and profiles')}</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {stats.map((stat) => (
          <Card key={stat.label} className="px-4 py-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-brand-muted truncate">{stat.label}</p>
            <p className="text-2xl font-bold text-brand-text tabular-nums">{stat.value}</p>
          </Card>
        ))}
      </div>

      <Input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={t('admin.search', 'Search by name, @username or email')}
        aria-label={t('admin.search', 'Search by name, @username or email')}
      />

      <Card className="p-0">
        {isLoading ? (
          <div className="flex justify-center py-8">
            <Spinner />
          </div>
        ) : error ? (
          <div className="p-6 text-center space-y-3">
            <p className="text-xs text-danger break-words">{error}</p>
            <Button variant="outline" size="sm" onClick={() => void reload()} className="shrink-0 whitespace-nowrap">
              {t('common.retry', 'Try again')}
            </Button>
          </div>
        ) : filtered.length === 0 ? (
          <p className="p-6 text-center text-xs text-brand-muted">{t('admin.noUsers', 'No users found')}</p>
        ) : (
          <ul className="divide-y divide-brand-muted/15">
            {filtered.map((user) => (
              <AdminUserRow
                key={user.id}
                user={user}
                isSelf={user.id === feed.currentUser.id}
                onRoleChanged={(role) => patchUser(user.id, { role })}
                onDeleted={() => removeUser(user.id)}
                onEdit={() => setEditing(user)}
                notify={feed.notify}
              />
            ))}
          </ul>
        )}
      </Card>

      {editing && (
        <EditUserModal
          username={editing.username}
          initialName={editing.displayName ?? ''}
          initialBio={editing.bio ?? ''}
          onClose={() => setEditing(null)}
          onSave={async (displayName, bio) => {
            await updateUser(editing.id, displayName, bio);
            feed.notify(t('admin.profileSaved', "Saved @{{username}}'s profile", { username: editing.username }));
          }}
        />
      )}
    </div>
  );
};
