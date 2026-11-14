import React, { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { useDismiss } from '../../hooks/useDismiss';
import { DotsIcon, ShieldIcon, SwordIcon } from '../ui/Icons';
import { assignableRoles } from '../../utils/roles';
import type { UserRole } from '../../types/user';

interface ProfileMenuProps {
  actorRole?: UserRole;
  targetRole?: UserRole;
  targetUsername: string;
  isBlocked: boolean;
  isPending: boolean;
  onToggleBlock: () => void;
  onEditProfile: () => void; //admin only
  onChangeRole: (role: UserRole) => void;
  onDeleteUser: () => void;
}

//the 3 dots on someone elses profile: block for everyone, plus the mod/admin actions the viewer is allowed
//(same rules as the backend, see utils/roles). delete asks again inside the menu before doing anything
export const ProfileMenu: React.FC<ProfileMenuProps> = ({
  actorRole,
  targetRole,
  targetUsername,
  isBlocked,
  isPending,
  onToggleBlock,
  onEditProfile,
  onChangeRole,
  onDeleteUser,
}) => {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const close = useCallback(() => {
    setIsOpen(false);
    setConfirmingDelete(false);
  }, []);
  useDismiss(wrapperRef, isOpen, close);

  const roles = assignableRoles(actorRole, targetRole);
  const canDelete = actorRole === 'admin';

  //label says what happens to THEM, so admin -> mod reads "demote to moderator" not "make moderator"
  const roleLabel = (role: UserRole) => {
    if (role === 'admin') return t('roles.makeAdmin', 'Make admin');
    if (role === 'mod') {
      return targetRole === 'admin'
        ? t('roles.demoteToMod', 'Demote to moderator')
        : t('roles.makeMod', 'Make moderator');
    }
    return targetRole === 'admin' ? t('roles.removeAdmin', 'Remove admin') : t('roles.removeMod', 'Remove moderator');
  };

  const roleIcon = (role: UserRole) =>
    role === 'admin' ? (
      <SwordIcon className="w-3.5 h-3.5 shrink-0" />
    ) : role === 'mod' ? (
      <ShieldIcon className="w-3.5 h-3.5 shrink-0" />
    ) : (
      <span className="w-3.5 shrink-0" />
    );

  const itemClass =
    'w-full flex items-center gap-2 text-left px-3 py-2 text-xs font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed';

  //close first, then run it. failures show up on the profile under the name (ProfilePage)
  const pick = (action: () => void) => {
    close();
    action();
  };

  return (
    <div className="relative" ref={wrapperRef}>
      <button
        type="button"
        onClick={() => (isOpen ? close() : setIsOpen(true))}
        aria-label={t('profile.moreActions', 'More actions')}
        aria-expanded={isOpen}
        //sits on the banner (any color or photo), so a frosted dark circle with white dots stays readable
        className={`p-2 rounded-full text-white backdrop-blur-sm shadow-sm transition-colors ${
          isOpen ? 'bg-slate-900/55' : 'bg-slate-900/30 hover:bg-slate-900/45'
        }`}
      >
        <DotsIcon className="w-4 h-4" />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.12 }}
            className="absolute right-0 top-full mt-1 w-52 z-50 bg-brand-surface border border-brand-muted/30 rounded-xl shadow-xl overflow-hidden py-1 text-left"
          >
            {confirmingDelete ? (
              <div className="px-3 py-2 space-y-2" role="alertdialog">
                <p className="text-xs font-bold text-brand-text break-words">
                  {t('roles.deleteUserConfirm', 'Delete @{{username}} and everything they posted?', {
                    username: targetUsername,
                  })}
                </p>
                <div className="flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(false)}
                    className="text-xs font-bold text-brand-muted hover:text-brand-text transition-colors"
                  >
                    {t('feed.cancel', 'Cancel')}
                  </button>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => pick(onDeleteUser)}
                    className="text-xs font-bold text-white bg-rose-500 hover:bg-rose-600 rounded-full px-2.5 py-1 transition-colors disabled:opacity-50"
                  >
                    {t('feed.confirmDelete', 'Delete')}
                  </button>
                </div>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => pick(onToggleBlock)}
                  className={`${itemClass} text-brand-text hover:bg-brand-muted/15`}
                >
                  <span className="w-3.5 shrink-0" />
                  {isBlocked ? t('chat.unblock', 'Unblock') : t('chat.block', 'Block')}
                </button>

                {(roles.length > 0 || canDelete) && (
                  <p className="px-3 pt-2 pb-1 mt-1 border-t border-brand-muted/15 text-[10px] font-bold uppercase tracking-wider text-brand-muted">
                    {actorRole === 'admin' ? t('roles.adminTools', 'Admin tools') : t('roles.modTools', 'Moderator tools')}
                  </p>
                )}
                {actorRole === 'admin' && (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => pick(onEditProfile)}
                    className={`${itemClass} text-brand-text hover:bg-brand-muted/15`}
                  >
                    <span className="w-3.5 shrink-0" />
                    {t('admin.editProfile', 'Edit profile')}
                  </button>
                )}
                {roles.map((role) => (
                  <button
                    key={role}
                    type="button"
                    disabled={isPending}
                    onClick={() => pick(() => onChangeRole(role))}
                    className={`${itemClass} text-brand-text hover:bg-brand-muted/15`}
                  >
                    {roleIcon(role)}
                    {roleLabel(role)}
                  </button>
                ))}
                {canDelete && (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => setConfirmingDelete(true)}
                    className={`${itemClass} text-danger hover:bg-brand-muted/15`}
                  >
                    <span className="w-3.5 shrink-0" />
                    {t('roles.deleteUser', 'Delete user')}
                  </button>
                )}
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
