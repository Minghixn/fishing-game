// Brinewick Ledger — every sound is synthesised in the browser: no audio
// files, just oscillators and filtered noise shaped into splashes, plips,
// reel clicks, the harbour bell, and a small catch-day jingle.

let ctx = null;
let master = null;
let muted = false;
let waveTimer = null;

export function audioReady() {
  return ctx !== null;
}

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.55;
  return muted;
}

// Browsers only allow sound after a gesture, so the game calls this on the
// first key press or click.
export function wakeAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.55;
  master.connect(ctx.destination);
  startWaves();
}

function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, vol, filterFreq, delay = 0, sweepTo = null) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(filterFreq, t0);
  if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
  filter.Q.value = 0.8;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(gain).connect(master);
  src.start(t0);
}

// A slow wash of harbour water under everything, looped from filtered noise.
function startWaves() {
  if (!ctx || waveTimer) return;
  const len = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.96 + white * 0.04;
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const gain = ctx.createGain();
  gain.gain.value = 0.05;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.025;
  lfo.connect(lfoGain).connect(gain.gain);
  src.connect(filter).connect(gain).connect(master);
  src.start();
  lfo.start();
  waveTimer = true;
}

export const sfx = {
  cast() { noiseBurst(0.45, 0.16, 1600, 0, 500); },
  splash(big = false) { noiseBurst(big ? 0.6 : 0.3, big ? 0.3 : 0.16, 900, 0, 300); },
  nibble() { tone(880, 0.09, 'sine', 0.1, 660); },
  bite() { tone(1180, 0.14, 'triangle', 0.24, 1560); tone(1560, 0.18, 'triangle', 0.2, null, 0.09); },
  hook() { noiseBurst(0.18, 0.2, 2200, 0, 900); tone(520, 0.12, 'triangle', 0.16, 780); },
  reelTick() { tone(2100, 0.03, 'square', 0.035); },
  strain() { tone(140, 0.2, 'sawtooth', 0.05, 110); },
  snap() { noiseBurst(0.12, 0.3, 3200, 0, 700); tone(300, 0.35, 'triangle', 0.14, 90, 0.03); },
  escape() { tone(620, 0.4, 'sine', 0.14, 240); },
  coin() { tone(1568, 0.1, 'triangle', 0.16); tone(2093, 0.22, 'triangle', 0.16, null, 0.07); },
  bell() { tone(392, 1.6, 'sine', 0.16); tone(587, 1.1, 'sine', 0.07); tone(784, 0.7, 'sine', 0.04); },
  gull() { tone(1450, 0.22, 'sawtooth', 0.028, 980); },
  buy() { tone(1046, 0.09, 'triangle', 0.15); tone(1318, 0.12, 'triangle', 0.15, null, 0.06); },
  denied() { tone(220, 0.16, 'square', 0.08, 180); },
  catchJingle(rare = 0) {
    const base = [523, 659, 784, 1046];
    base.forEach((f, i) => tone(f, 0.32, 'triangle', 0.17, null, i * 0.1));
    if (rare >= 2) [1318, 1568].forEach((f, i) => tone(f, 0.4, 'triangle', 0.15, null, 0.42 + i * 0.11));
    if (rare >= 3) sfx.bell();
  },
  dayEnd() {
    [392, 523, 659, 523, 784].forEach((f, i) => tone(f, 0.5, 'triangle', 0.15, null, i * 0.17));
    sfx.bell();
  },
};
