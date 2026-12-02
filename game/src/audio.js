// Lumen Drift — tiny procedural sound effects. WebAudio oscillators only,
// no audio files, no network. Silent until the first user gesture.
export function createAudio() {
  return { ctx: null, muted: false };
}

function ensure(audio) {
  if (audio.muted) return null;
  try {
    if (!audio.ctx) audio.ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (audio.ctx.state === 'suspended') void audio.ctx.resume();
    return audio.ctx;
  } catch {
    return null;
  }
}

function tone(audio, freq, dur, type, gain, slideTo) {
  const ctx = ensure(audio);
  if (!ctx) return;
  const t0 = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export function sfxCollect(audio, combo) {
  tone(audio, 520 + combo * 90, 0.12, 'sine', 0.16, 780 + combo * 90);
}

export function sfxGraze(audio) {
  tone(audio, 1180, 0.18, 'triangle', 0.14, 1760);
}

export function sfxHit(audio) {
  tone(audio, 160, 0.35, 'sawtooth', 0.22, 55);
}

export function sfxWave(audio) {
  tone(audio, 392, 0.12, 'sine', 0.14);
  setTimeout(() => tone(audio, 523, 0.14, 'sine', 0.14), 110);
  setTimeout(() => tone(audio, 659, 0.2, 'sine', 0.14), 230);
}

export function sfxOver(audio) {
  tone(audio, 220, 0.5, 'triangle', 0.18, 110);
  setTimeout(() => tone(audio, 165, 0.7, 'triangle', 0.16, 82), 320);
}
