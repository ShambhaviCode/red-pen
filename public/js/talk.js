// The chat drawer: ask the pen about your spending, or practise a refund against a support agent.
import { subNotes } from './subs.js';
import { payNotes } from './payday.js';
import { waitNotes } from './wait.js';
import { $, h, env, api, toast, nudge, money, MIC, BARS, still } from './kit.js';
import { record, micProblem } from './voice.js';
import { digits, roundTo } from './currency.js';
import { summary, leaks, goal } from './money.js';
import { INDIAN, isRtl } from './world.js';
import { t } from './i18n.js';
import { confetti } from './card.js';
import { SAMPLES } from './samples.js';
import { check, toAsk, taxOnTop } from './check.js';
import * as spike from './spike.js';
import { ring, speaks, hear } from './call.js';

let mode = 'pen', level = 'busy', turns = [], busy = false, won = false, stopMic = null, session = 0, line = null, steady = false;
const LEVELS = { easy: 'Friendly', busy: 'In a rush', stubborn: 'Stubborn' };
let hooks;

/** The bill being argued about: the open one, or a sample. */
function dispute() {
  const open = hooks.current();
  if (open && toAsk(open.flags) > 0) return open;
  const bill = SAMPLES.mumbai.bill, { flags } = check(bill, (n) => money(n, bill.currency));
  return { bill, flags, sampled: true };
}
const amount = (d) => roundTo(toAsk(d.flags) + taxOnTop(d.flags), digits(d.bill.currency));

function notes() {
  if (mode === 'practice') { const d = dispute(); return `Order from ${d.bill.shop}. Total in dispute: ${money(amount(d), d.bill.currency)}.\n${d.flags.filter((f) => f.amount > 0 && !f.fine).map((f) => `- ${f.ask}`).join('\n')}`; }
  const open = hooks.current();
  return JSON.stringify({ all_bills_by_currency: summary(spike.all()), monthly_limits: hooks.limits(), subscriptions: subNotes(), payday_plan: payNotes(), waiting_a_day: waitNotes(), savings_goal: goal(), money_leaks: leaks(spike.all()).slice(0, 5), bill_open_now: open ? { shop: open.bill.shop, currency: open.bill.currency, items: open.bill.items, charges: open.bill.charges, total: open.bill.total, problems: open.flags.map((f) => ({ what: f.title, why: f.why, amount: f.amount, rule: f.rule })) } : null });
}

// Without a key the demo still answers, from fixed rules and in English.
function scripted(said) {
  if (mode === 'practice') {
    const d = dispute(), sum = money(amount(d), d.bill.currency), mine = turns.filter((x) => x.who === 'you').map((x) => x.text).join(' ');
    const number = /\d/.test(mine), reason = /because|twice|wrong|didn.t|did not|never|choose|chose|pick|add|extra|should|instead|only/i.test(mine), tries = turns.filter((x) => x.who === 'you').length;
    if (!number) return { reply: 'I’m sorry to hear that. Which charge do you mean, and how much was it?', tip: 'Start with the amount. Numbers are hard to brush off.' };
    if (!reason) return { reply: 'I can see that charge on your order. What’s wrong with it?', tip: 'Now say why, in one sentence.' };
    if (level === 'stubborn' && tries < 4) return { reply: tries < 3 ? 'That is a standard charge on our orders. Could I offer you a coupon instead?' : 'I understand, but I would need a good reason to change it.', tip: 'Stay calm. Say no to the coupon and repeat the amount.' };
    return { reply: `You’re right, I can see it. I’m sending ${sum} back to your original payment method.`, refund: true, tip: 'Clear amount, clear reason, calm tone. That works on real calls too.' };
  }
  const s = summary(spike.all()), all = Object.entries(s);
  if (!all.length) return { reply: 'You haven’t kept any bills yet, so I have nothing to gossip about. Check a bill first, then ask me again.' };
  const say = (f) => all.map(([c, x]) => f(x, c)).filter(Boolean).join(' ');
  if (/more|cheaper|cut|less|tip/i.test(said)) { const l = leaks(spike.all())[0]; return { reply: l ? `Start with ${l.name}. It has cost you ${money(l.sum, l.currency)} so far. ${l.tip}` : 'I can’t see a charge worth cutting yet. Check a few more bills and ask me again.' }; }
  if (/sav/i.test(said)) return { reply: say((x, c) => `You saved ${money(x.saved_in_total, c)}.`) };
  if (/back|refund/i.test(said)) return { reply: say((x, c) => `You got ${money(x.got_back, c)} back${x.waiting_for ? `, and you’re waiting for ${money(x.waiting_for, c)}` : ''}.`) };
  if (/fee|charge|deliver/i.test(said)) return { reply: say((x, c) => { const top = Object.entries(x.fees).sort((a, b) => b[1] - a[1])[0]; return top && `Extras cost you ${money(x.fees_total, c)}. The biggest was ${top[0]}, ${money(top[1], c)}.`; }) || 'No extra fees so far.' };
  if (/spen|month|limit|total|paid/i.test(said)) return { reply: say((x, c) => `You’ve paid ${money(x.paid_this_month, c)} this month across ${x.bills} ${x.bills === 1 ? 'bill' : 'bills'}.`) };
  return { reply: 'In the demo I can talk about your spending, your refunds and your fees. Ask me about one of those.' };
}

function bubble(turn) {
  const mine = turn.who === 'you', code = turn.lang || env.lang;
  const el = h('div', { class: `bubble ${mine ? 'mine' : mode === 'pen' ? 'pen-says' : 'agent'}`, lang: code, dir: isRtl(code) ? 'rtl' : 'ltr' }, h('p', {}, turn.text));
  if (!mine) {
    const play = h('button', { class: 'hear', 'aria-label': 'Hear it' }, h('span', { html: BARS, 'aria-hidden': 'true' }));
    play.onclick = () => hooks.talk(play, turn.text, code, () => hooks.voice(turn.script || turn.text, code, { role: mode === 'pen' ? 'pen' : 'agent' }));
    el.append(play);
    turn.play = play;
  }
  if (turn.tip) el.append(h('p', { class: 'tip' }, turn.tip));
  return el;
}

function add(turn) {
  turns.push(turn);
  const el = bubble(turn), log = $('chatLog');
  log.append(el);
  log.scrollTo({ top: log.scrollHeight, behavior: still.matches ? 'auto' : 'smooth' });
  return el;
}

async function send(text, spoken = false) {
  text = text.trim();
  if (!text || busy) return;
  if (line) return toast('You’re on a call. Say it out loud, or hang up to type.');
  const mine = session;
  busy = true;
  $('chatChips').hidden = true;
  add({ who: 'you', text });
  const dots = h('div', { class: 'bubble thinking' }, h('span', { html: BARS }));
  $('chatLog').append(dots);
  $('chatLog').scrollTo({ top: 1e6 });
  let d;
  try {
    d = env.live ? await api('chat', { mode, level, language: env.lang, notes: notes(), turns: turns.map(({ who, text: w }) => ({ who, text: w })) }) : scripted(text);
    if (!env.live && !still.matches) await new Promise((r) => setTimeout(r, 500));
  } catch (err) { if (mine === session) toast(err.message, true); }
  dots.remove();
  busy = false;
  if (!d || mine !== session) return;
  // Switching language happens first, so the answer is spoken in the new one. The chat stays as it is.
  if (d.action === 'language') { steady = true; hooks.act('language', d.value); steady = false; $('chatChips').hidden = true; }
  const turn = { who: 'them', text: d.reply, script: d.script, tip: d.tip, lang: env.live ? env.lang : 'en' }, el = add(turn);
  if (spoken || hooks.voiceOn()) turn.play.click();
  if (d.action && d.action !== 'language') follow(d, mine);
  if (d.refund && !won) {
    won = true;
    el.classList.add('won');
    const again = h('button', { class: 'plate small' }, 'Try a tougher agent');
    again.onclick = () => { level = level === 'easy' ? 'busy' : 'stubborn'; begin(); };
    $('chatLog').append(h('div', { class: 'win' }, h('div', { class: 'stamp' }, 'You won it'), again));
    $('chatLog').scrollTo({ top: 1e6 });
    confetti(el);
  }
}

/** Does what was asked. */
function follow({ action, value }, mine) {
  const go = () => { if (action === 'practice') return openTalk('practice'); $('talk').close(); hooks.act(action, value); };
  setTimeout(() => { if (mine === session && $('talk').open) go(); }, still.matches ? 400 : 1500);
}

// The spoken version of the practice: a call with the Sarvam voice agent.
const SAYS = { connecting: 'Ringing', connected: 'Asha is picking up', listening: 'Asha is listening', speaking: 'Asha is talking' };
function callBar() {
  const bar = $('callBar');
  bar.hidden = !(mode === 'practice' && env.calls);
  if (bar.hidden) return bar.replaceChildren();
  bar.classList.remove('live');
  const go = h('button', { type: 'button', class: 'plate' }, 'Call Asha');
  go.onclick = call;
  bar.replaceChildren(go, h('p', {}, 'A real voice call with a Sarvam agent. Talk, interrupt, push back.'));
}
function endCall() { const open = line; line = null; if (open && open !== 'ringing') open.hangUp(); }

async function call() {
  if (line) return;
  const mine = ++session, bar = $('callBar'), d = dispute();
  line = 'ringing';
  hooks.hush();
  turns = []; won = false;
  $('chatLog').replaceChildren();
  $('chatChips').hidden = true;
  const hint = h('p', { class: 'fine' });
  $('chatLog').append(hint);
  t(`Let Asha greet you first. Then say the amount, ${money(amount(d), d.bill.currency)}, and your reason. She pushes back, so stay with it.`).then((words) => { hint.textContent = words; });
  const says = h('p', { 'aria-live': 'polite' }, SAYS.connecting), mute = h('button', { type: 'button', class: 'plate small', 'aria-pressed': 'false' }, 'Mute me'), end = h('button', { type: 'button', class: 'plate hang' }, 'Hang up');
  bar.classList.add('live');
  bar.replaceChildren(h('span', { class: 'wave', html: BARS, 'aria-hidden': 'true' }), says, mute, end);
  mute.hidden = true;
  end.onclick = () => { if (line === 'ringing') { session++; line = null; callBar(); begin(); } else endCall(); };
  try {
    if (!speaks(env.lang)) toast('Asha speaks English and ten Indian languages, so this call is in English.');
    const open = await ring({
      facts: { shop_name: d.bill.shop, amount: money(amount(d), d.bill.currency), problems: d.flags.filter((f) => f.amount > 0 && !f.fine).map((f) => f.ask).join(' '), mood: LEVELS[level].toLowerCase() },
      lang: speaks(env.lang) ? env.lang : 'en',
      onState: (state) => { if (mine === session && SAYS[state]) { says.textContent = SAYS[state]; bar.dataset.state = state; } },
      onLevel: (who, v) => bar.style.setProperty('--loud', v.toFixed(2)),
      onLine: (who, words) => {
        if (mine !== session) return;
        // A sentence can still be growing after Asha has started to answer it.
        const last = turns.at(-1), before = turns.at(-2);
        const own = last?.who === who ? last : who === 'you' && before?.who === who && Date.now() - before.at < 8000 ? before : null;
        const said = own ? hear(own.said, words) : [words];
        if (!own || (own !== last && said.length > own.said.length)) { const turn = { who, text: words, said: [words], at: Date.now() }; turn.el = add(turn); return; }
        Object.assign(own, { said, text: said.join(' '), at: Date.now() });
        own.el.querySelector('p').textContent = own.text;
        $('chatLog').scrollTo({ top: 1e6 });
      },
      onEnd: (why) => {
        line = null;
        if (mine !== session) return;
        callBar();
        toast(why === 'lost' ? 'The call dropped. Try again.' : why === 'long' ? 'Five minutes is up. Real calls are shorter too.' : 'Call ended. Your words are here to read back.');
      },
    });
    if (mine !== session) return open.hangUp();
    line = open;
    mute.hidden = false;
    mute.onclick = () => { const on = mute.getAttribute('aria-pressed') !== 'true'; open.mute(on); mute.setAttribute('aria-pressed', String(on)); mute.textContent = on ? 'Unmute me' : 'Mute me'; };
  } catch (err) {
    if (mine !== session) return;
    line = null;
    toast(micProblem(err), true);
    begin();
  }
}

async function begin() {
  endCall();
  callBar();
  const mine = ++session;
  stopMic?.().catch(() => {});
  stopMic = null;
  turns = []; won = false; busy = false;
  const practice = mode === 'practice';
  $('chatLog').replaceChildren();
  $('chatModes').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
  $('chatLevels').hidden = !practice;
  $('chatLevels').replaceChildren(h('span', {}, 'The agent is'), ...Object.entries(LEVELS).map(([k, n]) => h('button', { type: 'button', 'aria-pressed': String(k === level), onclick: () => { level = k; begin(); } }, n)));
  const d = practice ? dispute() : null;
  $('chatWhat').textContent = practice ? `Practice only, nobody real is listening. You’re asking for ${money(amount(d), d.bill.currency)} back.` : env.live ? 'Ask about your money, or tell me what to do. I can switch language, open a sample or show your savings.' : 'Ask about your spending, fees, refunds or the bill you have open.';
  const other = env.lang === 'hi' ? 'Switch to English' : 'Switch to Hindi';
  const chips = practice
    ? d.flags.filter((f) => f.amount > 0 && !f.fine).slice(0, 3).map((f) => f.ask)
    : env.live ? ['How can I save more?', 'What is a platform fee?', 'Show me a sample bill', other] : ['How much did I get back?', 'How can I save more?', 'What do fees cost me?'];
  $('chatChips').hidden = false;
  $('chatChips').replaceChildren(...await Promise.all(chips.map(async (c) => { const words = await t(c); return h('button', { type: 'button', 'data-raw': true, onclick: () => send(words) }, words); })));
  const hello = await t(practice ? 'Hello, you’ve reached support. This is Asha. How can I help?' : 'Go on, ask me anything about your bills. I’ve seen things.');
  if (mine === session) add({ who: 'them', text: hello, lang: env.live ? env.lang : 'en' });
}

async function mic() {
  const button = $('chatMic');
  const off = () => { button.setAttribute('aria-pressed', 'false'); button.style.setProperty('--loud', 0); };
  if (stopMic) {
    const end = stopMic;
    stopMic = null;
    off();
    try { const { text } = await api('hear', await end()); send(text, true); } catch (err) { toast(micProblem(err), true); }
    return;
  }
  hooks.hush();
  try {
    if (!env.live) return toast('Speaking needs the live app with a Sarvam key. Type it instead.');
    if (env.lang !== 'en' && !INDIAN.includes(env.lang)) toast('Sarvam listens in English and 22 Indian languages. Speak one of those, or type.');
    stopMic = await record({ onLevel: (v) => button.style.setProperty('--loud', v), onLimit: mic });
    button.setAttribute('aria-pressed', 'true');
  } catch (err) { off(); toast(micProblem(err), true); }
}

export function setupTalk(given) {
  hooks = given;
  $('chatModes').querySelectorAll('button').forEach((b) => { b.onclick = () => { mode = b.dataset.mode; begin(); }; });
  $('chatForm').onsubmit = (e) => { e.preventDefault(); const f = $('chatInput'); if (!f.value.trim()) return nudge(f, 'Type something first, or tap the microphone.'); send(f.value); f.value = ''; };
  $('chatMic').innerHTML = MIC;
  $('chatMic').onclick = mic;
  $('askPen').onclick = () => openTalk('pen');
  $('askMic').innerHTML = MIC;
  $('askMic').onclick = async () => { await openTalk('pen'); if (!stopMic) mic(); };
  $('askBar').onsubmit = async (e) => { e.preventDefault(); const f = $('askText'), said = f.value; f.value = ''; await openTalk('pen'); send(said); };
  $('talk').addEventListener('close', () => { session++; endCall(); hooks.hush(); stopMic?.().catch(() => {}); stopMic = null; });
}
export async function openTalk(which) {
  hooks.hush();
  mode = which;
  const ready = begin();
  if (!$('talk').open) $('talk').showModal();
  $('chatInput').focus();
  await ready;
}
export const talkLanguageChanged = () => { if ($('talk').open && !steady) begin(); };
