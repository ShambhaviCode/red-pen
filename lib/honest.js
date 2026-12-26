// A model can make up an amount. Every sum it says has to be in what it was given, or the sentence is dropped.
const NUMBER = String.raw`\d[\d,]*(?:\.\d+)?`;
const SUM = new RegExp(String.raw`(?:₹|\$|£|€|¥|\b[Rr]s\.?|\b(?:INR|USD|EUR|GBP|AED|SGD|AUD|CAD|MXN|BRL))\s?(${NUMBER})|(${NUMBER})\s?(?:₹|€|£|[Rr]upees?\b|dollars?\b|pounds?\b|euros?\b|रुप|টাকা|ரூபா|రూపా|રૂપિ|ರೂಪಾ|രൂപ|ਰੁਪ|ଟଙ୍କା|روپ)`, 'g');
const value = (s) => Number(s.replace(/,/g, ''));
const numbers = (text) => (text.match(new RegExp(NUMBER, 'g')) || []).map(value);

/** Keeps the sentences whose sums are all in known, which is any text. Rounding to a whole amount is fine. */
export function onlyKnown(reply, known) {
  const given = numbers(known);
  const real = (n) => given.some((g) => g === n || (Number.isInteger(n) && Math.abs(g - n) <= 0.5));
  return reply.split(/(?<=[.!?।])\s+/).filter((s) => [...s.matchAll(SUM)].every((m) => real(value(m[1] ?? m[2])))).join(' ');
}
