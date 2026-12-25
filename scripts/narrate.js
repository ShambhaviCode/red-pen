// Records the narration of the demo clip in a Sarvam voice.
//   npm run narrate      then find the files in clip-voice/
import { mkdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';

if (existsSync('.env')) process.loadEnvFile('.env');
if (!process.env.SARVAM_API_KEY) { console.log('There is no key in .env yet.'); process.exit(1); }
const { speak } = await import('../lib/sarvam.js');
// Feelings are only acted out by a voice model that can. The others read the words.
export const LINES = [
  '<happy>Show Red Pen your cart, before you pay.',
  '<confused>A membership? With your biryani? [LAUGH] It circles that.',
  '<happy>Say no, and it tears right off the bill.',
  'Then it checks the same order on another app.',
  '<happy>What you save goes to your goal.',
  '<whisper>Already paid? Practise the refund call first.',
  '<happy>Red Pen. Save money on every bill.',
];
await mkdir('clip-voice', { recursive: true });
for (const [i, line] of LINES.entries()) {
  await writeFile(`clip-voice/${i + 1}.mp3`, Buffer.from(await speak(line, 'en-IN', { role: 'pen' }), 'base64'));
  console.log(`Recorded ${i + 1} of ${LINES.length}`);
}
