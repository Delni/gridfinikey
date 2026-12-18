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
 * Apply the translations to the elements in the document that have data-i18n or data-i18n-value attributes
 * @param {object} translations - The translations object for the current language
 */
const applyLanguage = (translations) => {
  document.querySelectorAll('[data-i18n], [data-i18n-value]').forEach((element) => {
    const key = element.dataset.i18n || element.dataset.i18nValue;
    const isValue = element.dataset.i18nValue !== undefined;
    const keys = key.split('.');
    let value = translations;
    keys.forEach((k) => {
      value = value[k];
    });
    if (value) {
      if(isValue) {
        element.value = value;
      } else {
        element.textContent = value;
      }
    }
  });
};


export const initI18n = async () => {
  const language = navigator.language || navigator.userLanguage || 'en';
  await refreshLanguage(language);
};

/**
 * Refresh the language by fetching and applying the translations for the specified language
 * @param {string} language - The language code (e.g., 'en', 'fr')
 */
export const refreshLanguage = async (language) => {
  return fetchTranslations(language).then(applyLanguage).catch(console.warning);
};
