// Notes which Sarvam product worked on a request, and for how long, so the page can show it.
import { AsyncLocalStorage } from 'node:async_hooks';

const shift = new AsyncLocalStorage();

/** Runs one request and returns its answer with the notes taken along the way. */
export async function onShift(run) {
  const notes = new Map();
  return { data: await shift.run(notes, run), notes };
}

/** Times one job. Jobs by the same product that overlap count once, from the first start to the last finish. */
export async function timed(who, run) {
  const from = Date.now(), out = await run(), notes = shift.getStore(), was = notes?.get(who);
  notes?.set(who, { from: Math.min(from, was?.from ?? from), to: Date.now() });
  return out;
}

/** The notes as one header value, such as "factory;3120, prism;540". */
export const asHeader = (notes) => [...notes].map(([who, { from, to }]) => `${who};${Math.max(1, to - from)}`).join(', ');
