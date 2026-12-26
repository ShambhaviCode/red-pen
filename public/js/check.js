// Every sum is checked here in plain code, never by a language model.
// Shared by the page and the tests.
import { digits, roundTo, slackFor } from './currency.js';

const DARK = { rule: 'India’s dark pattern rules, 2023', url: 'https://www.barandbench.com/law-firms/view-point/from-nudge-to-notice-what-indias-dark-pattern-orders-mean-for-digital-business' };
const RULES = {
  IN: {
    addon: { title: 'An extra you may not have picked', why: 'Apps in India can’t slip in a membership, donation or insurance. You have to choose it yourself.', ...DARK },
    platform: { title: 'A fee added at checkout', why: 'If the price you first saw didn’t include it, that can count as drip pricing, which the rules ban.', ...DARK },
    service: { title: 'Service charge you can refuse', why: 'Restaurants in India can’t add a service charge by default. Paying it is your choice.', rule: 'CCPA guidelines 2022, upheld by the Delhi High Court in 2025', url: 'https://www.newsonair.gov.in/delhi-hc-rules-restaurants-cant-impose-mandatory-service-charge-in-bills' },
    bag: { title: 'Carry bag charge', why: 'A shop should tell you about this before you choose your things, not at the till.', rule: 'National consumer commission, Big Bazaar case, 2020', url: 'https://www.livelaw.in/news-updates/ncdrc-big-bazaar-carry-bags-additional-costs-167675' },
    ridetip: { title: 'A tip taken before the ride', why: 'Cab apps in India may only ask for a tip once the trip is over, and it’s always your choice.', rule: 'Motor Vehicle Aggregator Guidelines 2025, clause 14.15', url: 'https://morth.gov.in/backend/documents/uploaded/1786532826_y7Cm8mbmmL.pdf' },
    vas: { title: 'A paid extra you may not have agreed to', why: 'Phone companies in India need your clear yes before they start one. If you never gave it, ask them to stop it and refund you.', rule: 'Telecom regulator TRAI, value added services', url: 'https://www.trai.gov.in/sites/default/files/Press_Release_No.69_of_2014.pdf' },
    misc: { title: 'No details given', why: 'Patients in India can ask for a detailed bill, line by line. Find out what this covers.', rule: 'Charter of Patients’ Rights, health ministry, 2021', url: 'https://clinicalestablishments.mohfw.gov.in/sites/default/files/2023-06/3181.pdf' },
  },
  GB: {
    addon: { title: 'An extra you may not have picked', why: 'UK sellers need your clear yes for paid extras. A box ticked for you doesn’t count.', rule: 'UK government guidance, 2025', url: 'https://www.gov.uk/government/publications/getting-consent-for-additional-charges-when-selling-online/getting-consent-for-additional-charges-when-selling-online' },
    platform: { title: 'A fee added at checkout', why: 'In the UK, a fee you can’t avoid has to be in the first price you’re shown.', rule: 'CMA price transparency guidance', url: 'https://assets.publishing.service.gov.uk/media/691b10065a253e2c40d705d9/Price_transparency_-_CMA209_.pdf' },
    service: { title: 'Service charge, usually optional', why: 'If it’s called optional or discretionary, you can ask for it to come off. If it’s compulsory, they had to make that clear before you ordered.', rule: 'UK consumer advice', url: 'https://www.resolver.co.uk/consumer-rights/dining-nando-s-service-charge-compulsory-complaints' },
  },
  US: {
    platform: { only: ['tickets', 'lodging'], title: 'A fee that belongs in the first price', why: 'For live event tickets and hotel stays in the US, fees you can’t avoid must be in the total price from the start.', rule: 'FTC rule on unfair or deceptive fees, 2025', url: 'https://www.ftc.gov/business-guidance/resources/rule-unfair-or-deceptive-fees-frequently-asked-questions' },
  },
  EU: {
    addon: { title: 'An extra you may not have picked', why: 'In the EU, a paid extra needs your clear yes. If the box was ticked for you, you can get that money back.', rule: 'Your Europe, EU consumer rights', url: 'https://europa.eu/youreurope/citizens/consumers/shopping/pricing-payments/index_uk.htm' },
  },
  MX: {
    service: { title: 'Tip added without asking', why: 'In Mexico a tip is voluntary, and it can’t be put on the bill without your say.', rule: 'Profeco, consumer law article 10', url: 'https://www.elimparcial.com/dinero/2026/01/02/no-mas-propinas-en-bares-restaurantes-y-cafes-este-2026-profeco-alerta-sobre-las-nuevas-reglas-que-prohiben-a-los-meseros-cobrar-extra-a-los-consumidores/' },
  },
  BR: {
    service: { title: 'The 10% is optional', why: 'In Brazil the service fee is a tip. You decide whether to pay it.', rule: 'Idec consumer institute', url: 'https://idec.org.br/node/19969' },
    cover: { title: 'Couvert you may not have ordered', why: 'If nobody asked before serving it, you don’t have to pay for it.', rule: 'Idec consumer institute', url: 'https://idec.org.br/node/21884' },
  },
  FR: {
    service: { title: 'Service charged on top', why: 'In France, menu prices already include service and tax.', rule: 'French consumer authority (DGCCRF)', url: 'https://www.economie.gouv.fr/dgccrf/les-fiches-pratiques/restaurants-droits-et-obligations-des-professionnels' },
  },
};
/** The rules of one country in words, for the chat. */
export const rulesIn = (country) => Object.values(RULES[country] || {}).map(({ title, why, rule }) => ({ about: title, what: why, rule }));

const EU = 'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE'.split(' ');
function ruleFor(bill, type) {
  if (type === 'service' && bill.online) return null; // those rules are about tables, not apps
  const rule = RULES[bill.country]?.[type] || (EU.includes(bill.country) ? RULES.EU[type] : null);
  return rule && (!rule.only || rule.only.includes(bill.kind)) ? rule : null;
}

/** Some charges have a rule of their own, depending on the kind of bill they are on. */
function special(bill, c) {
  if (bill.kind === 'travel' && TIP.test(c.name)) return 'ridetip';
  if (VAS.test(c.name)) return 'vas';
  if (bill.kind === 'medical' && (c.type === 'other' || /misc|sundr|other charges/i.test(c.name))) return 'misc';
  return c.type;
}

const TYPES = [
  ['discount', /discount|coupon|offer|promo|descuento|desconto|remise|rabatt|sconto/i],
  ['rounding', /round|redond|arrond/i],
  ['tax', /\b(tax(?:es)?|vat|[csiu]?gst|hst|pst|iva|tva|mwst|icms|cess|impuesto|imposto)\b|税/i],
  ['service', /service|servicio|servi[cç]o|servizio|gratuity|\btip\b|propina|gorjeta|pourboire|bedienung|staff (?:contribution|welfare)|\bs\.? ?c\.?$/i],
  ['cover', /cover|couvert|coperto|cubierto|bread|\bpan\b|\bpain\b/i],
  ['bag', /\bbag|sacola|bolsa|\bsac\b/i],
  ['toll', /\btolls?\b|parking/i],
  ['delivery', /deliver|shipping|env[ií]o|entrega|livraison|versand/i],
];
const TIP = /\btips?\b|gratuity|propina|gorjeta|pourboire/i;
const VAS = /(?:caller|hello|ring) ?(?:back )?tunes?|value added|\bvas\b/i;
const ADDON = /donat|charit|foundation|insurance|protect|membership|\bpass\b|warranty|seguro|assurance|versicherung/i;
const PLATFORM = /platform|convenience|handling|booking|process|admin|resort|destination|amenit|facility|surge|small (?:cart|order)|service fee|checkout fee/i;
export function guessType(name, online = false) {
  if (/staff/i.test(name)) return 'service';
  if (ADDON.test(name) || VAS.test(name)) return 'addon';
  if (online && TIP.test(name)) return 'service';
  if (PLATFORM.test(name)) return 'platform';
  if (/packag/i.test(name)) return 'packaging';
  return TYPES.find(([, re]) => re.test(name))?.[0] || 'other';
}

/** Bills often print an extra among the things you bought. This moves it to the charges, where it gets questioned. */
export function extrasApart(bill) {
  const extra = (i) => {
    if (VAS.test(i.name) || /misc|sundr/i.test(i.name)) return true;
    if (/\b(?:platform|convenience|handling|processing|booking|service|surge|destination|resort) (?:fee|charge)s?\b|\bdonation\b/i.test(i.name)) return true;
    if (bill.kind === 'travel' && TIP.test(i.name)) return true;
    return ['food', 'shopping', 'travel', 'tickets'].includes(bill.kind) && /member(?:ship)?\b|insurance|(?:refund|order|purchase) protection/i.test(i.name);
  };
  const moved = bill.items.filter(extra);
  if (!moved.length || moved.length === bill.items.length) return bill;
  const all = sum(bill.items.map((i) => i.amount)), gone = sum(moved.map((i) => i.amount));
  return {
    ...bill, items: bill.items.filter((i) => !moved.includes(i)),
    charges: [...moved.map((i) => ({ name: i.name, percent: null, amount: i.amount })), ...bill.charges],
    // A subtotal that counted them no longer does.
    subtotal: bill.subtotal !== null && Math.abs(bill.subtotal - all) < 0.02 ? roundTo(bill.subtotal - gone, 3) : bill.subtotal,
  };
}

const sum = (list) => list.reduce((a, b) => a + b, 0);
const key = (name) => name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/**
 * Returns { flags, itemsTotal }.
 * A flag: { ref, kind, title, why, ask, amount, tax, rule?, url?, sure }
 * ref is "item:2", "charge:0", "subtotal" or "total". amount is 0 when it is only a heads-up.
 */
export function check(bill, money = (n) => n.toFixed(2)) {
  const flags = [];
  const { items, charges } = bill, d = digits(bill.currency), round = (n) => roundTo(n, d);
  const big = Math.max(bill.total || 0, sum(items.map((i) => i.amount)));
  const slack = slackFor(bill.currency, big); // tills round the total
  const byCode = 'Checked by calculation', care = bill.kind === 'medical';

  items.forEach((item, i) => {
    const ref = `item:${i}`;
    if (item.qty && item.rate) {
      const right = round(item.qty * item.rate);
      const over = round(item.amount - right);
      if (over > Math.min(0.05, slack)) flags.push({ ref, kind: 'maths', amount: over, sure: byCode, title: `${item.name}: the sum is wrong`, why: `${item.qty} × ${money(item.rate)} is ${money(right)}. The bill says ${money(item.amount)}.`, ask: `${item.name}: ${item.qty} × ${money(item.rate)} is ${money(right)}, but I was charged ${money(item.amount)}.` });
    }
    if (item.mrp && item.rate && item.rate > item.mrp + 0.01) {
      flags.push({ ref, kind: 'mrp', amount: round((item.rate - item.mrp) * (item.qty || 1)), sure: byCode, title: `${item.name}: above the printed price`, why: `The pack price is ${money(item.mrp)}, but you were charged ${money(item.rate)}.`, ask: `${item.name} has ${money(item.mrp)} printed on the pack, but I was charged ${money(item.rate)}.` });
    }
    const twin = items.findIndex((o, j) => j < i && key(o.name) === key(item.name) && o.amount === item.amount && item.amount > 0);
    if (twin >= 0) flags.push({ ref, kind: 'twice', amount: item.amount, sure: byCode, title: `${item.name} is on the bill twice`, why: care ? 'Two separate lines, same price. That’s only right if it was done twice.' : 'Two separate lines, same price. Fine if you ordered it twice.', care, ask: `${item.name} is listed twice, ${money(item.amount)} each time. Please check if that’s a mistake.` });
  });

  const itemsTotal = round(sum(items.map((i) => i.amount)));
  const base = bill.subtotal ?? itemsTotal;
  if (bill.subtotal !== null && bill.subtotal - itemsTotal > slack) {
    flags.push({ ref: 'subtotal', kind: 'maths', amount: round(bill.subtotal - itemsTotal), sure: byCode, title: 'The items don’t add up', why: `The lines come to ${money(itemsTotal)}. The bill says ${money(bill.subtotal)}.`, ask: `The items add up to ${money(itemsTotal)}, but the subtotal says ${money(bill.subtotal)}.` });
  }

  const typed = charges.map((c) => ({ ...c, type: c.type || guessType(c.name, bill.online) }));
  let running = base; // some places tax the service charge too
  typed.forEach((c, i) => {
    const ref = `charge:${i}`;
    const sure = c.sure ? `${Math.round(c.sure * 100)}% sure what this charge is` : 'Matched by its name';
    const expected = c.percent ? Math.max(base, running) * (c.percent / 100) : null;
    if (expected !== null && c.type !== 'discount' && c.amount - expected > Math.max(0.05, slack / 2)) {
      flags.push({ ref, kind: 'maths', amount: round(c.amount - expected), sure: byCode, title: `${c.name}: the percentage is wrong`, why: `${c.percent}% should be ${money(round(expected))} at most. The bill says ${money(c.amount)}.`, ask: `${c.name} at ${c.percent}% should be ${money(round(expected))}, but I was charged ${money(c.amount)}.` });
    } else if (c.amount > 0) {
      const own = special(bill, c), kind = ruleFor(bill, own) ? own : c.type, local = ruleFor(bill, kind);
      const ask = {
        addon: `${c.name} (${money(c.amount)}) is on my bill and I don’t remember choosing it. Please take it off.`,
        platform: `Was the ${money(c.amount)} ${c.name.toLowerCase()} in the price I was first shown? If not, please refund it.`,
        service: `Please take off the ${money(c.amount)} ${c.name.toLowerCase()}.`,
        ridetip: `A ${money(c.amount)} tip was added before the ride. Please refund it. I’d rather decide after the trip.`,
        vas: `I don’t remember agreeing to ${c.name} (${money(c.amount)}). Please stop it and refund me.`,
        misc: `Please give me the details of the ${money(c.amount)} ${c.name.toLowerCase()} charge.`,
      }[kind] || `What is the ${money(c.amount)} ${c.name.toLowerCase()} for?`;
      if (local) flags.push({ ref, kind, amount: c.amount, sure, ask, title: `${c.name}: ${local.title[0].toLowerCase()}${local.title.slice(1)}`, why: local.why, rule: local.rule, url: local.url });
      else if (c.type === 'addon') flags.push({ ref, kind: 'addon', amount: c.amount, sure, ask, title: `${c.name}: did you choose this?`, why: 'Extras like this are often ticked for you. If you didn’t pick it, ask for it back.' });
      else if (c.type === 'platform') flags.push({ ref, kind: 'fee', amount: 0, sure, title: `${c.name}: was it in the first price?`, why: `${money(c.amount)} was added on top. Compare the total with the price you were first shown.` });
      else if (c.type === 'service') flags.push({ ref, kind: 'tip', amount: 0, sure, title: 'The tip is already in here', why: `${money(c.amount)} for service is on the bill. You don’t need to tip again unless you want to.` });
      else if (['bag', 'cover', 'other'].includes(c.type)) flags.push({ ref, kind: c.type, amount: c.amount, sure, ask, title: `${c.name}: what is this for?`, why: 'It isn’t an item you ordered. Ask whether it was on the menu or agreed before you paid.' });
    }
    if (c.type !== 'tax') running += c.amount;
  });

  const signed = typed.map((c) => (c.type === 'discount' ? -Math.abs(c.amount) : c.amount));
  const withTax = round(base + sum(signed));
  const taxInside = round(base + sum(signed.filter((_, i) => typed[i].type !== 'tax')));
  if (bill.total !== null && items.length) {
    const included = Math.abs(bill.total - taxInside) <= slack;
    const over = round(bill.total - withTax);
    if (!included && over > slack) {
      flags.push({ ref: 'total', kind: 'maths', amount: over, sure: byCode, title: 'The total is too high', why: `Everything on the bill comes to ${money(withTax)}. The total says ${money(bill.total)}.`, ask: `Everything on the bill adds up to ${money(withTax)}, but the total says ${money(bill.total)}.` });
    }
    const taxLines = typed.filter((c) => c.type === 'tax');
    const taxRate = taxLines.every((c) => c.percent) ? sum(taxLines.map((c) => c.percent)) / 100 : sum(taxLines.map((c) => c.amount)) / base;
    const rate = included ? 0 : taxRate || 0;
    // Was tax put on the extra charges too, or only on the items?
    const taxPaid = sum(taxLines.map((c) => c.amount));
    const wide = Math.abs(taxPaid - rate * (withTax - taxPaid)) < Math.abs(taxPaid - rate * base);
    const taxOn = (f) => (f.ref !== 'total' && (wide || !f.ref.startsWith('charge')) ? roundTo(f.amount * rate, 4) : 0);
    flags.forEach((f) => { f.tax = taxOn(f); f.d = d; });
    return { flags, itemsTotal };
  }
  return { flags, itemsTotal };
}

const open = (flags) => flags.filter((f) => !f.fine);
/** What is worth asking about, leaving out anything the reader said is fine. */
export const toAsk = (flags) => roundTo(sum(open(flags).map((f) => f.amount)), 3);
export const taxOnTop = (flags) => roundTo(sum(open(flags).map((f) => f.tax || 0)), flags[0]?.d ?? 2);
