import i18n from '../i18n';
import { ApiError } from '../lib/api';

//backend error texts are english only, so statuses we know get a translated text instead
export const errorMessage = (err: unknown) => {
  if (err instanceof ApiError && err.status === 403) {
    return i18n.t('common.forbidden', "You're not allowed to do that.");
  }
  return err instanceof Error ? err.message : i18n.t('common.genericError', 'Something went wrong');
};
