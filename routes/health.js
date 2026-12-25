import { expressive, hasAgent } from '../lib/sarvam.js';

export function GET() {
  const ready = Boolean(process.env.SARVAM_API_KEY);
  return Response.json({ ready, moods: ready && expressive(), calls: ready && hasAgent() }, { headers: { 'Cache-Control': 'no-store' } });
}
