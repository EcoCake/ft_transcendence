import React from 'react';
import { useTranslation } from 'react-i18next';
import { SectionCard } from '../ui/SectionCard';
import { Dropdown } from '../ui/Dropdown';

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'de', label: 'Deutsch' },
  { code: 'ru', label: 'Русский' },
];

export const LanguageSelectorCard: React.FC = () => {
  const { t, i18n } = useTranslation();

  const currentLang =
    LANGUAGES.find((l) => i18n.language?.startsWith(l.code)) || LANGUAGES[0];

  const handleSelectLanguage = (code: string) => {
    i18n.changeLanguage(code); //updates i18next and stores in localStorage automatically
  };

  return (
    <div className="relative z-20">
      <SectionCard
        title={t('settings.languageTitle', 'LANGUAGE')}
        description={t('settings.languageSubtitle', 'Interface language selection')}
      >
        <Dropdown
          options={LANGUAGES.map((lang) => ({ value: lang.code, label: lang.label }))}
          value={currentLang.code}
          onChange={handleSelectLanguage}
        />
      </SectionCard>
    </div>
  );
};
