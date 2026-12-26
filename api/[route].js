// Every address under /api comes through here, so the whole site needs only one server function.
import * as ask from '../routes/ask.js';
import * as call from '../routes/call.js';
import * as chat from '../routes/chat.js';
import * as dictate from '../routes/dictate.js';
import * as dub from '../routes/dub.js';
import * as health from '../routes/health.js';
import * as hear from '../routes/hear.js';
import * as hello from '../routes/hello.js';
import * as mcp from '../routes/mcp.js';
import * as payday from '../routes/payday.js';
import * as pdf from '../routes/pdf.js';
import * as plan from '../routes/plan.js';
import * as rate from '../routes/rate.js';
import * as read from '../routes/read.js';
import * as say from '../routes/say.js';
import * as speak from '../routes/speak.js';
import * as subs from '../routes/subs.js';
import * as ui from '../routes/ui.js';
import * as verdict from '../routes/verdict.js';
import * as voicenote from '../routes/voicenote.js';
import * as words from '../routes/words.js';

const routes = { ask, call, chat, dictate, dub, health, hear, hello, mcp, payday, pdf, plan, rate, read, say, speak, subs, ui, verdict, voicenote, words };

async function serve(request) {
  const name = new URL(request.url).pathname.split('/')[2];
  if (!Object.hasOwn(routes, name)) return Response.json({ error: 'There is nothing at this address.' }, { status: 404 });
  const handler = routes[name][request.method];
  return handler ? handler(request) : Response.json({ error: 'This address does not take that kind of request.' }, { status: 405 });
}

export { serve as GET, serve as POST, serve as OPTIONS };
