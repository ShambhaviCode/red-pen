// Small shared helpers. env holds what every part of the page needs to know.
export const env = { live: false, moods: false, calls: false, lang: 'en', country: 'IN', work: () => {} };
export const $ = (id) => document.getElementById(id);
/** For dates: English follows the country, so India reads 1 January and not January 1. */
export const locale = () => (env.lang === 'en' ? `en-${env.country}` : env.lang);
export const still = matchMedia('(prefers-reduced-motion: reduce)');
export const wait = (ms) => new Promise((r) => setTimeout(r, still.matches ? 0 : ms));
export const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* storage is off */ } },
};

export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v; // fixed markup only, never text from a bill
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.filter((k) => k !== null && k !== undefined && k !== false));
  return el;
}

export async function api(path, payload) {
  const raw = payload instanceof FormData || payload instanceof Blob;
  let res;
  try {
    res = await fetch(`api/${path}`, { method: 'POST', body: raw ? payload : JSON.stringify(payload), headers: payload instanceof FormData ? {} : { 'Content-Type': raw ? payload.type : 'application/json' } });
  } catch { throw new Error('No connection. Check your internet, then try again.'); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || 'The server did not answer. Try again.'), { status: res.status });
  env.work(path, res.headers.get('X-Work'));
  return data;
}

let toastTimer;
export function toast(message, problem = false) {
  const t = $('toast');
  t.textContent = message;
  // Inside an open dialog the page behind can't be seen, so the message goes on top of it.
  ([...document.querySelectorAll('dialog[open]')].at(-1) || document.body).append(t);
  t.classList.add('on');
  if (problem) t.animate([{ marginLeft: '0' }, { marginLeft: '-18px' }, { marginLeft: '16px' }, { marginLeft: '-10px' }, { marginLeft: '0' }], { duration: still.matches ? 0 : 320, delay: 160 });
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('on'), 5600);
}

/** An empty box: say what is missing, and put the cursor there. */
export function nudge(field, message) {
  toast(message);
  field.focus();
  field.animate([{ transform: 'none' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: still.matches ? 0 : 260 });
}

/** Words settle in one after another, like ink drying. */
export function reveal(el, text) {
  if (still.matches) return void (el.textContent = text);
  el.replaceChildren(...text.split(/(\s+)/).map((w, i) => (w.trim() ? h('span', { class: 'word', style: `--i:${Math.min(i / 2, 44)}` }, w) : w)));
}

import { money } from './currency.js';
import { calendarText } from './ics.js';
export { money };
/** Whole amounts without the .00, for plans and big numbers. */
export const tidy = (n, cur) => money(n, cur).replace(/[.,]00(?=\D*$)/, '');
export const MIC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><rect x="8.5" y="2.5" width="7" height="12" rx="3.5" fill="currentColor"/><path d="M5 11.5a7 7 0 0 0 14 0M12 18.5v3"/></svg>';
export const BARS = '<span class="bars"><i></i><i></i><i></i></span>';

/** Shows a notification when the person allowed it, and always a message on the page. */
export async function alertUser(title, body) {
  toast(`${title} ${body}`);
  if (globalThis.Notification?.permission !== 'granted') return;
  try { (await navigator.serviceWorker.register('sw.js')).showNotification(title, { body, tag: title }); } catch { try { new Notification(title, { body }); } catch { /* the message on the page is enough */ } }
}

export function saveFile(name, blob) {
  const url = URL.createObjectURL(blob), a = h('a', { href: url, download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
/** A calendar file for one reminder. */
export const remindMe = (name, what) => saveFile(name, new Blob([calendarText(what)], { type: 'text/calendar' }));
