// The words that get it fixed: a support message for online orders, or something to say at the counter.
import { route, body, text } from '../lib/http.js';
import { chat, AppError } from '../lib/sarvam.js';
import { NAMES, code, writer } from '../lib/languages.js';

export const POST = route(async (request) => {
  const input = await body(request, 20_000);
  const lang = code(input.language);
  const cancel = input.cancel === true;
  const points = (Array.isArray(input.points) ? input.points : []).slice(0, 8).map((p) => text(p, 400)).filter(Boolean);
  if (!points.length) throw new AppError(400, 'There is nothing to ask about.');
  const say = (await chat({
    model: writer(lang), quick: true, temperature: 0.4, maxTokens: 350,
    messages: [
      { role: 'system', content: `${input.online ? `Write a short message from a customer to the company’s support chat, in everyday ${NAMES[lang]}.` : `Write what a customer can say out loud to the person at the counter, in everyday spoken ${NAMES[lang]}.`} Two to four short sentences, under 65 words. ${cancel ? 'Friendly and firm, asking them to cancel the subscription, switch off automatic renewal and confirm it in writing. Say nothing about money already paid.' : 'Friendly and firm, asking them to check and refund, never accusing.'} ${cancel ? 'Mention the price once.' : 'Mention each point with its amount.'} Use only the facts given, and keep anything phrased as a question a question. Reply with the message and nothing else.` },
      { role: 'user', content: `Shop: ${text(input.shop, 60)}\nPoints:\n${points.map((p) => `- ${p}`).join('\n')}` },
    ],
  })).replace(/^["“]+|["”]+$/g, '').slice(0, 600);
  return { say };
});
