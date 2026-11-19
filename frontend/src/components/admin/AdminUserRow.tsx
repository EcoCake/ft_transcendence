import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Avatar } from '../ui/Avatar';
import { RoleBadge } from '../ui/RoleBadge';
import { ShieldIcon, SwordIcon } from '../ui/Icons';
import { useModeration } from '../../hooks/useModeration';
import { usePresence } from '../../hooks/usePresence';
import { formatRelativeTime } from '../../utils/time';
import type { AdminUser } from '../../types/admin';
import type { UserRole } from '../../types/user';

interface AdminUserRowProps {
  user: AdminUser;
  isSelf: boolean; //your own row: no role change / delete, the backend refuses those anyway
  onRoleChanged: (role: UserRole) => void;
  onDeleted: () => void;
  onEdit: () => void;
  notify: (message: string) => void;
}

const ROLES: UserRole[] = ['user', 'mod', 'admin'];

//one account on the admin page: who it is, a user / mod / admin switch, edit and delete (asks first)
export const AdminUserRow: React.FC<AdminUserRowProps> = ({ user, isSelf, onRoleChanged, onDeleted, onEdit, notify }) => {
  const { t, i18n } = useTranslation();
  const { isUserOnline } = usePresence();
  const moderation = useModeration(user.id);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const name = user.displayName || user.username;
  const online = isUserOnline(user.id);

  const roleLabel = (role: UserRole) =>
    role === 'admin' ? t('roles.admin', 'Admin') : role === 'mod' ? t('roles.mod', 'Moderator') : t('roles.user', 'User');

  const handleRole = async (role: UserRole) => {
    if (role === user.role) return;
    try {
      await moderation.changeRole(role);
      onRoleChanged(role);
      //same wording as the profile menu
      const messages: Record<UserRole, string> = {
        admin: t('roles.nowAdmin', '@{{username}} is now an admin', { username: user.username }),
        mod: t('roles.nowMod', '@{{username}} is now a moderator', { username: user.username }),
        user: t('roles.nowUser', '@{{username}} is a regular user again', { username: user.username }),
      };
      notify(messages[role]);
    } catch {
      //moderation.error shows under the row
    }
  };

  const handleDelete = async () => {
    try {
      await moderation.deleteUser();
      onDeleted();
      notify(t('roles.userDeleted', '@{{username}} was deleted', { username: user.username }));
    } catch {
      setConfirmingDelete(false);
    }
  };

  return (
    <li className="px-4 py-3 space-y-2">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Link to={`/profile/${user.username}`} className="flex items-center gap-3 min-w-0 flex-1 basis-48 group">
          <Avatar
            src={user.avatarUrl ?? undefined}
            alt={user.username}
            size="sm"
            isOnline={online}
            className="shrink-0"
          />
          <span className="min-w-0">
            <span className="flex flex-wrap items-center gap-1 min-w-0">
              <span className="min-w-0 break-words text-sm font-bold text-brand-text group-hover:underline">{name}</span>
              <RoleBadge role={user.role} />
              {isSelf && <span className="shrink-0 text-[10px] font-bold text-brand-muted">({t('feed.you', 'You')})</span>}
            </span>
            <span className="block break-all text-[11px] text-brand-muted">@{user.username}</span>
          </span>
        </Link>

        {/* user / mod / admin switch, current one highlighted */}
        <div
          className="flex shrink-0 rounded-xl border border-brand-muted/30 overflow-hidden"
          role="radiogroup"
          aria-label={t('admin.role', 'Role')}
        >
          {ROLES.map((role) => (
            <button
              key={role}
              type="button"
              role="radio"
              aria-checked={user.role === role}
              disabled={isSelf || moderation.isPending}
              onClick={() => void handleRole(role)}
              className={`flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-bold transition-colors disabled:cursor-not-allowed ${
                user.role === role
                  ? 'bg-brand-accent text-white'
                  : 'text-brand-muted hover:text-brand-text hover:bg-brand-muted/10 disabled:hover:bg-transparent disabled:hover:text-brand-muted'
              }`}
            >
              {role === 'admin' && <SwordIcon className="w-3 h-3" />}
              {role === 'mod' && <ShieldIcon className="w-3 h-3" />}
              {roleLabel(role)}
            </button>
          ))}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onEdit}
            className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-brand-muted hover:text-brand-text hover:bg-brand-muted/10 transition-colors"
          >
            {t('admin.edit', 'Edit')}
          </button>
          {!isSelf && (
            <button
              type="button"
              onClick={() => setConfirmingDelete(true)}
              disabled={moderation.isPending}
              className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-danger hover:bg-rose-500/10 transition-colors"
            >
              {t('admin.delete', 'Delete')}
            </button>
          )}
        </div>
      </div>

      {/* every field the admin api gives us, wrapped instead of truncated so nothing gets cut off on phones */}
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-[11px] sm:pl-11">
        <dt className="font-bold text-brand-muted">{t('admin.email', 'Email')}</dt>
        <dd className="min-w-0 break-all text-brand-text">{user.email}</dd>
        <dt className="font-bold text-brand-muted">{t('admin.bio', 'Bio')}</dt>
        <dd className="min-w-0 break-words whitespace-pre-line text-brand-text">
          {user.bio || <span className="text-brand-muted/70">{t('admin.noBio', 'No bio')}</span>}
        </dd>
      </dl>
      <p className="flex flex-wrap gap-x-2 gap-y-1 text-[10px] text-brand-muted sm:pl-11">
        <span className={online ? 'font-bold text-emerald-600' : undefined}>
          {online ? t('profile.online', 'Online') : t('profile.offline', 'Offline')}
        </span>
        <span aria-hidden="true">·</span>
        <span title={new Date(user.createdAt).toLocaleString(i18n.language)}>
          {t('admin.joined', 'Joined {{when}}', { when: formatRelativeTime(user.createdAt, i18n.language) })}
        </span>
        <span aria-hidden="true">·</span>
        <span>{user.twoFactorEnabled ? t('admin.has2fa', '2FA on') : t('admin.has2faOff', '2FA off')}</span>
      </p>

      {confirmingDelete && (
        <div className="flex flex-wrap items-center justify-end gap-3 rounded-xl bg-rose-500/10 px-3 py-2" role="alertdialog">
          <p className="text-xs font-bold text-brand-text break-words min-w-0 flex-1">
            {t('roles.deleteUserConfirm', 'Delete @{{username}} and everything they posted?', { username: user.username })}
          </p>
          <button
            type="button"
            onClick={() => setConfirmingDelete(false)}
            className="text-xs font-bold text-brand-muted hover:text-brand-text transition-colors"
          >
            {t('feed.cancel', 'Cancel')}
          </button>
          <button
            type="button"
            disabled={moderation.isPending}
            onClick={() => void handleDelete()}
            className="text-xs font-bold text-white bg-rose-500 hover:bg-rose-600 rounded-full px-2.5 py-1 transition-colors disabled:opacity-50"
          >
            {t('feed.confirmDelete', 'Delete')}
          </button>
        </div>
      )}

      {moderation.error && <p className="text-xs font-semibold text-danger break-words">{moderation.error}</p>}
    </li>
  );
};
