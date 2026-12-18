import header from './header.html?raw';

export const createHeader = () => {
  const template = document.createElement('template');
  template.innerHTML = header;
  const component = template.content.cloneNode(true);
  return component;
};
