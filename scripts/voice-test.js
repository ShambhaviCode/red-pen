// Listening test: reads tricky bill sentences with your chosen voice model and with Bulbul v3, side by side.
// Bills are hard to read aloud: currencies, decimals, percentages, and English names inside Indian languages.
//   npm run voices      then open voice-test/index.html
import { mkdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { speak } from '../lib/sarvam.js';

if (existsSync('.env')) process.loadEnvFile('.env');
if (!process.env.SARVAM_TTS_MODEL) console.log('SARVAM_TTS_MODEL is empty, so both columns will be Bulbul v3.');

const LINES = [
  ['en', '<confused>A membership? I only wanted vegetable biryani. [SIGH] That is ninety-nine rupees, please check.'],
  ['hi', '<happy>अरे वाह! [LAUGH] पूरे एक सौ चौंतीस रुपये वापस आ गए।'],
  ['en', 'I was charged ₹1,071.15, but it adds up to ₹1,051.15. Please refund ₹20 and the 5% GST on it.'],
  ['en', 'Was the £9.90 booking fee in the price I first saw? I paid $833.09 on 22/12/2026.'],
  ['hi', '₹79 के दो मैंगो सॉर्बे ₹158 के होते हैं, पर मुझसे ₹178 लिए गए। ₹99 की Saver membership मैंने नहीं चुनी।'],
  ['ta', '₹14.90 platform fee முதலில் காட்டிய விலையில் இருந்ததா? இல்லையென்றால் திருப்பித் தாருங்கள்.'],
  ['te', 'నా ఆర్డర్‌లో ₹99 Saver membership ఉంది. దయచేసి దాన్ని తీసేయండి.'],
  ['bn', 'আমার বিলে ₹20 বেশি ধরা হয়েছে। দয়া করে দেখে ফেরত দিন।'],
  ['mr', 'माझ्या बिलात ₹205.50 जास्त लावले आहेत. कृपया तपासा.'],
];

await mkdir('voice-test', { recursive: true });
const rows = [];
for (const [lang, text] of LINES) {
  const cells = [];
  for (const standard of [false, true]) {
    const name = `${rows.length + 1}-${lang}-${standard ? 'standard' : 'latest'}.mp3`;
    const t0 = performance.now();
    try {
      const mp3 = await speak(text, `${lang}-IN`, { standard });
      const ms = Math.round(performance.now() - t0);
      await writeFile(`voice-test/${name}`, Buffer.from(mp3, 'base64'));
      cells.push(`<td><audio controls src="${name}"></audio><br>${ms} ms</td>`);
      console.log(name, `${ms} ms`);
    } catch (err) {
      cells.push(`<td>${err.message}</td>`);
      console.log(name, err.message);
    }
  }
  rows.push(`<tr><td lang="${lang}">${text}</td>${cells.join('')}<td contenteditable></td></tr>`);
}
await writeFile('voice-test/index.html', `<!doctype html><meta charset="utf-8"><title>Voice test</title><style>body{font:17px/1.5 system-ui;margin:40px}td,th{border:1px solid #bbb;padding:12px;text-align:left;vertical-align:top}table{border-collapse:collapse}td:first-child{max-width:380px}td:last-child{min-width:220px}</style><h1>Reading bills aloud</h1><p>Listen for amounts, decimals and mixed languages. Type notes in the last column, then use them in the product feedback form.</p><table><tr><th>Line</th><th>Sarvam's latest TTS model</th><th>Bulbul v3</th><th>Notes</th></tr>${rows.join('')}</table>`);
console.log('Open voice-test/index.html to compare them.');
