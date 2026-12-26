// 画面・操作・カメラ・進行
import * as T from 'three';
import { G, rand, pick, clamp, damp, shake } from './state.js';
import { C, glowRim, lines, outline } from './models.js';
import { build, lampM } from './town.js';
import { Hero } from './hero.js';
import * as ms from './missions.js';
import * as fx from './fx.js';
import * as au from './audio.js';
const $ = id => document.getElementById(id), show = (id, v) => $(id).classList.toggle('on', v), KEY_ = 'irodori-town';
let save = {}; try { save = JSON.parse(localStorage.getItem(KEY_) || '{}'); } catch {} const store = () => { try { localStorage.setItem(KEY_, JSON.stringify(save)); } catch {} };
const R = new T.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' }); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
const scene = G.scene = new T.Scene(), cam = G.camera = new T.PerspectiveCamera(34, 1, 1, 160); const SKY = [new T.Color('#e4e4e2'), new T.Color('#8fd6f5'), new T.Color('#1b1d4d')]; scene.background = SKY[0].clone();
const hemi = new T.HemisphereLight('#ffffff', '#b8b0c8', 1.7), sun = new T.DirectionalLight('#fff1d6', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0012; sun.shadow.normalBias = 0.04; Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 80 }); scene.add(hemi, sun, sun.target); outline.uniforms.w.value = 0.032;
fx.init(scene, $('over')); build(); const H = G.hero = new Hero(); ms.init(H);
let quality = 2, camD = 24, yaw = 0, night = 0; const foc = { x: 0, y: 0, z: 2 };
function size() { const w = innerWidth, h = innerHeight; R.setPixelRatio(Math.min(devicePixelRatio || 1, [1, 1.4, 2][quality])); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); fx.resize(w, h, Math.min(2, devicePixelRatio || 1)); camD = clamp(13.6 / (0.611 * cam.aspect), h > 600 ? 27 : 22, 44); document.body.classList.toggle('low', quality < 2); } size();
function setQ(q) { quality = q; if (q < 1) { R.shadowMap.enabled = false; sun.castShadow = false; for (const l of lines) l.visible = false; scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); } size(); }
// ---- 操作：左にスティック、右をなぞるとカメラが回る ----
const inp = { x: 0, z: 0, jump: false }, raw = { x: 0, z: 0 }, keys = {}; let stick = null, look = null; const st = $('stick'), nub = $('nub');
const home = () => ({ x: Math.max(94, innerWidth * 0.1), y: innerHeight - (innerHeight < 520 ? 90 : 132) }); const rest = () => { const p = home(); st.style.transform = `translate(${p.x}px,${p.y}px)`; nub.style.transform = ''; st.classList.remove('on'); }; rest(); addEventListener('resize', () => { size(); rest(); });
$('pad').addEventListener('pointerdown', e => { au.unlock(); try { $('pad').setPointerCapture(e.pointerId); } catch {} if (e.clientX < innerWidth * 0.5 && !stick) { const p = home(), n = Math.hypot(e.clientX - p.x, e.clientY - p.y) < 105; stick = { id: e.pointerId, x: n ? p.x : e.clientX, y: n ? p.y : e.clientY }; st.classList.add('on'); move(e); } else if (!look) look = { id: e.pointerId, x: e.clientX }; });
$('pad').addEventListener('pointermove', move);
function move(e) { if (look && e.pointerId === look.id) { yaw -= (e.clientX - look.x) * 0.007; look.x = e.clientX; } if (!stick || e.pointerId !== stick.id) return; let dx = e.clientX - stick.x, dy = e.clientY - stick.y, l = Math.hypot(dx, dy); const m = 50; if (l > m) { stick.x += dx / l * (l - m); stick.y += dy / l * (l - m); dx *= m / l; dy *= m / l; l = m; } st.style.transform = `translate(${stick.x}px,${stick.y}px)`; nub.style.transform = `translate(${dx}px,${dy}px)`; const k = l < 7 ? 0 : Math.min(1, l / 38) / l; raw.x = dx * k; raw.z = dy * k; }
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) $('pad').addEventListener(n, e => { if (stick?.id === e.pointerId) { stick = null; raw.x = raw.z = 0; rest(); } if (look?.id === e.pointerId) look = null; });
$('jump').addEventListener('pointerdown', e => { e.preventDefault(); au.unlock(); inp.jump = true; }); $('act').addEventListener('pointerdown', e => { e.preventDefault(); ms.action(); });
const K = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', Space: 'j', KeyE: 'e', ShiftLeft: 'e' };
addEventListener('keydown', e => { if (e.code === 'Escape' && !e.repeat) return pause(G.mode === 'play'); const k = K[e.code]; if (!k || G.mode !== 'play') return; e.preventDefault(); if (e.repeat) return; keys[k] = 1; if (k === 'j') inp.jump = true; if (k === 'e') ms.action(); dirs(); }); addEventListener('keyup', e => { const k = K[e.code]; if (k) { keys[k] = 0; dirs(); } });
function dirs() { if (stick) return; const x = (keys.r || 0) - (keys.l || 0), z = (keys.d || 0) - (keys.u || 0), l = Math.hypot(x, z) || 1; raw.x = x / l; raw.z = z / l; }
const release = () => { for (const k in keys) keys[k] = 0; raw.x = raw.z = 0; stick = look = null; rest(); };
for (const n of ['gesturestart', 'dblclick', 'contextmenu', 'touchmove']) document.addEventListener(n, e => { if (!e.target.closest?.('.scr')) e.preventDefault(); }, { passive: false }); document.addEventListener('visibilitychange', () => { au.suspend(document.hidden); if (document.hidden) pause(true); });
// ---- 表示 ----
let sayT; function say(t, sub = '', s = 1.8) { $('say').innerHTML = '<b></b><span></span>'; $('say').firstChild.textContent = t; $('say').lastChild.textContent = sub; show('say', true); clearTimeout(sayT); sayT = setTimeout(() => show('say', false), s * 1000); }
const dots = () => { $('num').textContent = `${G.done.length}/15`; };
// 色が広がるのを見せてから、次の目標を1回だけ大きく出す
let hold = 0, shown = '';
G.onColor = m => { dots(); au.setLevel(G.done.length); save.done = [...G.done]; save.plan = ms.plan; save.play = G.play; store(); hold = G.time + 2.4; if (G.done.length >= 15) party(); };
let hudK = ''; function hud(k) { const i = ms.info, m = k?.m, t = !m || G.time < hold ? '' : m.t, n = t ? i.text : ''; if (t && shown !== m.id) { shown = m.id; say(m.t, '', 2.2); } const q = t + n + i.near; if (q === hudK) return; hudK = q; $('hint').textContent = t; $('cnt').textContent = n; show('mission', !!t); $('act').textContent = i.near || ''; $('act').classList.toggle('on', !!i.near); }
// ---- 進行 ----
function start(cont) { au.unlock(); for (const s of ['title', 'end', 'paused']) show(s, false); show('ui', true); document.body.classList.remove('menu'); if (!cont) { if (G.done.length) { save.done = []; delete save.plan; save.play = 0; store(); location.reload(); try { sessionStorage.setItem('irodori-go', '1'); } catch {} return; } G.play = 0; } for (const c of C) if (c.z < 0 || c.demo) { c.demo = 0; if (!G.done.length || C.indexOf(c) >= G.done.length) c.set(0, 0, -5); } G.mode = 'play'; yaw = 0; dots(); au.setLevel(G.done.length); shown = ''; hold = G.time + 0.4; }
function party() { G.fest = G.time; au.fest(); save.best = save.best ? Math.min(save.best, G.play) : G.play; save.done = []; delete save.plan; store(); const c = C[15]; c.set(H.x, H.z, 0.1); G.big = c; say('ぜんぶ もどった！', '', 4); }
const mm = v => `${Math.floor(v / 60)}分${String(Math.round(v % 60)).padStart(2, '0')}秒`;
function pause(v) { if (v && G.mode === 'play') { G.mode = 'pause'; release(); show('paused', true); } else if (!v && G.mode === 'pause') { G.mode = 'play'; show('paused', false); } }
$('go').onclick = () => start(G.done.length > 0); $('new').onclick = () => start(false); $('pause').onclick = () => pause(true); $('resume').onclick = () => pause(false); $('later').onclick = () => { ms.skip(); pause(false); }; $('free').onclick = () => { show('end', false); G.mode = 'play'; }; $('again').onclick = () => { G.done.length = 1; start(false); };
const snd = () => { $('snd').textContent = au.isOn() ? '音：あり' : '音：なし'; }; $('snd').onclick = () => { au.unlock(); au.setOn(!au.isOn()); snd(); }; snd();
window.claude?.hot?.snapshot?.(() => ({ done: G.fest ? [] : [...G.done], plan: ms.plan, play: G.play, go: G.mode === 'play' || G.mode === 'pause' }));
// ---- 毎フレーム ----
function sim(dt) { G.time += dt; const c = Math.cos(yaw), s = Math.sin(yaw); inp.x = raw.x * c + raw.z * s; inp.z = -raw.x * s + raw.z * c; ms.update(dt); H.update(dt, inp); }
let fw = 0; const tmp = new T.Color();
function draw(real, dt) {
  const title = G.mode === 'title'; if (dt) H.animate(dt); fx.update(dt); G.trauma = Math.max(0, G.trauma - real * 1.8);
  if (title) { G.time += real; const b = (Math.sin(G.time * 0.55 - 1.4) * 0.5 + 0.5); C[16].set(0, 0, b * 24 - 2); C[16].demo = 1; ms.update(real * 0.6); }
  if (G.big) { G.big.z += dt * (5 + G.big.z * 0.6); if (G.big.z > 60) G.big = null; }
  const p = title ? 0.55 : G.done.length / 15; night = damp(night, G.fest ? 1 : 0, 0.6, real); scene.background.lerp(tmp.copy(SKY[0]).lerp(SKY[1], Math.min(1, p * 1.15)).lerp(SKY[2], night), 1 - Math.exp(-2 * real)); hemi.intensity = 1.7 - night * 0.95; sun.intensity = 2.3 - night * 1.5; sun.color.set('#fff1d6').lerp(tmp.set('#9fb0ff'), night); G.glass.material.color.set('#bfe3f2').lerp(tmp.set('#ffd76a'), night); if (!G.done.length && !title) G.glass.material.color.set('#d5dade');
  if (G.fest && dt) { const t = G.time - G.fest; if (t > 2 && t < 22 && (fw -= dt) < 0) { fw = rand(0.25, 0.6); const x = rand(-13, 13), y = rand(9, 14), z = rand(-14, 2), c = pick(ms.MS).c; au.sfx('firework'); fx.glow(x, y, z, c, 9, 0.6); for (let i = 0; i < 2; i++) fx.burst(x, y, z, i ? '#fff' : c, 26, 11, 0.24, 1.1); } if (t > 11 && !G.ended) { G.ended = 1; $('res').textContent = `かかった時間 ${mm(G.play)}${save.best && save.best < G.play - 0.5 ? `（最速 ${mm(save.best)}）` : ''}`; show('end', true); } }
  const k = title ? 0 : 1, f = foc; f.x = damp(f.x, title ? 0 : H.x + H.vx * 0.18, 5, real); f.y = damp(f.y, title ? 1 : H.y * 0.9, 4, real); f.z = damp(f.z, title ? 1 : H.z + H.vz * 0.18, 5, real); const party_ = G.fest && G.time - G.fest < 14 ? 1 : 0; G.pz = damp(G.pz || 0, party_, 1.5, real);
  const d = (title ? clamp(34 / cam.aspect, 46, 84) : camD) * (1 + (G.pz || 0) * 0.7), a = title ? 0.6 : 0.68, y = title ? G.time * 0.09 : yaw, s = G.trauma ** 2 * 0.6, q = G.time * 40; cam.position.set(f.x + Math.sin(y) * Math.cos(a) * d + Math.sin(q) * s, f.y + Math.sin(a) * d + Math.sin(q * 1.3) * s, f.z + Math.cos(y) * Math.cos(a) * d); cam.lookAt(f.x, f.y + (title ? (cam.aspect < 1 ? -3 : 0) : 0.8), f.z);
  sun.position.set(f.x - 14, 26, f.z + 15); sun.target.position.set(f.x, 0, f.z); if (title) { sun.position.set(-14, 26, 15); sun.target.position.set(0, 0, 0); }
  const mk = title || G.fest ? null : ms.mark(); fx.overlay(G.mode === 'play' && G.time >= hold ? mk : null, H); if (!title) hud(mk); for (const [o, on, z] of [[G.pond, G.pondOn], [G.basin, G.basinOn]]) o.material.color.lerp(tmp.set(on ? '#58c4f0' : '#cfd6dc'), Math.min(1, real * 4)); R.render(scene, cam);
}
function step(real) { if (G.mode !== 'play') return G.mode === 'title' ? real : 0; if (!G.fest) G.play += real; for (let r = real; r > 1e-5; r -= 1 / 60) sim(Math.min(r, 1 / 60)); return real; }
let last = 0, slow = 0, fr = 0; function loop(t) { requestAnimationFrame(loop); const r = t - last, real = clamp(r / 1000 || 0.016, 0.001, 0.05); last = t; if (window.__manual) return; if (r < 200) { fr++; if (r > 23) slow++; if (fr >= 140) { if (slow > 75 && quality) setQ(quality - 1); fr = slow = 0; } } draw(real, step(real)); }
function boot(d) { let go = 0; try { go = sessionStorage.getItem('irodori-go'); sessionStorage.removeItem('irodori-go'); } catch {} const done = d?.done || save.done || []; ms.setPlan(done.length ? d?.plan || save.plan || ms.MS.slice(0, 15).map(m => m.id) : null); for (const id of done) if (ms.MS.some(m => m.id === id)) ms.complete(id, undefined, undefined, true); if (G.done.length >= 15) G.done.length = 0; G.play = d?.play ?? save.play ?? 0; if (ms.has('cat')) ms.parts.cat.got = 1; if (ms.has('duck')) ms.parts.ducks.forEach(k => { k.home = 1; }); if (ms.has('flower')) ms.parts.fl.forEach(k => { k.on = 1; }); if (G.done.length) { $('go').textContent = 'つづきから'; $('new').hidden = false; } $('best').textContent = save.best ? `最速 ${mm(save.best)}` : ''; $('load').remove(); if (go) start(false); else if (d?.go) { start(true); } requestAnimationFrame(loop); }
window.game = { G, H, ms, step, draw, raw, inp, start, C, R, setQ }; window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? {});
