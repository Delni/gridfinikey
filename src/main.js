import './style.css'
import { createHeader } from './components/header/header.js';
import { initI18n } from './i18n.js';

document.querySelector("#app").append(createHeader())
await initI18n();
