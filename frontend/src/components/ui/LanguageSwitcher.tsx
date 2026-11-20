import React from 'react';
import { useTranslation } from 'react-i18next';
import { LANGUAGES } from '../../i18n';

//compact EN/DE/RU toggle for logged out pages (login, privacy, terms),
//logged in users get the full LanguageSelectorCard in settings.
//segmented buttons instead of a dropdown: no popover/stacking issues next to the card
export const LanguageSwitcher: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { t, i18n } = useTranslation();
  const current = LANGUAGES.find((l) => i18n.resolvedLanguage?.startsWith(l.code))?.code ?? 'en';

  return (
    <div
      role="group"
      aria-label={t('auth.language', 'Language')}
      className={`inline-flex shrink-0 rounded-xl border border-brand-muted/30 bg-brand-surface p-0.5 ${className}`}
    >
      {LANGUAGES.map((lang) => {
        const active = lang.code === current;
        return (
          <button
            key={lang.code}
            type="button"
            lang={lang.code}
            title={lang.label}
            aria-label={lang.label}
            aria-pressed={active}
            onClick={() => i18n.changeLanguage(lang.code)} //detector caches it in localStorage
            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors duration-150 ${
              active
                ? 'bg-brand-accent/15 text-brand-accent'
                : 'text-brand-muted hover:text-brand-text hover:bg-brand-muted/15'
            }`}
          >
            {lang.short}
          </button>
        );
      })}
    </div>
  );
};
