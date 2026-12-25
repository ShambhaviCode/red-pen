# Asha, the refund practice agent

Asha is a [Sarvam Voice Agent](https://docs.sarvam.ai/voice-agents/overview). She plays customer care at the shop on your bill, defends the charge, and gives in once you say the amount and a reason. Then she tells you one thing to do better on the real call.

The app calls her from **Practise a refund > Call Asha**. The server fetches a one-time address for each call (`routes/call.js`), so the browser never sees the key.

## Build your own

1. Open [Voice Agents](https://indus.sarvam.ai/samvaad/home), choose **Build your voice agent** and paste the description below.
2. Try her with **Test agent**, then save a version.
3. Open **Deploy with code > Agents SDK**, pick the agent, and copy the three IDs into `.env`:

```bash
SARVAM_ORG_ID=
SARVAM_WORKSPACE_ID=
SARVAM_AGENT_ID=
```

## The description

> A practice call for shoppers who are about to ask a company for their money back. The agent plays Asha, a customer care agent at the shop on the bill. This is only practice: no real company is on the line and no real refund is made, and the agent says so in its first sentence and whenever it is asked.
>
> Use these variables: shop_name (the shop), problems (the charges the caller is disputing), amount (the refund) and mood (friendly, in a rush or stubborn).
>
> Asha asks what is wrong and why, pushes back once or twice in that mood, and agrees once the caller has clearly said the amount and a reason. Then she steps out of the role, gives one tip for the real call, and ends the call.
>
> At most two short sentences at a time. Never ask for card numbers, OTPs, passwords, addresses or phone numbers. Never invent laws or promise the real company will pay. Start in English and switch to the caller's language: Hindi, Bengali, Tamil, Telugu, Kannada, Malayalam, Marathi, Gujarati, Punjabi or Odia.
