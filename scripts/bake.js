// Records the sample bills' voices once, so visitors hear them without using your credits.
//   npm run bake      about 2,700 characters of speech
import { mkdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { speak, expressive } from '../lib/sarvam.js';
import { SAMPLES } from '../public/js/samples.js';

if (existsSync('.env')) process.loadEnvFile('.env');

// The verdicts again, with stage directions for a voice that can act.
const ACTED = {
  'mumbai en': '<confused>A membership? With your biryani? [SIGH] I don’t remember anyone ordering that. <angry>And two mango sorbets do not cost ₹178, however good they are.',
  'mumbai hi': '<confused>बिरयानी के साथ membership? ये किसने मँगाई? <happy>और दो मैंगो सॉर्बे ₹178 के? आम के हैं, सोने के नहीं! [LAUGH]',
  'berlin en': '<confused>Insurance? For noodles? What did they think the ramen was going to do? [LAUGH] <whisper>And the mango sticky rice is here twice. I understand, but still.',
  'berlin hi': '<confused>नूडल्स का insurance? रामेन क्या करने वाला था? [LAUGH] <whisper>और मैंगो स्टिकी राइस दो बार लिखा है। पसंद है, समझता हूँ, पर फिर भी।',
  'london en': '[SIGH] I added this up three times. It’s £105.83, not £108.83. <confused>And who asked for refund protection? <whisper>Not me. I’m a pen.',
  'london hi': '[SIGH] मैंने तीन बार जोड़ा। £105.83 होता है, £108.83 नहीं। <confused>और ये refund protection किसने माँगा? <whisper>मैंने तो नहीं, मैं तो पेन हूँ।',
  'newyork en': '<angry>A destination fee. You’re already at the destination! <happy>And three breakfasts, for two breakfasts. [LAUGH] Somebody was hungry.',
  'newyork hi': '<angry>Destination fee? आप तो पहुँच चुके हैं! <happy>और दो नाश्ते के तीन के पैसे? [LAUGH] किसी को बहुत भूख लगी थी।',
};

await mkdir('public/audio', { recursive: true });
const made = {};
for (const [name, sample] of Object.entries(SAMPLES)) {
  for (const lang of ['en', 'hi']) {
    for (const [kind, text, role] of [['verdict', ACTED[`${name} ${lang}`], 'pen'], ['say', sample.say[lang], 'customer']]) {
      const file = `${name}-${kind}-${lang}.mp3`;
      try {
        await writeFile(`public/audio/${file}`, Buffer.from(await speak(kind === 'say' && expressive() ? `<happy>${text}` : text, `${lang}-IN`, { role }), 'base64'));
        made[`${name} ${kind} ${lang}`] = file;
        console.log('Recorded', file);
      } catch (err) { console.log('Skipped', file, err.message); }
    }
  }
}
await writeFile('public/audio/index.json', JSON.stringify(made, null, 1));
console.log(`${Object.keys(made).length} of ${Object.keys(ACTED).length * 2} recorded. Listen to each one before you publish.`);
