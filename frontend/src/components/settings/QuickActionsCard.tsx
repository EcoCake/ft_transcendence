import React from 'react';
import { useTranslation } from 'react-i18next';
import { SectionCard } from '../ui/SectionCard';
import { Button } from '../ui/Button';

interface QuickActionsCardProps {
  onSave: () => void;
  onLogout?: () => void;
}

export const QuickActionsCard: React.FC<QuickActionsCardProps> = ({
  onSave,
  onLogout,
}) => {
  const { t } = useTranslation();

  return (
    <SectionCard
      title="QUICK ACTIONS"
      description="Account shortcuts"
    >
      <div className="flex flex-col gap-3">
        <Button variant="primary" size="md" onClick={onSave}>
          {t('save')}
        </Button>
        <Button variant="secondary" size="md" onClick={onLogout}>
          {t('logout')}
        </Button>
      </div>
    </SectionCard>
  );
};