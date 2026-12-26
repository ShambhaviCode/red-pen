<p align="center">
  <img src="docs/logo.svg" width="96" alt="The Red Pen mark, a red circle drawn by hand" />
</p>

<h1 align="center">Red Pen</h1>

<p align="center"><b>Pay for what you chose.</b></p>

<p align="center">
  Spend smarter and save more. Plan your payday, check bills, set monthly limits and put renewals in your calendar.<br/>
  Built end to end on Sarvam for the <b>Save More Money</b> track.
</p>

<p align="center">
  <a href="https://red-pen-chi.vercel.app"><b>Open the live app →</b></a> ·
  <a href="#try-it-in-60-seconds">Try it in 60 seconds</a> ·
  <a href="#how-sarvam-is-used">How Sarvam is used</a> ·
  <a href="#architecture">Architecture</a>
</p>

<p align="center">
  <img alt="Sarvam 105B" src="https://img.shields.io/badge/Sarvam_105B-writes_and_explains-0B3A2F" />
  <img alt="Token Factory" src="https://img.shields.io/badge/Token_Factory-reads_photos-0B3A2F" />
  <img alt="Bulbul and Saaras" src="https://img.shields.io/badge/Bulbul_%2B_Saaras-talks_and_listens-C8102E" />
  <img alt="Voice Agents" src="https://img.shields.io/badge/Voice_Agents-practice_calls-C8102E" />
  <img alt="Cowork" src="https://img.shields.io/badge/Cowork-monthly_plan-C8102E" />
</p>
<p align="center">
  <img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-no_framework-F7DF1E?logo=javascript&logoColor=black" />
  <img alt="Node 20.12 or later" src="https://img.shields.io/badge/Node-20.12+-5FA04E?logo=nodedotjs&logoColor=white" />
  <img alt="Nothing to install" src="https://img.shields.io/badge/packages_to_install-0-0B3A2F" />
  <img alt="104 tests passing" src="https://img.shields.io/badge/tests-104_passing-0B3A2F" />
  <img alt="Runs on Vercel" src="https://img.shields.io/badge/Vercel-live-000000?logo=vercel&logoColor=white" />
</p>

<p align="center">
  <img src="docs/showcase.jpg" alt="Red Pen on a phone: the front page, a payday plan, a flight booking with four charges circled, the calculator, and what subscriptions cost" />
</p>

> Red Pen helps you ask the right questions about a bill. It isn't legal advice, and it never moves your money.

## The problem

Almost everything is paid online now, and almost nobody reads the bill. A fee shows up at checkout. A membership gets added. A sum is wrong. Each one is small, so nobody fights it, and it happens again next week.

Getting the money back is worse. You have to find the mistake, know what to say, and say it to a stranger, often in a language that isn't yours.

## What Red Pen does

A family of four books flights to Goa. The bill says **₹44,830.80**. It should say **₹37,590.00**. Red Pen finds the ₹7,240.80, shows you why, and gets it off the bill.

| | |
| --- | --- |
| 💰 **Payday plan** | Say or type what comes in and what you must pay. Savings go first, then a costly debt, then a 3 to 6 month buffer, each with a date. It repeats in your calendar, and one tap opens the UPI payment to your own account. |
| ⏳ **Wait a day** | Something you didn't plan to buy waits 24 hours. You see how many days of spending money it costs, and what you kept by skipping it. |
| 📸 **Any bill, any way** | Add a photo, screenshot or PDF, use the camera, paste the text, or say it out loud. Drop in up to 20 at once. |
| ⭕ **Circles what's wrong** | Wrong sums, items charged twice, fees added at checkout, and extras you never chose. Each one comes with a reason. |
| ✂️ **Take it off** | Not paid yet? Tick a charge. It tears out of the bill and the price drops. |
| ⚖️ **Compare two apps** | Check the same order on two apps, and see which is cheaper once fees are in. |
| ✉️ **Get it back** | Already paid? Send a ready message, or a voice note in your own voice, even in a language you don't speak. |
| 📞 **Practise the call** | Phone Asha, a support agent who says no until you give her the amount and a good reason. |
| 🔁 **Subscriptions** | Streaming, the gym, those AI apps. Say, type or screenshot them, see what they cost in a year, cut some, and get a reminder two days before a renewal and every three months to go through them again. |
| 🧭 **A plan for next month** | A Cowork agent reads what you've checked and picks the three things to do first. |
| 📬 **Weekly email check** | Set up a Cowork agent that reads your order emails every Monday and checks each bill with Red Pen. |
| 🎯 **Put it away** | Set a monthly limit, pick a goal, and move what you saved into your own savings account with a QR code. |
| 🧮 **A calculator that helps** | Working keys with a paper tape, plus tax, the real size of a discount and the true cost of an EMI. Any answer can become your monthly limit. |
| 🔈 **A pen that talks** | It reads a bill aloud line by line, answers questions, and runs the site when you ask it to. |
| 🌍 **Everywhere** | 97 languages, 167 currencies and every country, each with its own number format. |

## Screens

<table>
  <tr>
    <td align="center"><img src="docs/phone-home.jpg" width="230" alt="Front page" /><br/><sub><b>Home:</b> pay for what you chose</sub></td>
    <td align="center"><img src="docs/phone-circled.jpg" width="230" alt="A flight booking with four charges circled in red" /><br/><sub><b>Check:</b> four charges circled</sub></td>
    <td align="center"><img src="docs/phone-fixed.jpg" width="230" alt="The total drops from 44,830.80 to 37,590 rupees" /><br/><sub><b>Fix:</b> tick it off, pay less</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/phone-message.jpg" width="230" alt="A message to send to support" /><br/><sub><b>Get it back:</b> the message, ready</sub></td>
    <td align="center"><img src="docs/phone-practice.jpg" width="230" alt="Practising a refund call" /><br/><sub><b>Practise:</b> call Asha first</sub></td>
    <td align="center"><img src="docs/phone-compare.jpg" width="230" alt="The same trip on two sites, one 1,680 rupees cheaper" /><br/><sub><b>Compare:</b> same trip, two sites</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/phone-subs.jpg" width="230" alt="Subscriptions with their yearly cost" /><br/><sub><b>Subscriptions:</b> keep or cut</sub></td>
    <td align="center"><img src="docs/phone-plan.jpg" width="230" alt="A plan for next month with three steps" /><br/><sub><b>Plan:</b> three things to do first</sub></td>
    <td align="center"><img src="docs/phone-hindi.jpg" width="230" alt="The front page in Hindi" /><br/><sub><b>Hindi:</b> one of 97 languages</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/phone-payday.jpg" width="230" alt="A payday plan that moves 17,000 rupees first" /><br/><sub><b>Payday:</b> savings go first</sub></td>
    <td align="center"><img src="docs/phone-road.jpg" width="230" alt="Dates for clearing a debt and filling a buffer" /><br/><sub><b>Dates:</b> debt, then a buffer</sub></td>
    <td align="center"><img src="docs/phone-wait.jpg" width="230" alt="Things waiting 24 hours before they are bought" /><br/><sub><b>Wait a day:</b> then decide</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/phone-calc.jpg" width="230" alt="A calculator with a paper tape" /><br/><sub><b>Calculator:</b> with a paper tape</sub></td>
    <td align="center"><img src="docs/phone-discount.jpg" width="230" alt="A 20 percent and a 10 percent offer come to 28 percent" /><br/><sub><b>Discount:</b> 20% + 10% is 28%</sub></td>
    <td align="center"><img src="docs/phone-emi.jpg" width="230" alt="What an EMI really costs" /><br/><sub><b>EMI:</b> what it really costs</sub></td>
  </tr>
</table>

## What it catches

| Bill | What hides in it | How it's checked |
| --- | --- | --- |
| Flight tickets | Insurance ticked for you, a convenience fee, seats charged twice | Dark pattern rules, and arithmetic |
| Food delivery | A membership slipped into the cart, a wrong sum | Dark pattern rules, and arithmetic |
| Phone bill | A paid extra you never agreed to | TRAI's consent rule |
| Cab ride | A tip added before the ride | India's aggregator guidelines, clause 14.15 |
| Hospital stay | The same test twice, a pack price ignored | Line by line, and the right to a detailed bill |
| Restaurant | A service charge | CCPA guidelines, upheld in 2025 |
| Supermarket | More than the printed price, a carry bag | The MRP, and a consumer court case |
| Hotel, concert | Fees missing from the first price | FTC and CMA rules, and arithmetic |
| Subscriptions | AI tools, streaming and gyms you forgot | What they cost in a year |

## Try it in 60 seconds

1. Open **[red-pen-chi.vercel.app](https://red-pen-chi.vercel.app)** and pick **Flight tickets** from the list. The pen circles four charges.
2. Tick each one off, and watch the total drop by ₹7,240.80.
3. Tap **Already paid** to get the message for support, then **Practise first → Call Asha**.
4. Open **Payday plan**, change the numbers, and watch the dates move.
5. Open **My savings** and tap **Try it with sample bills** to see a Cowork agent plan your month.
6. Type **"Switch to Tamil"** in the chat bar. The whole site changes language.
7. Open **Who checked this** on any bill to see which Sarvam product did what, and how long it took.

## How Sarvam is used

Every model call goes to Sarvam, and every product does real work.

| Product | What it does in Red Pen | Code |
| --- | --- | --- |
| **Sarvam 105B** | Reads pasted bills and spoken paydays, writes the message, answers questions and runs the site from chat | [`read`](routes/read.js) [`say`](routes/say.js) [`ask`](routes/ask.js) [`chat`](routes/chat.js) [`payday`](routes/payday.js) |
| **Token Factory** (`gemma4`) | Reads photos and screenshots, and writes in languages outside India | [`read`](routes/read.js) [`ui`](routes/ui.js) |
| **Sarvam Prism** | Decides what each charge really is, with a probability | [`read`](routes/read.js) |
| **Document AI** | Reads PDF invoices | [`pdf`](routes/pdf.js) |
| **Dictate** | Turns a spoken bill, payday or shopping wish into clean text | [`dictate`](routes/dictate.js) |
| **Saaras** | Hears your questions, and checks that you agreed to use your voice | [`hear`](routes/hear.js) [`voicenote`](routes/voicenote.js) |
| **Bulbul** | Speaks for the pen, and reads bills aloud | [`speak`](routes/speak.js) |
| **Sarvam Translate** | Explains each problem in Indian languages | [`words`](routes/words.js) |
| **Voice Agents** | Runs the spoken practice call with Asha | [`call`](routes/call.js) |
| **Content Studio** | Speaks your message in your own voice, and dubs their voice note into your language | [`voicenote`](routes/voicenote.js) [`dub`](routes/dub.js) |
| **Cowork** (Managed Agents) | An agent on Sarvam 105B plans your month. The code makes it, puts it live and talks to it. Cowork can also call Red Pen as a tool | [`agents`](lib/agents.js) [`plan`](routes/plan.js) [`mcp`](routes/mcp.js) |

**Checked for real, not just mocked:** [`npm run live`](scripts/live.js) calls these products with a real key and writes down what each one answered. Below, Cowork checks the flight booking with the Red Pen tool, and the planner agents that the code made are in the sidebar.

![Sarvam Cowork using the Red Pen tool on a flight booking. It lists four charges worth 7,240.80 rupees](docs/cowork.jpg)

**Indian languages:** Hindi, Bangla, Tamil, Telugu, Marathi, Gujarati, Kannada, Malayalam, Punjabi, Odia, Assamese, Urdu, Nepali, Konkani, Maithili, Sanskrit, Sindhi, Kashmiri, Dogri, Bodo, Manipuri and Santali. Bills can be read aloud, and Asha can be called, in the first ten.

## Architecture

```mermaid
flowchart LR
  U([You]) --> W[Red Pen in the browser<br/>your bills stay here]
  W --> A[One server function<br/>keeps the key]
  A --> R[Token Factory, Document AI, Dictate<br/>read the bill]
  R --> P[Prism<br/>names each charge]
  P --> C{{Plain code<br/>does every sum}}
  C --> L[Sarvam 105B, Translate<br/>explain and write]
  L --> V[Bulbul, Content Studio<br/>say it aloud]
  W <-->|live voice| G[Voice Agents<br/>Asha]
  C --> K[Cowork<br/>plans the month]
  K -->|check_bill| C
```

- **Models never do the maths.** Every sum is plain code, in [`check.js`](public/js/check.js), [`money.js`](public/js/money.js), [`paydaymaths.js`](public/js/paydaymaths.js) and [`sums.js`](public/js/sums.js). A step in the plan only shows if its numbers match.
- **It never makes up a law.** Local rules are a short list with links, for India, the UK, the US, the EU, Mexico and Brazil. Everywhere else it checks the sums and suggests a question to ask.
- **Private by design.** Bills go to Sarvam to be read, and this app doesn't store them. Your savings, goals and limits stay in your browser. Practice calls may be recorded in the Voice Agents dashboard of whoever runs the app.
- **Your voice needs your yes.** You read a consent sentence out loud, and Saaras checks it before anything is made. The recording isn't kept.

## Run it locally

```bash
git clone https://github.com/ShambhaviCode/red-pen.git
cd red-pen
cp .env.example .env      # paste your key from https://indus.sarvam.ai/key-management
npm start                 # http://localhost:3000
```

There is nothing to install. Without a key it runs in **demo mode**, with sample bills and any bill you paste as text. On Windows you can double-click `start-windows.bat`.

### Deploy your own

Import the repository at [vercel.com/new](https://vercel.com/new), leave the build settings alone, add your key and deploy.

| Variable | Needed | Turns on |
| --- | --- | --- |
| `SARVAM_API_KEY` | Yes | Everything except the practice call |
| `SARVAM_AGENTS_KEY`, `SARVAM_ORG_ID`, `SARVAM_WORKSPACE_ID`, `SARVAM_AGENT_ID` | No | The spoken practice call with [your voice agent](voice-agent/README.md) |
| `MAX_CALLS_PER_DAY`, `MAX_DUBS_PER_DAY`, `MAX_VOICE_CALLS_PER_DAY` | No | Daily limits that protect your credits |

## Quality

```bash
npm test                  # 104 tests
npm run live              # calls the Sarvam products for real
```

## Documentation

[Set up the Cowork agent](cowork/README.md) · [Set up the voice agent](voice-agent/README.md)

<sub>The pen is modelled in [three.js](https://github.com/mrdoob/three.js). Red Pen also uses [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator), [PDF.js](https://github.com/mozilla/pdf.js) and [ExchangeRate-API](https://www.exchangerate-api.com). Sample bills and companies are made up.</sub>

<p align="center">Built by Shambhavi for the Sarvam Year-End Hackathon</p>
