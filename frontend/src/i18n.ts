import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import en from './locales/en.json';
import de from './locales/de.json';
import ru from './locales/ru.json';

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({

	detection: {
  	order: ['localStorage', 'navigator'],
  	caches: ['localStorage'], // saves choice in browser storage
				},
    resources: {
      en: { translation: en },
      de: { translation: de },
      ru: { translation: ru },
    },
    lng: localStorage.getItem('app_lang') || 'en',
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false,
    },
  });

export default i18n;