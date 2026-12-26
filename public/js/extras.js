// Limits, bank match and voice notes: the parts that sit around a checked bill.
import { $, h, env, api, toast, money, store, alertUser, nudge, remindMe, saveFile } from './kit.js';
import { limits, setLimit, spent, against, waiting, parseDebit, asCsv } from './money.js';
import { currencyOf } from './world.js';
import { CURRENCIES, currencyName, digits, roundTo, readNumber } from './currency.js';
import { convert } from './rates.js';
import { record, micProblem, toWav } from './voice.js';
import * as spike from './spike.js';

// Samples only count towards a limit in the demo, never next to real bills.
const real = () => spike.all().filter((b) => !env.live || !b.sample);
const num = (v, cur) => readNumber(v, digits(cur)) ?? NaN;
/** The rate feed asks for this link wherever its numbers are shown. */
export const ratesFrom = () => h('a', { class: 'rates', href: 'https://www.exchangerate-api.com', target: '_blank', rel: 'noopener' }, 'Rates By Exchange Rate API');

// ---- Limits ---------------------------------------------------------------------------------
/** A line for the result screen: what paying this bill does to the month. */
export function limitLine(id, bill) {
  const limit = limits()[bill.currency], state = against(limit, spent(real().filter((b) => b.id !== id), bill.currency), bill.total || 0);
  if (!state) return null;
  const words = state.level === 'over' ? `This bill takes you ${money(-state.left, bill.currency)} over your monthly limit of ${money(limit, bill.currency)}.` : `After this bill, ${money(state.left, bill.currency)} of your ${money(limit, bill.currency)} monthly limit is left.`;
  return h('p', { class: `limit-line ${state.level}` }, words);
}

/** Speaks up once per month when a limit gets close, and again when it is crossed. */
export function watchLimit(currency) {
  const limit = limits()[currency], state = against(limit, spent(real(), currency));
  if (!state || state.level === 'ok') return;
  const key = `redpen.told.${currency}`, stamp = `${new Date().getFullYear()}-${new Date().getMonth()} ${limit} ${state.level}`;
  if (store.get(key) === stamp) return;
  store.set(key, stamp);
  alertUser(state.level === 'over' ? 'You’re over your limit.' : 'Close to your limit.', `${money(state.sum, currency)} of ${money(limit, currency)} is spent this month.`);
}

export function budgetBox(redraw) {
  const all = limits(), bills = real(), used = [...new Set([...Object.keys(all), ...bills.map((b) => b.bill.currency)])];
  const rows = used.map((c) => {
    const sum = spent(bills, c), state = against(all[c], sum);
    return h('div', { class: `budget ${state?.level || ''}` }, h('div', {}, h('b', { 'data-raw': true }, money(sum, c)), h('span', {}, state ? `of ${money(all[c], c)} this month` : 'this month')),
      state ? h('div', { class: 'ink-bar' }, h('i', { style: `--w:${Math.min(1, state.share)}` })) : null);
  });
  const mine = currencyOf(env.country), codes = CURRENCIES;
  const pick = h('select', { 'aria-label': 'Currency' }, ...codes.map((c) => h('option', { value: c, title: currencyName(c) }, c)));
  pick.value = used.includes(mine) || !used.length ? mine : used[0];
  const field = h('input', { inputmode: 'decimal', 'aria-label': 'Monthly limit', placeholder: 'Amount' });
  field.value = all[pick.value] ?? '';
  pick.onchange = () => { if (all[pick.value]) field.value = all[pick.value]; };
  const form = h('form', { class: 'limit-form', onsubmit: async (e) => {
    e.preventDefault();
    const v = field.value.trim() ? num(field.value, pick.value) : 0;
    if (!(v >= 0)) return toast('The limit has to be a number.', true);
    if (!v && !all[pick.value]) return nudge(field, 'Type an amount first.');
    setLimit(pick.value, v);
    toast(v ? 'Limit set. I’ll speak up at 80%.' : 'Limit removed.');
    if (v && globalThis.Notification?.permission === 'default') await Notification.requestPermission().catch(() => {});
    redraw();
    watchLimit(pick.value);
  } }, field, pick, h('button', { class: 'plate small' }, 'Set'));
  return h('section', { class: 'budgets' }, h('h3', {}, 'Monthly limit'), h('p', {}, 'One amount for the month, and a warning at 80%'), ...rows, form);
}

// ---- Refunds on the way ---------------------------------------------------------------------
export function lateRefunds() {
  const late = waiting(real()).filter((b) => b.late);
  if (late.length) alertUser('A refund is late.', late.length === 1 ? `${money(late[0].asked.amount, late[0].bill.currency)} from ${late[0].bill.shop} hasn’t arrived.` : `${late.length} refunds haven’t arrived yet.`);
}
export const calendar = (b) => remindMe('refund-reminder.ics', { id: b.id, day: new Date(b.asked.due).toLocaleDateString('en-CA'), title: `Did ${money(b.asked.amount, b.bill.currency)} come back from ${b.bill.shop}?` });
export const exportBills = () => saveFile('red-pen-bills.csv', new Blob([`\ufeff${asCsv(spike.all())}`], { type: 'text/csv' }));

// ---- Bank message ---------------------------------------------------------------------------
export function bankBox(bill) {
  const out = h('p', { class: 'bank-out', 'aria-live': 'polite' });
  const field = h('textarea', { rows: 3, maxlength: 1000, 'aria-label': 'Bank or UPI message' });
  const form = h('form', { onsubmit: async (e) => {
    e.preventDefault();
    const hit = parseDebit(field.value, bill.currency), home = bill.currency, diff = hit && roundTo(hit.amount - (bill.total ?? 0), digits(home));
    out.className = 'bank-out';
    if (!hit) out.textContent = 'I couldn’t find an amount in that message.';
    else if (hit.credit) out.textContent = `That says ${money(hit.amount, hit.currency)} came in, not out.`;
    else if (hit.currency !== home) {
      const fair = await convert(bill.total ?? 0, home, hit.currency);
      if (!fair) { out.textContent = `The bank took ${money(hit.amount, hit.currency)} for ${money(bill.total ?? 0, home)}. I have no exchange rate for that today.`; return; }
      const extra = roundTo(hit.amount - fair, digits(hit.currency)), share = (extra / fair) * 100;
      out.classList.add(share > 1 ? 'bad' : 'good');
      out.replaceChildren(share > 1 ? `At today’s rate this is ${money(fair, hit.currency)}. The bank took ${money(hit.amount, hit.currency)}, so the exchange cost you about ${money(extra, hit.currency)}, or ${share.toFixed(1)}%. A card with no foreign fee would save you that.` : `That’s a fair exchange rate. ${money(bill.total ?? 0, home)} is about ${money(fair, hit.currency)} today.`, ratesFrom());
    }
    else if (Math.abs(diff) < 0.01) { out.classList.add('good'); out.textContent = `It matches. The bank took exactly ${money(hit.amount, bill.currency)}.`; }
    else { out.classList.add('bad'); out.textContent = diff > 0 ? `The bank took ${money(hit.amount, bill.currency)}. That’s ${money(diff, bill.currency)} more than the bill.` : `The bank took ${money(hit.amount, bill.currency)}. That’s ${money(-diff, bill.currency)} less than the bill.`; }
  } }, h('p', { class: 'fine' }, 'Paste the SMS or app message about this payment. It stays on your device.'), field, h('button', { class: 'plate white' }, 'Compare'), out);
  return h('details', { class: 'bank' }, h('summary', {}, 'Check what the bank took'), form);
}

// ---- A voice note in your own voice ---------------------------------------------------------
export const CONSENT = 'This is my own voice, and I agree to Red Pen using it to make this voice note.';
let voice = null; // kept in memory only, and gone when the page closes
export function voiceNote(words, lang, share) {
  if (!env.live) return toast('Voice notes need the live app with a Sarvam key.');
  let stop = null;
  const body = $('noteBody'), close = () => { stop?.().catch(() => {}); stop = null; };
  $('note').onclose = close;
  const make = async () => {
    body.replaceChildren(h('h2', {}, 'Making your voice note'), h('p', {}, 'This can take up to a minute.'), h('div', { class: 'making', html: '<span class="bars"><i></i><i></i><i></i></span>' }));
    try {
      const form = new FormData();
      form.set('voice', voice, 'voice.wav');
      form.set('text', words);
      form.set('language', lang);
      const { audio } = await api('voicenote', form), bytes = Uint8Array.from(atob(audio), (c) => c.charCodeAt(0)), file = new File([bytes], 'ai-voice-note.mp3', { type: 'audio/mpeg' });
      body.replaceChildren(h('h2', {}, 'Your voice note'), h('audio', { controls: true, src: URL.createObjectURL(file) }), h('p', { class: 'fine' }, 'Made with AI from your voice. Tell people that if they ask.'),
        h('div', { class: 'row-buttons' }, h('button', { class: 'plate', type: 'button', onclick: async () => {
          if (navigator.canShare?.({ files: [file] })) { try { return await navigator.share({ files: [file] }); } catch (err) { if (err.name === 'AbortError') return; } }
          saveFile('ai-voice-note.mp3', file);
          toast('Saved to your downloads. Attach it in the support chat.');
        } }, 'Send it'), h('button', { class: 'quiet', type: 'button', onclick: () => { voice = null; ask(); } }, 'Record again')));
    } catch (err) { voice = null; ask(); toast(err.message, true); }
  };
  const ask = () => {
    const button = h('button', { class: 'plate', type: 'button' }, 'Start recording');
    const finish = async () => {
      const end = stop;
      stop = null;
      button.disabled = true;
      try { voice = await toWav(await end()); make(); } catch (err) { toast(micProblem(err), true); ask(); }
    };
    button.onclick = async () => {
      if (stop) return finish();
      try { stop = await record({ seconds: 14, onLevel: (v) => button.style.setProperty('--loud', v), onLimit: finish }); button.textContent = 'Stop, I’ve read it'; button.classList.add('recording'); } catch (err) { toast(micProblem(err), true); }
    };
    body.replaceChildren(h('h2', {}, 'Say it in your own voice'), h('p', {}, 'Read this out loud. I’ll use it to speak your message, even in a language you don’t speak.'), h('blockquote', { class: 'consent', lang: 'en' }, CONSENT), h('div', { class: 'row-buttons' }, button),
      h('p', { class: 'fine' }, 'Only record yourself. The recording goes to Sarvam to make this note, and this app doesn’t keep it.'));
  };
  voice ? make() : ask();
  $('note').showModal();
}

// ---- Their voice note, in your language -----------------------------------------------------
const lengthOf = (file) => new Promise((ok) => { const m = document.createElement(file.type.startsWith('video/') ? 'video' : 'audio'), url = URL.createObjectURL(file), end = (n) => { URL.revokeObjectURL(url); ok(n); }; m.preload = 'metadata'; m.onloadedmetadata = () => end(m.duration); m.onerror = () => end(NaN); m.src = url; });
export function theirReply() {
  const out = h('div', { 'aria-live': 'polite' }), field = h('input', { type: 'file', accept: 'audio/*,video/*', hidden: true }), pick = h('button', { class: 'plate white', type: 'button', onclick: () => field.click() }, 'Choose the voice note');
  const show = (...kids) => out.replaceChildren(...kids);
  field.onchange = async () => {
    const file = field.files[0];
    field.value = '';
    if (!file) return;
    if (!env.live) return toast('Translating a voice note needs the live app with a Sarvam key.');
    if (file.size > 4e6) return toast('Keep it under 4 MB. A voice note of two minutes fits.', true);
    if ((await lengthOf(file)) > 125) return toast('Keep it under two minutes.', true);
    pick.disabled = true;
    const bar = h('i'), wait = h('p', {}, 'Sending the clip');
    show(wait, h('div', { class: 'ink-bar' }, bar));
    try {
      const form = new FormData();
      form.set('clip', file, file.name);
      form.set('language', env.lang);
      const { id, language } = await api('dub', form), until = Date.now() + 12 * 6e4;
      wait.textContent = 'Translating it. This takes a few minutes, and you can keep using the page.';
      for (let d = {}; !d.done;) {
        if (Date.now() > until) throw new Error('That is taking too long. Try a shorter clip.');
        await new Promise((r) => setTimeout(r, globalThis.redpenPoll || 6000));
        const res = await fetch(`api/dub?id=${encodeURIComponent(id)}`);
        d = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(d.error || 'The server did not answer. Try again.');
        env.work('dub', res.headers.get('X-Work'));
        bar.style.setProperty('--w', Math.max(0.03, (d.progress || 0) / 100));
        if (d.done) {
          show(h('p', { class: 'fine' }, language === env.lang ? 'Translated by AI and spoken in a standard voice, not theirs.' : 'Sarvam can’t dub into your language yet, so this is in English.'), h('audio', { controls: true, src: d.audio }), d.words ? h('blockquote', { class: 'their-words', lang: language }, d.words) : null);
          if (document.hidden || !out.isConnected) alertUser('Their voice note is ready.', 'You can listen to it in your language now.');
        }
      }
    } catch (err) { show(h('p', { class: 'bank-out bad' }, err.message)); }
    pick.disabled = false;
  };
  return h('details', { class: 'bank' }, h('summary', {}, 'Hear their voice note in your language'), h('p', { class: 'fine' }, 'Did the shop or landlord send a voice note or a short video you can’t follow? Add it here. It goes to Sarvam to be translated.'), field, pick, out);
}
