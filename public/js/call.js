// A spoken practice call with the Sarvam voice agent. The SDK loads only when someone calls.
import { env } from './kit.js';

const NAMES = { en: 'English', hi: 'Hindi', bn: 'Bengali', ta: 'Tamil', te: 'Telugu', mr: 'Marathi', gu: 'Gujarati', kn: 'Kannada', ml: 'Malayalam', pa: 'Punjabi', od: 'Odia' };
const LONGEST = 5 * 60_000;
export const speaks = (code) => code in NAMES;

/** Rings the agent. Calls back with a state, each finished sentence, how loud it is, and when it ends. */
export async function ring({ facts, lang, onState, onLine, onLevel, onEnd }) {
  const { ConversationAgent, BrowserAudioInterface, InteractionType } = await import('../vendor/sarvam-voice-agents.js');
  let over = false, timer = 0;
  const finish = (why) => {
    if (over) return;
    over = true;
    clearTimeout(timer);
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
    stateCallback: (state) => { if (!over) state === 'error' ? finish('lost') : onState(state); },
    transcriptCallback: (m) => { if (!over && m.content?.trim()) onLine(m.role === 'user' ? 'you' : 'them', m.content.trim()); },
    audioLevelCallback: ({ direction, rms }) => onLevel(direction, Math.min(1, rms * 5)),
    endCallback: () => finish('done'),
  });
  try {
    // Ask for the microphone first, so nothing is billed when the answer is no.
    (await navigator.mediaDevices.getUserMedia({ audio: true })).getTracks().forEach((track) => track.stop());
    await agent.start();
    if (!(await agent.waitForConnect(12))) throw new Error('The call could not be connected. Try again.');
  } catch (err) {
    over = true;
    agent.stop().catch(() => {});
    const told = /\{\s*"error"\s*:\s*"([^"]+)"/.exec(err.message);
    throw told ? new Error(told[1]) : err;
  }
  env.work('call', 'agents;0');
  agent.waitForDisconnect().then(() => finish('done'));
  timer = setTimeout(() => finish('long'), LONGEST);
  return { hangUp: () => finish('you'), mute: (on) => (on ? agent.mute() : agent.unmute()) };
}
