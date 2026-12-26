import test from 'node:test';
import assert from 'node:assert/strict';
import { RATE, thinner, loudness, judge, wav, parts } from '../public/js/earmaths.js';

const tone = (seconds, rate, high = 0.2) => Float32Array.from({ length: seconds * rate }, (_, i) => high * Math.sin((i / rate) * 2 * Math.PI * 220));
const chunks = (wave, size) => Array.from({ length: Math.ceil(wave.length / size) }, (_, i) => wave.slice(i * size, (i + 1) * size));

test('any microphone rate becomes 16 kHz with nothing lost at the joins', () => {
  for (const rate of [16000, 44100, 48000, 96000]) {
    const thin = thinner(rate), got = chunks(tone(2, rate), 2048).flatMap((c) => [...thin(c)]);
    assert.ok(Math.abs(got.length - 2 * RATE) < 4, `${rate}: ${got.length}`);
    assert.ok(Math.abs(loudness(got) - 0.2 / Math.SQRT2) < 0.004);
    const jump = Math.max(...got.slice(1).map((v, i) => Math.abs(v - got[i])));
    assert.ok(jump < 0.03, `${rate} clicks: ${jump}`);
  }
});

test('speech is told from the room, in a quiet one, in a loud one and on a weak microphone', () => {
  const run = (levels) => { const hears = judge(); return levels.map((l) => hears(l)); };
  const talk = (room, voice) => run([...Array(20).fill(room), ...Array(20).fill(voice), ...Array(30).fill(room)]);
  for (const [room, voice] of [[0.0001, 0.05], [0.012, 0.09], [0.0002, 0.0035]]) {
    const heard = talk(room, voice);
    assert.ok(!heard.slice(0, 20).some((x) => x.loud), `room ${room}`);
    assert.ok(heard[24].talking, `voice ${voice}`);
    assert.ok(!heard.slice(-20).some((x) => x.loud), `after ${voice}`);
  }
  assert.ok(!run(Array(100).fill(0)).some((x) => x.loud));
  assert.ok(!run([...Array(20).fill(0.0001), 0.3, ...Array(20).fill(0.0001)]).some((x) => x.talking), 'one click is not speech');
});

test('the file is a 16 kHz WAV, and a quiet voice is turned up', () => {
  const file = new DataView(wav(tone(1, RATE, 0.02))), word = (at) => String.fromCharCode(...new Uint8Array(file.buffer, at, 4));
  assert.deepEqual([word(0), word(8), word(36), file.getUint32(24, true), file.getUint32(40, true)], ['RIFF', 'WAVE', 'data', RATE, RATE * 2]);
  let peak = 0;
  for (let i = 44; i < file.byteLength; i += 2) peak = Math.max(peak, Math.abs(file.getInt16(i, true)));
  assert.ok(peak > 9000 && peak < 32767, String(peak));
  assert.equal(wav(new Float32Array(0)).byteLength, 44);
});

test('a reply is spoken in two parts, and no word is lost', () => {
  assert.deepEqual(parts('You saved ₹120. That is your third refund this month.'), ['You saved ₹120.', 'That is your third refund this month.']);
  assert.deepEqual(parts('<happy>You saved ₹120.50 today! Shall I open the page?'), ['<happy>You saved ₹120.50 today!', '<happy>Shall I open the page?']);
  assert.deepEqual(parts('आपने ₹120 बचाए। अगली बार प्लेटफ़ॉर्म फ़ीस देखिए।'), ['आपने ₹120 बचाए।', 'अगली बार प्लेटफ़ॉर्म फ़ीस देखिए।']);
  assert.deepEqual(parts('Just one line.'), ['Just one line.']);
  const long = 'Your biggest leak is the platform fee you pay on every order, because three small apps each add their own and none of them tells you, so pick one app and stay with it. Then check again.';
  assert.equal(parts(long).join(' '), long);
  assert.ok(parts(long)[0].length < 121);
});
