import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { UserProfileCard } from '../components/profile/UserProfileCard';
import { QuickActionsCard } from '../components/settings/QuickActionsCard';
import { LanguageSelectorCard } from '../components/settings/LanguageSelectorCard';
import { SecuritySettingsCard } from '../components/settings/SecuritySettingsCard';
import { FeedSection } from '../components/feed/FeedSection';
import { Toast } from '../components/ui/Toast';

export const Dashboard: React.FC = () => {
  const { t } = useTranslation();
  const [is2FAEnabled, setIs2FAEnabled] = useState(true);
  const [showToast, setShowToast] = useState(false);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 w-full min-w-0">
      <div className="lg:col-span-2 space-y-6 min-w-0">
        <UserProfileCard />
        <FeedSection />
      </div>

      <div className="space-y-6">
        <QuickActionsCard onSave={() => setShowToast(true)} />
        <LanguageSelectorCard />
        <SecuritySettingsCard
          is2FAEnabled={is2FAEnabled}
          onToggle2FA={setIs2FAEnabled}
        />
      </div>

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