// The sums behind the calculator. Plain code, shared by the page and the tests. No eval, so only numbers and + − × ÷ % ( ) work.
const tidy = (n) => Number(n.toPrecision(13)); // 0.1 + 0.2 is 0.3

/** Works out a line such as "44830.80 − 5%" the way a desk calculator does: 5% there means 5% of what comes before it. */
export function work(line) {
  const parts = line.replace(/[,\s]/g, '').replace(/[×*]/g, '*').replace(/[÷/]/g, '/').replace(/[−–-]/g, '-').match(/\d+\.?\d*|\.\d+|[-+*/%()]/g) || [];
  if (!parts.length || parts.join('') !== line.replace(/[,\s]/g, '').replace(/[×*]/g, '*').replace(/[÷/]/g, '/').replace(/[−–-]/g, '-')) return null;
  let at = 0;
  const fail = () => { throw new Error('sum'); };
  const one = () => { // { n, percent }
    const p = parts[at++];
    if (p === '-') { const x = one(); return { n: -x.n, percent: x.percent }; }
    if (p === '+') return one();
    let n;
    if (p === '(') { n = sum(); if (parts[at++] !== ')') fail(); } else if (/^[\d.]/.test(p || '')) n = Number(p); else fail();
    let percent = false;
    while (parts[at] === '%') { at++; n /= 100; percent = true; }
    return { n, percent };
  };
  const product = () => {
    let a = one();
    while (parts[at] === '*' || parts[at] === '/') {
      const op = parts[at++], b = one();
      if (op === '/' && b.n === 0) fail();
      a = { n: op === '*' ? a.n * b.n : a.n / b.n, percent: false };
    }
    return a;
  };
  const sum = () => {
    let total = product().n;
    while (parts[at] === '+' || parts[at] === '-') {
      const op = parts[at++], b = product(), n = b.percent ? total * b.n : b.n;
      total = op === '+' ? total + n : total - n;
    }
    return total;
  };
  try { const n = sum(); return at === parts.length && Number.isFinite(n) ? tidy(n) : null; } catch { return null; }
}

/** Tax on top of a price, and the tax hiding inside a price that already has it. */
export const withTax = (amount, rate) => ({ tax: tidy(amount * rate / 100), total: tidy(amount * (1 + rate / 100)) });
export const insideTax = (total, rate) => { const before = tidy(total / (1 + rate / 100)); return { before, tax: tidy(total - before) }; };
/** Two offers are never added up: 20% and then 10% is 28% off, not 30%. */
export function offer(price, off, extra = 0) { const pay = tidy(price * (1 - off / 100) * (1 - extra / 100)); return { pay, saved: tidy(price - pay), real: price ? tidy((1 - pay / price) * 100) : 0 }; }
/** Two packs of the same thing: the price of 100 g, ml or pieces in each, and how much less the cheaper one costs. */
export function packs(priceA, sizeA, priceB, sizeB) {
  const a = tidy(priceA / sizeA * 100), b = tidy(priceB / sizeB * 100), low = Math.min(a, b), high = Math.max(a, b);
  return { a, b, cheaper: a < b ? 'A' : b < a ? 'B' : null, less: high ? tidy((1 - low / high) * 100) : 0 };
}
/** A loan paid back in equal months. */
export function emi(loan, yearly, months) {
  const r = yearly / 1200, monthly = r ? loan * r * (1 + r) ** months / ((1 + r) ** months - 1) : loan / months;
  return { monthly: tidy(monthly), total: tidy(monthly * months), interest: tidy(monthly * months - loan) };
}
