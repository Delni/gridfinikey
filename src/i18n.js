/**
 * Fetch translations for the specified language
 * @param {string} language - The language code (e.g., 'en', 'fr')
 * @returns {Promise<object>} - A promise that resolves to the translations object
 */
const fetchTranslations = async(language) => {
  return fetch(`/locales/${language}.json`)
    .then((response) => response.json());
};

/**
 * 
 * @param {object} translations - The translations object for the current language
 */
const applyLanguage = (translations) => {
  document.querySelectorAll('[data-i18n]').forEach((element) => {
    const key = element.getAttribute('data-i18n');
    const keys = key.split('.');
    let value = translations;
    keys.forEach((k) => {
      value = value[k];
    });
    if (value) {
      element.textContent = value;
    }
  });
};


export const initI18n = () => {
  const language = navigator.language || navigator.userLanguage || 'en';
  fetchTranslations(language).then(applyLanguage);
};
