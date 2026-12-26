// Country and language, searchable, switchable at any moment and independent of each other.
import { $, h, env, store } from './kit.js';
import { ALL_COUNTRIES, countryName, currencyOf, LANGUAGES, languageName, ownName, usualLanguage } from './world.js';

const plain = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
export function firstPlace() {
  const tag = navigator.language || 'en', region = new Intl.Locale(tag).maximize().region;
  const country = store.get('redpen.country') || region, lang = store.get('redpen.lang') || tag.split('-')[0];
  env.country = ALL_COUNTRIES.includes(country) ? country : 'IN';
  env.lang = LANGUAGES.includes(lang) ? lang : 'en';
}

export function worldPicker(onChange) {
  const label = () => { $('place').replaceChildren(h('span', { class: 'place-country', 'data-raw': true }, `${countryName(env.country)}, `), h('span', { 'data-raw': true }, ownName(env.lang))); };
  const set = (what, value) => {
    env[what] = value;
    store.set(what === 'lang' ? 'redpen.lang' : 'redpen.country', value);
    label();
    draw();
    onChange(what);
  };
  const countries = ALL_COUNTRIES.map((c) => ({ c, name: countryName(c) })).sort((a, b) => a.name.localeCompare(b.name));
  function draw() {
    const find = plain($('worldFind').value.trim()), usual = usualLanguage(env.country);
    const hit = (...names) => !find || names.some((n) => plain(n).includes(find));
    const row = (on, main, extra, attrs, act) => h('button', { type: 'button', 'aria-pressed': String(on), 'data-raw': true, onclick: act, ...attrs }, h('b', {}, main), h('small', {}, extra));
    const cs = countries.filter(({ c, name }) => hit(name, c, currencyOf(c))).sort((a, b) => (b.c === env.country) - (a.c === env.country)); // yours first
    const ls = [usual, ...LANGUAGES.filter((l) => l !== usual)].filter((l) => hit(ownName(l), languageName(l), l));
    $('countryList').replaceChildren(...cs.map(({ c, name }) => row(c === env.country, name, currencyOf(c), { 'data-country': c }, () => set('country', c))));
    $('langList').replaceChildren(...ls.map((l) => row(l === env.lang, ownName(l), l === usual && !find ? `${languageName(l)}, common in ${countryName(env.country)}` : languageName(l), { 'data-lang': l, lang: l === 'od' ? 'or' : l }, () => set('lang', l))));
    $('worldNone').hidden = Boolean(cs.length || ls.length);
  }
  $('worldFind').oninput = draw;
  // Drawn while nothing else is going on, so it opens at once.
  (globalThis.requestIdleCallback || setTimeout)(draw);
  $('place').onclick = () => { if ($('worldFind').value || !$('langList').childElementCount) { $('worldFind').value = ''; draw(); } $('world').showModal(); };
  label();
  return set;
}
