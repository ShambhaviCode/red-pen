// A spoken practice call with the Sarvam voice agent. The SDK loads only when someone calls.
import { env } from './kit.js';

const NAMES = { en: 'English', hi: 'Hindi', bn: 'Bengali', ta: 'Tamil', te: 'Telugu', mr: 'Marathi', gu: 'Gujarati', kn: 'Kannada', ml: 'Malayalam', pa: 'Punjabi', od: 'Odia' };
const LONGEST = 5 * 60_000;
const VOICE = 0.025; // the line hums at about 0.01 between sentences, and speech starts near 0.03
export const speaks = (code) => code in NAMES;

/** Adds what was just heard. Sarvam sends a sentence again as it grows, so a longer version replaces the shorter one. */
export function hear(said, words) {
  const list = (text) => text.toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s]/gu, '').split(/\s+/).filter(Boolean);
  const grows = (was) => { const a = list(was), b = list(words), n = Math.min(a.length, b.length, 4); return n > 0 && a.slice(0, n).join(' ') === b.slice(0, n).join(' '); };
  if (said.length > 1 && list(words).length >= list(said.join(' ')).length && grows(said[0])) return [words];
  return said.length && grows(said.at(-1)) ? [...said.slice(0, -1), words] : [...said, words];
}

/** Rings the agent. Calls back with a state, each finished sentence, how loud it is, and when it ends. */
export async function ring({ facts, lang, onState, onLine, onLevel, onEnd }) {
  const { ConversationAgent, BrowserAudioInterface, InteractionType } = await import('../vendor/sarvam-voice-agents.js');
  let over = false, timer = 0, watch = 0, spoke = 0, shown = '';
  const finish = (why) => {
    if (over) return;
    over = true;
    clearTimeout(timer);
    clearInterval(watch);
    agent.stop().catch(() => {});
    onEnd(why);
  };
  const agent = new ConversationAgent({
    apiKey: '', // the server adds the key, see routes/call.js
    baseUrl: 'api/call?for=',
    platform: 'browser',
    audioInterface: new BrowserAudioInterface(),
    config: {
      org_id: 'red', workspace_id: 'pen', app_id: 'asha', // stand-ins: the server picks the real agent
      user_identifier_type: 'custom', user_identifier: `practice-${crypto.randomUUID()}`,
      interaction_type: InteractionType.CALL, input_sample_rate: 16000, output_sample_rate: 22050,
      initial_language_name: NAMES[lang] || 'English', agent_variables: facts,
    },
    stateCallback: (state) => { if (over) return; if (state === 'error') finish('lost'); else if (state === 'connecting' || state === 'connected') onState(state); },
    transcriptCallback: (m) => { if (!over && m.content?.trim()) onLine(m.role === 'user' ? 'you' : 'them', m.content.trim()); },
    audioLevelCallback: ({ direction, rms }) => { if (direction === 'output' && rms > VOICE) spoke = Date.now(); onLevel(direction, Math.min(1, rms * 5)); },
    endCallback: () => finish('done'),
  });
  try {
    // Ask for the microphone first, so nothing is billed when the answer is no.
    (await navigator.mediaDevices.getUserMedia({ audio: true })).getTracks().forEach((track) => track.stop());
    await agent.start();
    if (!(await agent.waitForConnect(12))) throw new Error('The call could not be connected. Try again.');
  } catch (err) {
    over = true;
    clearInterval(watch);
    agent.stop().catch(() => {});
    const told = /\{\s*"error"\s*:\s*"([^"]+)"/.exec(err.message);
    throw told ? new Error(told[1]) : err;
  }
  env.work('call', 'agents;0');
  agent.waitForDisconnect().then(() => finish('done'));
  timer = setTimeout(() => finish('long'), LONGEST);
  // Sound keeps coming between her sentences, so who is talking is judged by how loud it is. She always speaks first.
  watch = setInterval(() => { if (!spoke) return; const now = Date.now() - spoke < 900 ? 'speaking' : 'listening'; if (now !== shown) onState(shown = now); }, 200);
  return { hangUp: () => finish('you'), mute: (on) => (on ? agent.mute() : agent.unmute()) };
}
