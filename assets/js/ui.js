// Felles for forsiden og Swagger-siden: språk, utseende og kopiering.
import { T } from './i18n.js';

const root = document.documentElement;
const original = new Map(); // norsk tekst fra HTML-en
export const lang = () => root.lang;
export const t = (key) => T[root.lang]?.[key] ?? T.nb[key] ?? original.get(key) ?? key;
const save = (k, v) => { try { localStorage.setItem(`oa-${k}`, v); } catch { /* lagring er sperret */ } };

function apply() {
  root.dir = root.lang === 'ar' ? 'rtl' : 'ltr';
  for (const el of document.querySelectorAll('[data-t]')) {
    if (!original.has(el.dataset.t)) original.set(el.dataset.t, el.textContent);
    el.textContent = t(el.dataset.t);
  }
  for (const el of document.querySelectorAll('[data-t-aria]')) {
    if (!original.has(el.dataset.tAria)) original.set(el.dataset.tAria, el.getAttribute('aria-label'));
    el.setAttribute('aria-label', t(el.dataset.tAria));
  }
  for (const b of document.querySelectorAll('[data-lang]')) b.setAttribute('aria-pressed', b.dataset.lang === root.lang);
}

export function start(onLanguage = () => {}) {
  apply();
  for (const b of document.querySelectorAll('[data-lang]')) {
    b.addEventListener('click', () => { root.lang = b.dataset.lang; save('lang', root.lang); apply(); onLanguage(); });
  }
  document.getElementById('theme').addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'natt' ? 'lys' : 'natt';
    save('theme', root.dataset.theme);
  });
  document.getElementById('aar').textContent = new Date().getFullYear();
}

export async function copy(button, text) {
  let key = 'copied';
  try { await navigator.clipboard.writeText(text); } catch { key = 'copyFail'; }
  button.textContent = t(key);
  setTimeout(() => { button.textContent = t('copy'); }, 1600);
}
