// The pen's own reaction to a bill, written by Sarvam 105B to be performed out loud.
import { route, body, text } from '../lib/http.js';
import { chat, expressive, AppError } from '../lib/sarvam.js';
import { NAMES, code, writer } from '../lib/languages.js';
import { tidy, plain } from '../lib/script.js';

export const POST = route(async (request) => {
  const input = await body(request, 20_000);
  const lang = code(input.language);
  const points = (Array.isArray(input.points) ? input.points : []).slice(0, 8).map((p) => text(p, 400)).filter(Boolean);
  const mood = { found: 'You just marked these problems on the bill.', before: 'You just marked these on an order the customer has NOT paid for yet. Tell them to take these off before paying.', kept: 'The customer took these off before paying, so the money never left them. Celebrate with them.', clean: 'You checked everything and the bill is right.', refunded: 'The customer just got this money back. Celebrate with them.' }[input.moment];
  if (!mood) throw new AppError(400, 'There is nothing to react to.');
  const script = tidy(await chat({
    model: writer(lang), quick: true, temperature: 0.8, maxTokens: 260,
    messages: [
      { role: 'system', content: `You are Red Pen, a talking red pen that marks bills. You are sharp, warm and a little theatrical. You speak as a woman, so use feminine first-person forms where the language has them. ${mood} React out loud in everyday spoken ${NAMES[lang]}: two or three short sentences, under 38 words. Name the most surprising item and its amount. Tease the bill, never the company, its staff or the customer, and never call it fraud. Never say who made the mistake or that anyone did it on purpose. Use only the facts given. Write the way people talk.${expressive() ? ' Put one of <happy>, <confused>, <angry> or <whisper> before a sentence when it fits, and use at most one [LAUGH] or [SIGH]. Keep those directions in English exactly as written.' : ''} Start straight away with the first sentence, with no label or quotation marks.` },
      { role: 'user', content: `Amount in question: ${text(input.amount, 40)}\n${points.map((p) => `- ${p}`).join('\n')}` },
    ],
  })).slice(0, 460);
  return { script, text: plain(script) };
});
