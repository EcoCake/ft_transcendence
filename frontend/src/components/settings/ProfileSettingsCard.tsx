import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SectionCard } from '../ui/SectionCard';
import { Input } from '../ui/Input';
import { TextArea } from '../ui/TextArea';
import { Button } from '../ui/Button';
import type { CurrentUser, UpdateProfilePayload } from '../../types/user';

//limits mirror backend UpdateProfileDto
const DISPLAY_NAME_MAX = 20;
const BIO_MAX = 160;

interface ProfileSettingsCardProps {
  user: CurrentUser;
  onSave: (data: UpdateProfilePayload) => Promise<void>;
  onSaved: () => void;
}

export const ProfileSettingsCard: React.FC<ProfileSettingsCardProps> = ({
  user,
  onSave,
  onSaved,
}) => {
  const { t } = useTranslation();
  const [displayName, setDisplayName] = useState(user.displayName ?? '');
  const [bio, setBio] = useState(user.bio ?? '');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isDirty =
    displayName.trim() !== (user.displayName ?? '') || bio.trim() !== (user.bio ?? '');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isDirty || isSaving) return;

    setIsSaving(true);
    setError(null);
    try {
      //backend cant set displayName back to null and treats "" as a real name
      //(posts would show a blank author), so an emptied field falls back to the
      //username, which is what gets shown when theres no display name anyway
      await onSave({
        displayName: displayName.trim() || user.username,
        bio: bio.trim(),
      });
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('settings.saveError', 'Could not save changes'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SectionCard
      title={t('settings.profileTitle', 'PROFILE')}
      description={t('settings.profileDescription', 'How you appear to other people')}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label={t('settings.displayName', 'Display name')}
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          maxLength={DISPLAY_NAME_MAX}
          placeholder={user.username}
        />
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-brand-text/80 uppercase tracking-wider">
            {t('settings.bio', 'Bio')}
          </label>
          <TextArea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            maxLength={BIO_MAX}
            rows={3}
            placeholder={t('profile.addBio', 'Click here to add a Bio.')}
          />
          <p className="text-[11px] text-brand-muted text-right font-mono">
            {BIO_MAX - bio.length}
          </p>
        </div>

        {error && (
          <p className="text-xs font-semibold text-danger break-words" role="alert">
            {error}
          </p>
        )}

        <Button type="submit" variant="primary" size="md" disabled={!isDirty || isSaving} className="w-full">
          {t('quickActions.save', 'Save')}
        </Button>
      </form>
    </SectionCard>
  );
};
