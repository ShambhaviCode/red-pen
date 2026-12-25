// Red Pen as a tool for other agents, such as one you build in Sarvam Cowork.
// It speaks the Model Context Protocol over plain HTTP. The agent reads the emails, and this code does the sums.
// Nothing is stored, no model is called, and it can't pay, send or cancel anything.
import { check, toAsk, taxOnTop } from '../public/js/check.js';
import { money, digits, roundTo } from '../public/js/currency.js';
import { compare, leaks } from '../public/js/money.js';
import { step } from '../public/js/steps.js';
import { cleanBill } from '../lib/parse.js';

const BILL = {
  type: 'object', required: ['shop', 'currency', 'items', 'total'],
  properties: {
    shop: { type: 'string' }, date: { type: 'string', description: 'ISO date, if known' },
    currency: { type: 'string', description: 'Three-letter code, such as INR' }, country: { type: 'string', description: 'Two-letter code, such as IN. Local rules depend on it.' },
    online: { type: 'boolean', description: 'True for app orders, e-tickets and web bookings' },
    kind: { type: 'string', enum: ['food', 'tickets', 'lodging', 'travel', 'shopping', 'subscription', 'restaurant', 'medical', 'other'] },
    items: { type: 'array', description: 'Things bought. Copy what is printed and never correct a sum.', items: { type: 'object', required: ['name', 'amount'], properties: { name: { type: 'string' }, qty: { type: 'number' }, rate: { type: 'number', description: 'Price for one' }, amount: { type: 'number' } } } },
    charges: { type: 'array', description: 'Every fee, tax, tip, extra and discount line. Discounts are negative.', items: { type: 'object', required: ['name', 'amount'], properties: { name: { type: 'string' }, percent: { type: 'number' }, amount: { type: 'number' } } } },
    subtotal: { type: 'number' }, total: { type: 'number' },
  },
};
const only = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const TOOLS = {
  check_bill: {
    title: 'Check a bill',
    description: 'Checks one bill or online order in code: wrong sums, items listed twice, fees added at checkout and extras nobody chose. Returns each problem, what to do about it, and a message to send. Copy the bill exactly as printed.',
    inputSchema: { type: 'object', required: ['bill'], properties: { bill: BILL, paid: { type: 'boolean', description: 'False when the order can still be changed' } } },
    run({ bill: raw, paid = true }) {
      const bill = need(raw), say = (n) => money(n, bill.currency), { flags } = check(bill, say), open = flags.filter((f) => f.amount > 0);
      const total = roundTo(toAsk(flags) + taxOnTop(flags), digits(bill.currency));
      return {
        shop: bill.shop, total: say(bill.total ?? 0), worth_asking_about: say(total), amount: total, currency: bill.currency,
        problems: flags.map((f) => ({ what: f.title, why: f.why, amount: say(f.amount), to_do: f.amount > 0 && !paid ? step(f, bill.online)[0] : undefined, rule: f.rule, source: f.url })),
        message: open.length ? `Hi, please check my ${bill.online ? 'order' : 'bill'} from ${bill.shop}. ${open.map((f) => f.ask).join(' ')} Thank you.` : null,
        note: 'The user should compare this with the original before sending anything. It is not legal advice.',
      };
    },
  },
  compare_carts: {
    title: 'Compare two carts',
    description: 'Compares the same order on two apps after fees, tax and offers, and says which one costs less.',
    inputSchema: { type: 'object', required: ['first', 'second'], properties: { first: BILL, second: BILL } },
    run({ first, second }) {
      const [a, b] = [need(first), need(second)];
      if (a.currency !== b.currency) throw new Error('Both carts need the same currency.');
      const c = compare({ bill: a, price: a.total ?? 0 }, { bill: b, price: b.total ?? 0 }), side = (s) => ({ shop: s.shop, items: money(s.items, a.currency), fees_tax_and_offers: money(s.extras, a.currency), you_pay: money(s.price, a.currency) });
      return { cheaper: c.cheaper ? c[c.cheaper].shop : null, saves: money(c.diff, a.currency), first: side(c.a), second: side(c.b), same_items: c.same };
    },
  },
  find_repeat_charges: {
    title: 'Find repeat charges',
    description: 'Finds the fees that keep coming back across several bills, what they add up to and how to stop paying them. Give every bill an ISO date.',
    inputSchema: { type: 'object', required: ['bills'], properties: { bills: { type: 'array', minItems: 1, maxItems: 60, items: BILL } } },
    run({ bills }) {
      if (!Array.isArray(bills) || !bills.length) throw new Error('Give at least one bill.');
      const dated = bills.slice(0, 60).map((b) => ({ bill: need(b), at: Date.parse(b.date) || Date.now() }));
      return { charges: leaks(dated).slice(0, 10).map((l) => ({ name: l.name, times: l.times, total: money(l.sum, l.currency), yearly_at_this_pace: l.yearly ? money(l.yearly, l.currency) : null, how_to_stop: l.tip })) };
    },
  },
};
function need(raw) {
  const bill = cleanBill(raw);
  if (!bill.items.length) throw new Error('The bill needs at least one item with a name and an amount.');
  return bill;
}

const VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
function answer({ id, method, params = {} }) {
  const ok = (result) => ({ jsonrpc: '2.0', id, result }), no = (code, message) => ({ jsonrpc: '2.0', id, error: { code, message } });
  if (method === 'initialize') return ok({ protocolVersion: VERSIONS.includes(params.protocolVersion) ? params.protocolVersion : VERSIONS[1], capabilities: { tools: {} }, serverInfo: { name: 'red-pen', title: 'Red Pen', version: '1.0.0' }, instructions: 'Use check_bill for every order or bill you find. Copy the numbers exactly as printed and let the tool do every sum. Never send a message or ask for a refund without the user’s yes.' });
  if (method === 'ping') return ok({});
  if (method === 'tools/list') return ok({ tools: Object.entries(TOOLS).map(([name, { run, ...t }]) => ({ name, ...t, annotations: only })) });
  if (method === 'tools/call') {
    const tool = Object.hasOwn(TOOLS, params.name) ? TOOLS[params.name] : null;
    if (!tool) return no(-32602, 'There is no tool with that name.');
    try { const data = JSON.parse(JSON.stringify(tool.run(params.arguments || {}))); return ok({ content: [{ type: 'text', text: JSON.stringify(data, null, 1) }], structuredContent: data }); } catch (err) { return ok({ isError: true, content: [{ type: 'text', text: err.message }] }); }
  }
  return no(-32601, 'That method is not supported.');
}

const reply = (data, status = 200) => new Response(data === null ? null : JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' } });
export async function POST(request) {
  const raw = await request.text();
  if (raw.length > 400_000) return reply({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'That is too much at once.' } }, 413);
  let data;
  try { data = JSON.parse(raw); } catch { return reply({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'That was not valid JSON.' } }, 400); }
  const many = Array.isArray(data), asked = (many ? data.slice(0, 20) : [data]).filter((m) => m && typeof m === 'object' && m.id !== undefined && m.id !== null && typeof m.method === 'string');
  if (!asked.length) return reply(null, 202); // notifications need no answer
  const out = asked.map(answer);
  return reply(many ? out : out[0]);
}
export const GET = () => reply({ error: 'This address is for agents. Add it as a connector.' }, 405);
export const OPTIONS = () => new Response(null, { status: 204, headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'content-type, mcp-protocol-version, mcp-session-id, accept' } });
