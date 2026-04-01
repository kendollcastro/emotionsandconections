import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import enTranslation from './en.json';
import esTranslation from './es.json';

const resources = {
    en: {
        translation: enTranslation
    },
    es: {
        translation: esTranslation
    }
};

i18n
    .use(LanguageDetector)
    .use(initReactI18next)
    .init({
        resources,
        fallbackLng: 'es', // Default to Spanish as requested
        interpolation: {
            escapeValue: false // not needed for react as it escapes by default
        }
    });

export default i18n;
