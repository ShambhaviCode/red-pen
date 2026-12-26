# Red Pen

**Save money on every bill. Show Red Pen your cart before you pay and it finds what you shouldn't be paying. Already paid? It helps you get the money back.**

![Red Pen's front page: a red lacquer pen on banknote engraving, beside the words Show me the bill](docs/home.jpg)

**[Open Red Pen](https://red-pen-chi.vercel.app)** or [watch the demo](https://youtu.be/SIlVrNl5po8). Built for the Sarvam Year-End Hackathon.

**Try it in a minute**

1. Open the site and pick a bill from the list, such as **Phone bill** or **Hospital stay**. It prints, and the pen circles what's worth asking about.
2. Tick a charge off. It tears out of the bill, and the price drops.
3. Tap **Hear the pen's verdict**, then open **Who checked this** to see which Sarvam product did what.
4. Type or say **"Switch to Tamil"** in the chat bar. The whole site changes language, and the pen answers in Tamil.
5. Now try your own: **Add a bill**, or **Paste the text** of any order.

Almost everything is paid online now, and almost nobody reads the bill. Fees show up at checkout. A membership gets added. A sum is wrong. Each one is small, so nobody fights it, and it happens again next week.

## Built on Sarvam

**Every AI call in Red Pen goes to Sarvam.** It reads, sorts, listens, writes, translates, speaks and dubs with eleven Sarvam products, and uses no other AI provider. The sums are the one thing AI never touches: they're plain code.

A photo of a bill takes this path, usually in a few seconds:

```
photo ─▶ Token Factory ─▶ Sarvam Prism ─▶ plain code ─▶ Sarvam 105B ─▶ Bulbul
         reads the bill   names each fee  checks sums   writes to them  says it aloud
```

| Product | Where | Why |
|---|---|---|
| Sarvam 105B | `routes/read.js`, `routes/subs.js`, `routes/say.js`, `routes/ask.js`, `routes/verdict.js`, `routes/chat.js` | Reads pasted text and lists of subscriptions, writes the message, plays the support agent, gives the pen its personality, and lets the chat run the site |
| Token Factory (`gemma4`) | `routes/read.js`, `routes/subs.js`, `routes/words.js`, `routes/ui.js` | Reads screenshots and photos, and writes in languages outside India |
| Sarvam Prism | `routes/read.js` | Decides what each charge really is, with a probability |
| Document AI | `routes/pdf.js` | Reads PDF invoices |
| Dictate | `routes/dictate.js` | Turns a spoken bill into clean text |
| Saaras v4 | `routes/ask.js`, `routes/hear.js`, `routes/voicenote.js` | Hears questions and practice calls, and checks the consent sentence |
| Voice Agents | `routes/call.js`, `public/js/call.js` | A spoken practice call with Asha, who defends the charge until you give her the amount and a reason |
| Content Studio | `routes/voicenote.js`, `routes/dub.js` | Speaks your message in your own voice, and dubs their voice note into your language |
| Cowork | `lib/agents.js`, `routes/plan.js`, `routes/mcp.js`, `public/js/cowork.js`, `cowork/` | One agent plans your next month inside the app. Set up a second one and it reads your order emails every Monday, calling Red Pen to check each bill |
| Text to speech | `routes/speak.js`, `routes/hello.js` | The pen's voice, the background reader and every other voice: Bulbul v4 Flash, or Sarvam's latest TTS model for voices that act |
| Sarvam Translate | `routes/words.js` | Explains each problem in Indian languages |

Token Factory is Sarvam's home for open models, and `gemma4` is the one used here. Without a key, or if Sarvam can't be reached, pasted bills are still read by plain code on your device (`public/js/scan.js`), and the demo uses the device's own voice. Exchange rates are plain data from [ExchangeRate-API](https://www.exchangerate-api.com).

![The work slip, listing plain code, Sarvam 105B, Prism and the voice model with what each one did](docs/slip.jpg)

![Sarvam Cowork using the Red Pen tool on a phone bill. It lists two wrong charges and the message to send. The agents Red Pen made are in the sidebar](docs/cowork.jpg)

**Cowork works both ways.** Red Pen makes its own Cowork agent from code, through the Managed Agents API (`lib/agents.js`). It picks the three things that would save you the most next month, and you'll find it in your Cowork sidebar as `red-pen-planner`. Cowork can also call Red Pen: above, it's checking a phone bill with the `check_bill` tool (`routes/mcp.js`).

**You can see them work.** Every bill comes with a work slip. It lists each Sarvam product that worked on that bill, what it did and how long it took. The server measures the times (`lib/work.js`), and a product only appears if it was really called.

## How it saves you money

One phone bill, corrected. The figures come from the same check that runs on your own bill.

| Line | Amount |
| --- | ---: |
| Billed | ₹713.90 |
| Extra data, charged for 3 instead of 2 | −₹19.00 |
| Caller tune nobody agreed to | −₹49.00 |
| GST on those two | −₹12.24 |
| **What you should pay** | **₹633.66** |

Left alone, that caller tune would cost ₹693.84 over a year.

**Bills it's made for**

| Bill | What hides in it | How it's caught |
| --- | --- | --- |
| App subscriptions | Forgotten apps that keep renewing | Yearly cost, renewal reminders, a cancel message |
| Cab ride | A tip added before the ride | India's aggregator guidelines, clause 14.15 |
| Hospital stay | The same test twice, a pack price ignored, "miscellaneous" | Line by line, and the right to a detailed bill |
| Phone bill | A paid extra you never agreed to | TRAI's consent rule |
| Food delivery | A membership slipped into the cart, a wrong sum | Dark pattern rules, and arithmetic |
| Restaurant | A service charge | CCPA guidelines, upheld in 2025 |
| Supermarket | More than the price on the pack, a carry bag | The printed MRP, and a consumer court case |
| Hotel, concert tickets | Fees missing from the first price, a wrong total | FTC and CMA rules, and arithmetic |

Rent, repair, school, gym and courier bills go through the same checks.

**Before you pay**

- Drop in a screenshot, photo or PDF, use your camera, paste a copy, type it, or just say the bill out loud. You watch your own bill being read.
- A red pen circles each charge you can avoid and tells you how. Tick it off, and it tears out of the bill while the price drops.
- Compare the same order on two apps, and see which one is really cheaper once fees are in.

![A membership charge tearing off a bill while the total drops](docs/tear.jpg)

**After you paid**

- Get a message for support, or words for the counter. Send it as text, or as a voice note in your own voice, even in a language you don't speak.
- Practise on an AI support agent who can be friendly, rushed or stubborn. It coaches you on every line.
- Did they send a voice note you can't follow? Hear it in your own language.
- Paste the bank message to check they took the right amount, and track refunds until they arrive.

**Subscriptions and budget**

- Say your app subscriptions out loud, type them, or add a screenshot of your app store's list. Sarvam reads them, and plain code works out what they cost in a year.
- Mark each one Keep or Cut and watch the yearly saving grow. Red Pen writes the cancel message.
- Get a calendar reminder two days before a renewal, while there's still time to stop it.
- One monthly budget holds bills and subscriptions together.

**Every month**

- See what you saved, and move it to a savings goal with a UPI or European bank code before you spend it.
- See which charges keep coming back, what they cost you, and how to stop paying them.
- Set a monthly limit per currency and hear about it at 80%.
- Split a bill to the cent and get paid back with a QR code for each friend's exact share.
- Ask the pen how to save more. It answers from your own bills.

**The pen talks**

- Red Pen speaks to you in a Sarvam voice: a greeting, what it found on your bill, what you saved. The words are on screen too. It stays silent until your first tap, and one button turns it off for good.
- The chat answers questions about your own bills and about how fees, tips and refunds usually work. It runs the site as well: ask it to switch language, open a sample, show your savings, read the bill aloud or start a practice call. Type, or just say it.

**While you do something else**

- The background reader reads a bill aloud and lights up each line. It keeps going while you scroll, switch screens or open another tab.
- Drop in up to 20 bills at once. They're read in the background, and you hear when they're done and what's worth asking about.

**Without opening the app**

- A [Sarvam Cowork agent](cowork/README.md) can go through your order emails every Monday and check each bill with the same code. **My savings** has the address and the instructions to copy.
- Ask for a plan under **My savings** and a Cowork agent reads everything you've checked and picks three things to do first. A step is only shown if every number in it was worked out by Red Pen.

**Anywhere**

- All 195 countries plus territories, 97 languages and 167 currencies, each with its own decimals and number format. Switch any of them at any time.
- Paid in another currency? It shows what the exchange really cost you.

## Indian languages

Pick one from the language menu. The screens, the explanations and the message to support all switch to it.

| | Languages |
|---|---|
| Read, write, and speak to it | Hindi, Bangla, Tamil, Telugu, Marathi, Gujarati, Kannada, Malayalam, Punjabi, Odia, Assamese, Urdu, Nepali, Konkani, Maithili, Sanskrit, Sindhi, Kashmiri, Dogri, Bodo, Manipuri, Santali |
| Hear bills read aloud, and call Asha | Hindi, Bangla, Tamil, Telugu, Marathi, Gujarati, Kannada, Malayalam, Punjabi, Odia |
| Send a voice note in your own voice | The ten above, and Assamese |

## Three rules it follows

- **Models never do the maths.** Every sum is checked in plain code, in `public/js/check.js` and `public/js/money.js`. A yearly cost only shows once there's a real pattern to base it on.
- **It never makes up a law.** Local rules are a short, sourced list for India, the UK, the US, the EU, Mexico and Brazil, each linked in the app. Everywhere else it checks the sums and suggests a question to ask.
- **It only clones a voice whose owner agrees.** You read a consent sentence out loud, and Saaras checks it before anything is made. The recording isn't kept.

## Run it

You need Node 20.12 or later. There is nothing to install.

```bash
cp .env.example .env      # then paste your key from https://indus.sarvam.ai/key-management
npm start                 # http://localhost:3000
npm test
npm run live              # runs every Sarvam product once, for real, and writes sarvam-check.txt
```

On Windows you can double-click `start-windows.bat` instead.

Without a key it runs a demo: sample orders, and any bill you paste as text. Photos, PDFs, speech and translation need the key.

## Put it online

1. Import this repository at [vercel.com/new](https://vercel.com/new). Leave the build settings alone.
2. Add an environment variable named `SARVAM_API_KEY`.
   For the spoken practice call, also add `SARVAM_AGENTS_KEY`, `SARVAM_ORG_ID`, `SARVAM_WORKSPACE_ID` and `SARVAM_AGENT_ID` from [your voice agent](voice-agent/README.md).
3. Deploy.

## Looking after credits

- Dubbing costs the most, so `MAX_DUBS_PER_DAY` caps it. The default is 25.
- Practice calls are billed by the minute, so each one stops after five and `MAX_VOICE_CALLS_PER_DAY` caps them. The default is 40.
- `npm run bake` records the sample voices once, so visitors to the samples cost nothing.
- Repeated explanations and voice clips are reused.
- Each visitor has a limit, and `MAX_CALLS_PER_DAY` sets a daily one.
- `npm run voices` makes a side-by-side listening test of two voice models reading tricky bill lines.

## Privacy

Your bill goes to Sarvam to be read. This app doesn't store it. A spoken practice call goes straight from your browser to Sarvam, which may keep a recording and transcript in the dashboard of whoever runs the app. Your bills, savings, goal, limits and payment details stay in your own browser. Bank messages are read on your device and sent nowhere. Red Pen never moves money: payment codes open in the payer's own app.

## Limits

- It can misread a bill, so compare before you send anything.
- It can't see the price you were first shown, so it asks about checkout fees instead of assuming.
- Voices are AI-generated. It isn't legal advice.

## Credits

The pen is modelled in [three.js](https://github.com/mrdoob/three.js) (MIT). Red Pen also uses [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT) and [PDF.js](https://github.com/mozilla/pdf.js) (Apache 2.0). Fonts are under the SIL Open Font License. Every bill and company in the samples is made up.
