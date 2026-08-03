import React, { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { SectionCard } from '../ui/SectionCard';

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'de', label: 'Deutsch' },
  { code: 'ru', label: 'Русский' },
];

export const LanguageSelectorCard: React.FC = () => {
  const { t, i18n } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Safe language matching (handles browser codes like 'en-US' -> 'en')
  const currentLang =
    LANGUAGES.find((l) => i18n.language?.startsWith(l.code)) || LANGUAGES[0];

  const handleSelectLanguage = (code: string) => {
    i18n.changeLanguage(code);
    localStorage.setItem('app_lang', code); // Persists language on reload
    setIsOpen(false);
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative z-20">
      <SectionCard
        title={t('settings.languageTitle', 'LANGUAGE')}
        description={t('settings.languageSubtitle', 'Interface language selection')}
      >
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            className="w-full flex items-center justify-between px-4 py-3 bg-brand-surface border border-brand-muted/20 rounded-xl text-sm font-semibold text-brand-text hover:bg-brand-surface/80 transition-colors focus:outline-none"
          >
            <span>{currentLang.label}</span>
            <span className="text-xs text-brand-muted">{isOpen ? '▲' : '▼'}</span>
          </button>

          {isOpen && (
            <div className="absolute left-0 right-0 top-full mt-2 py-1 bg-brand-surface border border-brand-muted/25 rounded-xl shadow-xl z-50 overflow-hidden">
              {LANGUAGES.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => handleSelectLanguage(lang.code)}
                  className={`w-full text-left px-4 py-2.5 text-sm font-medium transition-colors ${
                    currentLang.code === lang.code
                      ? 'text-brand-accent font-bold bg-brand-accent/10'
                      : 'text-brand-text hover:bg-brand-muted/10'
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </SectionCard>
    </div>
  );
};