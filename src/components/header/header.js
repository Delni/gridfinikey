import header from './header.html?raw';
import { refreshLanguage } from '../../i18n.js';

export const createHeader = () => {
  const template = document.createElement('template');
  template.innerHTML = header;
  const component = template.content.cloneNode(true);
  const langButtons = component.querySelectorAll('optgroup button');

  langButtons.forEach(button => {
    const currentLang = navigator.language || navigator.userLanguage;
    if (button.dataset.value === currentLang) {
      button.setAttribute('aria-pressed', 'true');
    }
    button.addEventListener('click', async () => {
      button.parentElement?.querySelectorAll('[aria-pressed]').forEach(btn => {
          btn.removeAttribute('aria-pressed');
      });
      await refreshLanguage(button.dataset.value).finally(() => {
        button.setAttribute('aria-pressed', 'true');
      });
    });
  });
  return component;
};
