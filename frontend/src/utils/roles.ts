import type { UserRole } from '../types/user';

//mods and admins can delete anyones posts/comments (backend usersService.isStaff)
export const isStaff = (role?: UserRole) => role === 'mod' || role === 'admin';

//which roles the viewer may give the target, same rules as backend admin.service changeRole:
//admin -> any other role, mod -> only user => mod, everyone else -> nothing
export const assignableRoles = (actor?: UserRole, target?: UserRole): UserRole[] => {
  if (!target) return [];
  if (actor === 'admin') return (['user', 'mod', 'admin'] as const).filter((r) => r !== target);
  if (actor === 'mod' && target === 'user') return ['mod'];
  return [];
};
