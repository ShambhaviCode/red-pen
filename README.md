# Red Pen

**Drop in any bill or online order, from any country. Red Pen checks the sums, circles what looks wrong and writes the message to send, in your language.**

Built for the Sarvam Year-End Hackathon.

Almost everything is paid online now, and almost nobody reads the bill. Fees show up at checkout. A membership gets added. A sum is wrong. Red Pen reads the bill properly, marks it, and helps you get it put right.

## What it does

1. **Reads it.** A screenshot, photo, PDF or pasted order email, or just say it out loud.
2. **Marks it.** A red pen circles each problem while the amount worth asking about counts up.
3. **Reacts.** Press a button and the pen tells you what it thinks, out loud.
4. **Helps you ask.** You get a message for support, or words for the counter, in any of 26 languages. With an expressive voice you can rehearse it friendly, puzzled or fed up.
5. **Shares it.** Got a refund? Send a card to your friends and split the bill, evenly or by what each person had.

Ordered it twice on purpose? Tap "It's fine, leave it" and the total and message change with you. Read wrong? Tap the line and fix it.

## Sarvam products it uses

| Product | Where | Why |
|---|---|---|
| Sarvam 105B | `api/read.js`, `api/say.js`, `api/ask.js`, `api/verdict.js` | Reads pasted text, writes the message, answers questions, gives the pen its personality |
| Token Factory (`gemma4`) | `api/read.js`, `api/words.js` | Reads screenshots and photos, and writes in languages outside India |
| Sarvam Prism | `api/read.js` | Decides what each charge really is, with a probability |
| Document AI | `api/pdf.js` | Reads PDF invoices |
| Dictate | `api/dictate.js` | Turns a spoken bill into clean text |
| Saaras v4 | `api/ask.js` | Hears questions about the bill |
| Text to speech | `api/speak.js` | Bulbul v4 Flash, or Sarvam's latest TTS model for voices that act |
| Sarvam Translate | `api/words.js` | Explains each problem in Indian languages |

## Two rules it follows

- **Models never do the maths.** Every sum is checked in plain code, in `public/js/check.js`.
- **It never makes up a law.** Local rules are a short, sourced list for India, the UK, the US, the EU, Mexico and Brazil, each linked in the app. Everywhere else it checks the sums and suggests a question to ask.

## Run it

You need Node 20.12 or later. There is nothing to install.

```bash
cp .env.example .env      # then paste your key from https://indus.sarvam.ai/key-management
npm start                 # http://localhost:3000
npm test
```

On Windows you can double-click `start-windows.bat` instead.

Without a key it runs a demo with four made-up orders.

## Put it online

1. Import this repository at [vercel.com/new](https://vercel.com/new). Leave the build settings alone.
2. Add an environment variable named `SARVAM_API_KEY`.
3. Deploy.

## Looking after credits

- `npm run bake` records the sample voices once, so visitors to the samples cost nothing.
- Repeated explanations and voice clips are reused.
- Each visitor has a limit, and `MAX_CALLS_PER_DAY` sets a daily one.
- `npm run voices` makes a side-by-side listening test of two voice models reading tricky bill lines.

## Privacy

Your bill goes to Sarvam to be read. This app doesn't store it. Your spike stays in your own browser.

## Limits

- It can misread a bill, so compare before you send anything.
- It can't see the price you were first shown, so it asks about checkout fees instead of assuming.
- Voices are AI-generated. It isn't legal advice.

## Credits

Built with [three.js](https://github.com/mrdoob/three.js) (MIT), [Paper Shaders](https://github.com/paper-design/shaders) (Apache 2.0) and [PDF.js](https://github.com/mozilla/pdf.js) (Apache 2.0). Fonts are under the SIL Open Font License. Every bill and company in the samples is made up.
