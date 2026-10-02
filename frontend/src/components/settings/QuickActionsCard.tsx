import React from 'react';
import { useTranslation } from 'react-i18next';
import { SectionCard } from '../ui/SectionCard';
import { Button } from '../ui/Button';

interface QuickActionsCardProps {
  onLogout?: () => void;
}

//the old Save button here saved nothing, profile fields now save from
//ProfileSettingsCard and language/2fa apply immediately
export const QuickActionsCard: React.FC<QuickActionsCardProps> = ({ onLogout }) => {
  const { t } = useTranslation();

  return (
    <SectionCard
      title={t('quickActions.title', 'QUICK ACTIONS')}
      description={t('quickActions.description', 'Account shortcuts')}
    >
      <div className="flex flex-col gap-3">
        <Button variant="secondary" size="md" onClick={onLogout}>
          {t('quickActions.logout', 'Log Out')}
        </Button>
      </div>
    </SectionCard>
  );
};