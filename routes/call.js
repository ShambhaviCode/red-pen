// A practice refund call with a Sarvam voice agent. This fetches a one-time address for the call,
// so the browser can talk to Sarvam directly and never sees the key.
import { route } from '../lib/http.js';
import { callAddress, AppError } from '../lib/sarvam.js';

const PER_DAY = Number(process.env.MAX_VOICE_CALLS_PER_DAY) || 40; // a call is billed by the minute
let day = '', made = 0;

export const GET = route(async () => {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) { day = today; made = 0; }
  if (++made > PER_DAY) throw new AppError(429, 'Asha has taken all her calls for today. You can still practise by typing.');
  return callAddress();
});
