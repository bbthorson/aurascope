
import translations from '@/locales/en.json';

type TranslationValue = string | number | { [key: string]: TranslationValue } | TranslationValue[];

export function useTranslation() {
  const t = (key: string, options?: { [key: string]: string | number }) => {
    const keys = key.split('.');
    let value: TranslationValue = translations;

    for (const k of keys) {
      if (value && typeof value === 'object' && k in value) {
        value = (value as { [key: string]: TranslationValue })[k];
      } else {
        return key;
      }
    }

    if (typeof value === 'string' && options) {
      Object.entries(options).forEach(([key, val]) => {
        value = (value as string).replace(`{{${key}}}`, String(val));
      });
    }

    return value;
  };

  return { t };
}
