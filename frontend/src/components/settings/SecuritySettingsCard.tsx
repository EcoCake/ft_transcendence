import React from 'react';
import { useTranslation } from 'react-i18next';
import { SectionCard } from '../ui/SectionCard';
import { Toggle } from '../ui/Toggle';

interface SecuritySettingsCardProps {
  is2FAEnabled: boolean;
  onToggle2FA: (enabled: boolean) => void;
}

export const SecuritySettingsCard: React.FC<SecuritySettingsCardProps> = ({
  is2FAEnabled,
  onToggle2FA,
}) => {
  const { t } = useTranslation();

  return (
    <SectionCard
      title={t('settings.securityTitle', 'SECURITY')}
      description={t('settings.securityDescription', 'Two-factor authentication preferences')}
      className="md:col-span-2"
    >
      <div>
        <Toggle
          enabled={is2FAEnabled}
          onChange={onToggle2FA}
          label={t('settings.enable2FA', 'Enable 2FA Verification')}
        />
      </div>
    </SectionCard>
  );
};