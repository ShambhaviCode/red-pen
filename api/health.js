import { expressive } from '../lib/sarvam.js';

export function GET() {
  const ready = Boolean(process.env.SARVAM_API_KEY);
  return Response.json({ ready, moods: ready && expressive() }, { headers: { 'Cache-Control': 'no-store' } });
}
