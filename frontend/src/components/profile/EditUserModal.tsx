import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { TextArea } from '../ui/TextArea';
import { Button } from '../ui/Button';

const NAME_MAX = 20; //same limits as backend UpdateProfileDto
const BIO_MAX = 160;

interface EditUserModalProps {
  username: string;
  initialName: string;
  initialBio: string;
  onClose: () => void;
  onSave: (displayName: string, bio: string) => Promise<void>; //rejects with the api error
}

//admin fixing someone elses display name / bio. only mounted while open, so the fields start fresh every time
export const EditUserModal: React.FC<EditUserModalProps> = ({ username, initialName, initialBio, onClose, onSave }) => {
  const { t } = useTranslation();
  const [name, setName] = useState(initialName);
  const [bio, setBio] = useState(initialBio);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);
    try {
      await onSave(name.trim(), bio.trim());
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.genericError', 'Something went wrong'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal isOpen onClose={onClose} title={t('admin.editTitle', 'Edit @{{username}}', { username })}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label={t('settings.displayName', 'Display name')}
          value={name}
          maxLength={NAME_MAX}
          placeholder={username}
          onChange={(e) => setName(e.target.value)}
          autoFocus
        />
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-brand-text/80 uppercase tracking-wider">
            {t('settings.bio', 'Bio')}
          </label>
          <TextArea value={bio} maxLength={BIO_MAX} rows={3} onChange={(e) => setBio(e.target.value)} />
          <p className="text-[10px] text-brand-muted text-right">{BIO_MAX - bio.length}</p>
        </div>
        <p className="text-[11px] text-brand-muted break-words">
          {t('admin.editHint', 'An empty display name keeps the current one.')}
        </p>
        {error && <p className="text-xs font-semibold text-danger break-words">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" size="sm" onClick={onClose} className="shrink-0 whitespace-nowrap">
            {t('feed.cancel', 'Cancel')}
          </Button>
          <Button type="submit" size="sm" disabled={isSaving} className="shrink-0 whitespace-nowrap">
            {t('quickActions.save', 'Save')}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
