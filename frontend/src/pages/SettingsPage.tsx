import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { UserProfileCard } from '../components/profile/UserProfileCard';
import { QuickActionsCard } from '../components/settings/QuickActionsCard';
import { LanguageSelectorCard } from '../components/settings/LanguageSelectorCard';
import { SecuritySettingsCard } from '../components/settings/SecuritySettingsCard';
import { ProfileSettingsCard } from '../components/settings/ProfileSettingsCard';
import { Toast } from '../components/ui/Toast';
import { useAuth } from '../hooks/useAuth';
import { useTwoFactor } from '../hooks/useTwoFactor';

export const SettingsPage: React.FC = () => {
  const { t } = useTranslation();
  const { user, logout, updateProfile } = useAuth();
  const twoFactor = useTwoFactor();
  const [showToast, setShowToast] = useState(false);

  //RequireAuth sees user go null and redirects to /login on its own
  const handleLogout = () => {
    logout().catch(console.error);
  };

  return (
    <div className="space-y-6">
      <UserProfileCard />
      {user && (
        <ProfileSettingsCard
          user={user}
          onSave={updateProfile}
          onSaved={() => setShowToast(true)}
        />
      )}
      <SecuritySettingsCard
        is2FAEnabled={twoFactor.isEnabled}
        step={twoFactor.step}
        qrCodeDataUrl={twoFactor.qrCodeDataUrl}
        error={twoFactor.error}
        isBusy={twoFactor.isBusy}
        onStartSetup={twoFactor.startSetup}
        onStartDisable={twoFactor.startDisable}
        onSubmitCode={twoFactor.submitCode}
        onCancel={twoFactor.cancel}
      />
      <LanguageSelectorCard />
      <QuickActionsCard onLogout={handleLogout} />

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
