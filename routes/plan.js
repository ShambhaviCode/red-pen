// A plan for next month. Plain code works out what the bills and subscriptions add up to. An agent on Sarvam then picks
// the three things worth doing first and says why. Nothing it writes is shown unless every number in it came from the facts.
import { route, body } from '../lib/http.js';
import { AppError } from '../lib/sarvam.js';
import { askAgent, PLANNER } from '../lib/agents.js';
import { parseJson, cleanBill } from '../lib/parse.js';
import { NAMES, code } from '../lib/languages.js';
import { check, toAsk, taxOnTop } from '../public/js/check.js';
import { leaks } from '../public/js/money.js';
import { money, roundTo, digits } from '../public/js/currency.js';
import { cleanSubs, perYear } from '../public/js/subsmaths.js';

const OFTEN = { week: 'every week', month: 'every month', quarter: 'every 3 months', year: 'every year' };

/** What the person's own bills and apps say, biggest first. Each fact has a step that works without any model. */
export function factsFrom(rawBills, rawSubs) {
  const bills = (Array.isArray(rawBills) ? rawBills : []).slice(0, 40).map((b) => ({ bill: cleanBill(b?.bill), at: Number(b?.at) || Date.now(), saved: Number(b?.saved) || 0, gone: Array.isArray(b?.gone) ? b.gone.map(String).slice(0, 30) : [] })).filter((b) => b.bill.items.length);
  const facts = [];
  for (const { bill, saved } of bills) {
    if (saved > 0) continue;
    const { flags } = check(bill, (n) => money(n, bill.currency)), sum = roundTo(toAsk(flags) + taxOnTop(flags), digits(bill.currency)), open = flags.filter((f) => f.amount > 0);
    if (sum > 0) facts.push({ size: sum, currency: bill.currency, text: `${bill.shop} bill: ${money(sum, bill.currency)} is still worth asking about. ${open.map((f) => f.title).join('. ')}.`, do: `Ask ${bill.shop} for ${money(sum, bill.currency)} back.`, why: `${open.map((f) => f.title).join('. ')}.` });
  }
  for (const l of leaks(bills).filter((x) => x.times > 1).slice(0, 6)) facts.push({ size: l.yearly || l.sum, currency: l.currency, text: `${l.name}: paid ${l.times} times, ${money(l.sum, l.currency)} so far.${l.yearly ? ` At this pace it is ${money(l.yearly, l.currency)} a year.` : ''} A way to stop it: ${l.tip}`, do: l.tip, why: `${l.name} has cost ${money(l.sum, l.currency)} so far.` });
  const list = Array.isArray(rawSubs) ? rawSubs : [];
  cleanSubs(list).forEach((s) => {
    const cut = Boolean(list.find((x) => x?.name === s.name)?.cut), year = money(perYear(s), s.currency);
    facts.push({ size: perYear(s) * (cut ? 1 : 0.5), currency: s.currency, text: `${s.name} subscription: ${money(s.amount, s.currency)} ${OFTEN[s.every]}, ${year} a year. ${cut ? 'They want to cancel it.' : 'They want to keep it.'}`, do: cut ? `Cancel ${s.name}.` : `Check if you still use ${s.name}.`, why: `It costs ${year} a year.` });
  });
  return facts.sort((a, b) => b.size - a.size).slice(0, 14);
}

const numbers = (s) => (s.match(/\d[\d,.]*\d|\d/g) || []).map((n) => n.replace(/,/g, '').replace(/\.0+$/, ''));
/** Keeps a step only when every number in it is one that Red Pen worked out. */
export function honest(steps, facts) {
  const known = new Set(numbers(facts.map((f) => f.text).join(' ')));
  return (Array.isArray(steps) ? steps : []).map((s) => ({ do: String(s?.do ?? '').trim().slice(0, 160), why: String(s?.why ?? '').trim().slice(0, 240) })).filter((s) => s.do && s.why && numbers(`${s.do} ${s.why}`).every((n) => known.has(n))).slice(0, 3);
}

export const POST = route(async (request) => {
  const input = await body(request, 400_000), lang = code(input.language), facts = factsFrom(input.bills, input.subs);
  if (!facts.length) throw new AppError(422, 'Check a bill or add a subscription first, and I’ll have something to plan with.');
  let steps = [], trouble;
  try { steps = honest(parseJson(await askAgent(PLANNER, `Language: ${NAMES[lang]}\n\nFacts:\n${facts.map((f, i) => `${i + 1}. ${f.text}`).join('\n')}`))?.steps, facts); } catch (err) { trouble = err.upstream || err.status || 500; }
  if (steps.length) return { steps, by: 'agent', language: lang };
  // No answer, or one that can't be trusted: the same facts, in Red Pen's own words.
  return { steps: facts.slice(0, 3).map(({ do: d, why }) => ({ do: d, why })), by: 'code', language: 'en', trouble };
});
