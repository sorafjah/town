// 効果音はその場で合成。曲は audio/ の音を重ね、取りもどした色の数だけ楽器がふえる（作曲：Claude）
// 曲の読みこみが終わるまで（失敗した時も）は、合成のかんたんな曲を流す
let ac, master, music, buf, on = true, step = 0, next = 0, level = 0;
try { on = localStorage.getItem('irodori-sound') !== '0'; } catch {}
export const isOn = () => on, setLevel = v => { level = v; mixLevel(); };
export function setOn(v) { on = v; if (master) master.gain.value = v ? 0.5 : 0; try { localStorage.setItem('irodori-sound', v ? '1' : '0'); } catch {} }
export function unlock() { try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); const c = ac.createDynamicsCompressor(); c.connect(ac.destination); master = ac.createGain(); master.gain.value = on ? 0.5 : 0; master.connect(c); music = ac.createGain(); music.gain.value = 0.3; music.connect(master); buf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; next = ac.currentTime + 0.1; setInterval(tick, 60); load(); } if (ac.state !== 'running') ac.resume(); } catch {} }
export function suspend(v) { try { if (ac) v ? ac.suspend() : ac.resume(); } catch {} }
function tone(type, a, b, dur, vol, t = ac.currentTime, out = master) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.02); }
function noise(type, a, b, dur, vol, t = ac.currentTime, out = master) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = buf; f.type = type; f.frequency.setValueAtTime(a, t); f.frequency.exponentialRampToValueAtTime(b, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 0.4); s.stop(t + dur + 0.02); }
const seq = (ns, gap, dur, vol, type = 'triangle') => ns.forEach((n, i) => tone(type, n, n, dur, vol, ac.currentTime + i * gap));
const S = {
  jump: () => tone('sine', 330, 720, 0.16, 0.25), land: () => noise('lowpass', 700, 150, 0.08, 0.25), boing: () => { tone('sine', 180, 620, 0.28, 0.45); tone('triangle', 360, 900, 0.2, 0.15); },
  color: () => { seq([523, 659, 784, 1047, 1319, 1568], 0.075, 0.6, 0.26); noise('highpass', 3000, 9000, 0.9, 0.12); }, tick: n => seq([660 * 1.12 ** (n || 0)], 0, 0.2, 0.3),
  splash: () => { noise('bandpass', 700, 2400, 0.5, 0.6); }, bell: () => { for (const [f, v] of [[392, 0.5], [784, 0.25], [1176, 0.18], [1630, 0.1]]) tone('sine', f, f, 2.2, v); }, meow: () => { tone('sawtooth', 620, 880, 0.14, 0.1); setTimeout(() => ac && tone('sawtooth', 880, 480, 0.28, 0.1), 130); },
  quack: () => { tone('square', 520, 330, 0.12, 0.12); }, kick: () => { tone('sine', 220, 70, 0.14, 0.6); noise('lowpass', 1500, 300, 0.06, 0.35); }, honk: () => { tone('square', 415, 415, 0.22, 0.12); tone('square', 523, 523, 0.22, 0.12); }, crash: () => { noise('bandpass', 1500, 400, 0.4, 0.7); [900, 700, 1100, 800].forEach((f, i) => tone('triangle', f, f * 0.7, 0.12, 0.25, ac.currentTime + i * 0.05)); },
  flap: () => { for (let i = 0; i < 7; i++) noise('bandpass', 900, 1500, 0.05, 0.3, ac.currentTime + i * 0.055); }, pop: () => { tone('sine', 900, 200, 0.08, 0.4); }, bark: () => { tone('sawtooth', 300, 170, 0.1, 0.25); }, clunk: () => { tone('square', 140, 60, 0.12, 0.35); noise('lowpass', 2000, 300, 0.1, 0.4); }, fail: () => seq([392, 330], 0.14, 0.25, 0.2), firework: () => { noise('lowpass', 1800, 90, 0.7, 0.5); }, whistle: () => { tone('triangle', 740, 780, 0.5, 0.18); tone('triangle', 932, 980, 0.5, 0.14); }, bike: () => { seq([1760, 1760], 0.1, 0.25, 0.15, 'sine'); },
};
const last = {}; export function sfx(n, a) { if (!ac || !on || ac.state !== 'running' || ac.currentTime - (last[n] || 0) < 0.05) return; last[n] = ac.currentTime; S[n](a); }
const hz = n => 130.81 * 2 ** (n / 12), CH = [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12], [0, 4, 7], [4, 7, 11], [5, 9, 12], [7, 11, 14]], ML = [16, , 19, , 21, 19, 16, , 14, , 16, , 19, , , , 21, , 24, , 21, 19, 16, , 14, 16, 14, , 12, , , ];
function tick() { if (!ac || ac.state !== 'running') return; if (next < ac.currentTime - 0.3) next = ac.currentTime + 0.05; while (next < ac.currentTime + 0.2) { if (on && !layers) { const s = step % 128, ch = CH[s >> 4], q = s % 16, t = next;
  if (q % 4 === 0 || (level > 2 && q % 2 === 0)) tone('sine', hz(ch[(q >> 1) % 3] + 24), hz(ch[(q >> 1) % 3] + 24), 0.5, 0.22, t, music);
  if (level > 1 && (q === 0 || q === 6 || q === 10)) tone('triangle', hz(ch[0] - 12), hz(ch[0] - 12), 0.3, 0.6, t, music);
  if (level > 4 && (q === 4 || q === 12)) for (const n of ch) tone('triangle', hz(n + 12), hz(n + 12), 0.18, 0.14, t, music);
  if (level > 6) { if (q === 0 || q === 8) tone('sine', 140, 45, 0.13, 0.7, t, music); if (q === 4 || q === 12) noise('bandpass', 1700, 1000, 0.1, 0.35, t, music); }
  if (level > 9 && q % 2 === 0) noise('highpass', 7000, 8000, 0.03, 0.18, t, music);
  if (level > 5 && q % 2 === 0) { const m = ML[(s >> 1) % 32]; if (m) tone(level > 11 ? 'square' : 'triangle', hz(m + 12), hz(m + 12), 0.28, level > 11 ? 0.12 : 0.26, t, music); }
} step++; next += 0.135; } }

// ---- 曲：前後に1秒ずつ余分をつけたファイルを、まん中の1周だけくり返すので切れ目が出ない
const PAD = 1, LOOP = 32 * 4 * 60 / 108, FEST = 32 * 4 * 60 / 124, FEST_FROM = 96 * 60 / 124, VOL = 0.75;
const NEED = { mel: 0, bass: 2, chord: 4, rhythm: 7, extra: 11 };
let layers = null, festSrc = null, festOn = false;
const get = async n => ac.decodeAudioData(await (await fetch(new URL(`../audio/${n}.mp3`, import.meta.url))).arrayBuffer());
function play(b, len, t, from, vol) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; s.loopStart = PAD; s.loopEnd = PAD + len; g.gain.value = vol; s.connect(g).connect(master); s.start(t, PAD + from); return g.gain; }
async function load() {
  try {
    const names = Object.keys(NEED), bufs = await Promise.all(names.map(get)), t = ac.currentTime + 0.1;
    layers = {}; names.forEach((n, i) => { layers[n] = play(bufs[i], LOOP, t, 0, !festOn && level >= NEED[n] ? VOL : 0); });
    const f = await get('fest');
    festSrc = () => play(f, FEST, ac.currentTime + 0.05, FEST_FROM, 0);
    if (festOn) fest();
  } catch {}
}
function mixLevel() { if (!layers || festOn) return; for (const n in layers) layers[n].setTargetAtTime(level >= NEED[n] ? VOL : 0, ac.currentTime, 0.35); }
// 色が全部もどったら、お祭りの曲に入れかえる
let festGain = null;
export function fest() {
  festOn = true; if (!layers || !festSrc || festGain) return;
  for (const n in layers) layers[n].setTargetAtTime(0, ac.currentTime, 0.4);
  festGain = festSrc(); festGain.setTargetAtTime(VOL, ac.currentTime, 0.4);
}
export const state = () => ({ layers: layers && Object.keys(layers).filter(n => layers[n].value > 0.1), fest: festGain && +festGain.value.toFixed(2) });
