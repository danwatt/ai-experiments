// Everything is synthesised; no samples.
let ctx, master, sfx, music, noiseBuf, engine, engineF, alarm, step = 0, next = 0, on = true, musicOn = true, danger = 0;
export const audio = {
  start() {
    if (ctx) { ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC(); master = ctx.createDynamicsCompressor(); master.threshold.value = -14; master.ratio.value = 6;
    const out = ctx.createGain(); out.gain.value = 0.7; master.connect(out).connect(ctx.destination);
    sfx = ctx.createGain(); sfx.gain.value = 0.8; sfx.connect(master); music = ctx.createGain(); music.gain.value = musicOn ? 0.32 : 0; music.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; engineF = ctx.createBiquadFilter(); engineF.type = 'lowpass'; engineF.frequency.value = 120; engine = ctx.createGain(); engine.gain.value = 0; s.connect(engineF).connect(engine).connect(sfx); s.start();
    next = ctx.currentTime + 0.1; setInterval(sequence, 60);
  },
  toggleSound() { on = !on; if (sfx) sfx.gain.value = on ? 0.8 : 0; return on; },
  toggleMusic() { musicOn = !musicOn; if (music) music.gain.value = musicOn ? 0.32 : 0; return musicOn; },
  suspend() { ctx?.suspend(); }, resume() { ctx?.resume(); },
  engine(v) { if (!ctx) return; engine.gain.setTargetAtTime(0.03 + v * 0.13, ctx.currentTime, 0.1); engineF.frequency.setTargetAtTime(110 + v * 420, ctx.currentTime, 0.1); },
  danger(v) { danger = v; },
  siren(v) {
    if (!ctx) return;
    if (v && !alarm) { const o = ctx.createOscillator(), l = ctx.createOscillator(), lg = ctx.createGain(), g = ctx.createGain(); o.type = 'square'; o.frequency.value = 440; l.type = 'triangle'; l.frequency.value = 0.8; lg.gain.value = 140; l.connect(lg).connect(o.frequency); g.gain.value = 0.035; o.connect(g).connect(sfx); o.start(); l.start(); alarm = { o, l }; }
    else if (!v && alarm) { alarm.o.stop(); alarm.l.stop(); alarm = null; }
  },
  play(name, vol = 1, pan = 0) {
    if (!ctx || !on || vol < 0.02) return; const S = SOUNDS[name]; if (!S) return;
    const g = ctx.createGain(); g.gain.value = Math.min(vol, 1.2); let o = g; if (ctx.createStereoPanner) { o = ctx.createStereoPanner(); o.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(o); } o.connect(sfx); S(g, ctx.currentTime);
  },
};
function tone(out, t, type, f0, f1, dur, vol, delay = 0) { t += delay; const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.02); }
function hiss(out, t, type, f0, f1, q, dur, vol, delay = 0) { t += delay; const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(f1, 10), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); s.connect(f).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + dur + 0.02); }
const SOUNDS = {
  laser: (o, t) => { tone(o, t, 'sawtooth', 1500, 260, 0.13, 0.16); tone(o, t, 'square', 760, 130, 0.12, 0.08); },
  scatter: (o, t) => { hiss(o, t, 'bandpass', 2400, 300, 0.8, 0.26, 0.6); tone(o, t, 'sawtooth', 320, 50, 0.2, 0.28); },
  plasma: (o, t) => { tone(o, t, 'triangle', 620, 1500, 0.07, 0.24); tone(o, t, 'sawtooth', 240, 90, 0.1, 0.12); },
  missile: (o, t) => { hiss(o, t, 'lowpass', 500, 2600, 1, 0.7, 0.42); tone(o, t, 'sawtooth', 90, 190, 0.5, 0.12); },
  enemy: (o, t) => { tone(o, t, 'square', 520, 170, 0.18, 0.13); },
  charge: (o, t) => { tone(o, t, 'sine', 300, 1900, 0.85, 0.16); },
  lance: (o, t) => { tone(o, t, 'sawtooth', 2600, 180, 0.3, 0.24); hiss(o, t, 'highpass', 3000, 1200, 1, 0.16, 0.2); },
  screech: (o, t) => { tone(o, t, 'sawtooth', 900, 420, 0.32, 0.12); tone(o, t, 'square', 1370, 610, 0.3, 0.07); },
  tick: (o, t) => { hiss(o, t, 'bandpass', 3200, 1600, 3, 0.05, 0.22); },
  clang: (o, t) => { tone(o, t, 'triangle', 780, 640, 0.1, 0.16); hiss(o, t, 'bandpass', 2200, 1500, 5, 0.07, 0.3); },
  hurt: (o, t) => { tone(o, t, 'square', 190, 70, 0.22, 0.24); hiss(o, t, 'lowpass', 1400, 200, 1, 0.22, 0.5); },
  sizzle: (o, t) => { hiss(o, t, 'highpass', 2600, 5200, 1, 0.55, 0.4); tone(o, t, 'sawtooth', 130, 50, 0.3, 0.24); },
  bump: (o, t) => { tone(o, t, 'sine', 120, 45, 0.14, 0.4); },
  boom: (o, t) => { hiss(o, t, 'lowpass', 1700, 60, 0.8, 0.8, 1.0); tone(o, t, 'sine', 130, 28, 0.6, 0.75); },
  bigboom: (o, t) => { hiss(o, t, 'lowpass', 2600, 40, 0.7, 2.4, 1.3); tone(o, t, 'sine', 100, 18, 1.9, 1.0); hiss(o, t, 'lowpass', 900, 60, 1, 1.3, 0.8, 0.35); },
  door: (o, t) => { hiss(o, t, 'bandpass', 500, 1500, 2, 0.4, 0.34); tone(o, t, 'sawtooth', 58, 92, 0.42, 0.16); tone(o, t, 'square', 210, 120, 0.05, 0.16, 0.42); },
  locked: (o, t) => { tone(o, t, 'square', 150, 140, 0.12, 0.16); tone(o, t, 'square', 112, 104, 0.18, 0.16, 0.15); },
  pickup: (o, t) => { [523, 784, 1047].forEach((f, i) => tone(o, t, 'triangle', f, f, 0.14, 0.22, i * 0.06)); },
  weapon: (o, t) => { [330, 440, 554, 880].forEach((f, i) => { tone(o, t, 'square', f, f, 0.2, 0.11, i * 0.085); tone(o, t, 'triangle', f * 2, f * 2, 0.2, 0.12, i * 0.085); }); },
  key: (o, t) => { [392, 523, 659, 784, 1047].forEach((f, i) => tone(o, t, 'triangle', f, f, 0.34, 0.24, i * 0.1)); },
  recharge: (o, t) => { tone(o, t, 'sine', 420, 880, 0.16, 0.11); },
  block: (o, t) => { tone(o, t, 'triangle', 1500, 1180, 0.16, 0.2); tone(o, t, 'square', 420, 390, 0.08, 0.1); },
  cloak: (o, t) => { tone(o, t, 'sine', 1400, 240, 0.5, 0.14); tone(o, t, 'sine', 1417, 250, 0.5, 0.14); hiss(o, t, 'bandpass', 3000, 600, 6, 0.4, 0.16); },
  teleport: (o, t) => { tone(o, t, 'sawtooth', 70, 900, 0.45, 0.2); hiss(o, t, 'bandpass', 400, 4200, 3, 0.5, 0.5); tone(o, t, 'sine', 60, 30, 0.7, 0.6, 0.4); },
  roar: (o, t) => { tone(o, t, 'sawtooth', 130, 48, 1.3, 0.32); tone(o, t, 'square', 97, 41, 1.4, 0.2); hiss(o, t, 'lowpass', 900, 150, 4, 1.2, 0.6); },
  empty: (o, t) => { tone(o, t, 'square', 95, 80, 0.06, 0.13); },
  map: (o, t) => { tone(o, t, 'sine', 880, 1320, 0.07, 0.11); },
  alert: (o, t) => { tone(o, t, 'square', 660, 990, 0.09, 0.08); tone(o, t, 'square', 990, 660, 0.09, 0.08, 0.1); },
};
const BASS = [0, 0, 12, 0, 3, 0, 10, 7, 0, 0, 12, 0, 5, 3, 7, 10], ROOT = [33, 33, 29, 31];
function sequence() {
  if (ctx.state !== 'running') return; const spb = 60 / (danger > 1 ? 148 : 108) / 4;
  if (next < ctx.currentTime - 0.5) next = ctx.currentTime;
  while (next < ctx.currentTime + 0.2) {
    const s = step % 16, bar = (step >> 5) % 4, t = next - ctx.currentTime, hz = n => 440 * 2 ** ((n - 69) / 12), T = ctx.currentTime;
    if (s % 2 === 0 || danger > 0) { const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = hz(ROOT[bar] + BASS[s]); f.type = 'lowpass'; f.Q.value = 7; f.frequency.setValueAtTime(260 + 460 * Math.sin(step * 0.05) ** 2 + danger * 260, next); f.frequency.exponentialRampToValueAtTime(110, next + spb * 1.7); g.gain.setValueAtTime(0.32, next); g.gain.exponentialRampToValueAtTime(0.001, next + spb * 1.8); o.connect(f).connect(g).connect(music); o.start(next); o.stop(next + spb * 2); }
    if (danger > 0) { if (s % 4 === 0) tone(music, T, 'sine', 120, 38, 0.17, 0.75, t); if (s % 8 === 4) hiss(music, T, 'bandpass', 1900, 900, 0.8, 0.13, 0.42, t); if (s % 2) hiss(music, T, 'highpass', 8000, 7000, 1, 0.035, 0.13, t); }
    if (step % 64 === 0) for (const n of [0, 7, 15]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = hz(ROOT[bar] + 24 + n); g.gain.setValueAtTime(0.0001, next); g.gain.linearRampToValueAtTime(0.08, next + spb * 16); g.gain.linearRampToValueAtTime(0.0001, next + spb * 60); o.connect(g).connect(music); o.start(next); o.stop(next + spb * 62); }
    step++; next += spb;
  }
}
