import React from 'react';
import { useTranslation } from 'react-i18next';
import { SectionCard } from '../ui/SectionCard';
import { Dropdown } from '../ui/Dropdown';

export const LanguageSelectorCard: React.FC = () => {
  const { t, i18n } = useTranslation();

  const languageOptions = [
    { label: 'English', value: 'en' },
    { label: 'Deutsch', value: 'de' },
    { label: 'Русский', value: 'ru' },
  ];

  return (
    <SectionCard
      title={t('language')}
      description="Interface language selection"
    >
      <Dropdown
        options={languageOptions}
        value={i18n.language.slice(0, 2)}
        onChange={(lang) => i18n.changeLanguage(lang)}
        placeholder="Select Language"
      />
    </SectionCard>
  );
};