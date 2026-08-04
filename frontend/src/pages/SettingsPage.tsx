import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { UserProfileCard } from '../components/profile/UserProfileCard';
import { QuickActionsCard } from '../components/settings/QuickActionsCard';
import { LanguageSelectorCard } from '../components/settings/LanguageSelectorCard';
import { SecuritySettingsCard } from '../components/settings/SecuritySettingsCard';
import { Toast } from '../components/ui/Toast';

export const SettingsPage: React.FC = () => {
  const { t } = useTranslation();
  const [is2FAEnabled, setIs2FAEnabled] = useState(true);
  const [showToast, setShowToast] = useState(false);

  return (
    <div className="space-y-6">
      <UserProfileCard />
      <SecuritySettingsCard is2FAEnabled={is2FAEnabled} onToggle2FA={setIs2FAEnabled} />
      <LanguageSelectorCard />
      <QuickActionsCard onSave={() => setShowToast(true)} />

      {showToast && (
        <Toast
          message={t('auth.savedSuccess', 'Settings saved successfully!')}
          type="success"
          onClose={() => setShowToast(false)}
        />
      )}
    </div>
  );
};
