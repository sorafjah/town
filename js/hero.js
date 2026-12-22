// 主人公：走る・ジャンプ・自転車・風船・のりもの
import * as T from 'three';
import { G, rand, clamp, damp, angDiff, shake } from './state.js';
import { merge, mesh, toon, box, ball, cone, cyl, eyes, outline } from './models.js';
import { WATER, TR } from './town.js';
import * as fx from './fx.js';
import { sfx } from './audio.js';
export const local = (m, x, z) => { const dx = x - m.x, dz = z - m.z, c = Math.cos(m.a), s = Math.sin(m.a); return [dx * c - dz * s, dx * s + dz * c]; };
export const inPond = (x, z, k = 1) => ((x - WATER.x) / WATER.a) ** 2 + ((z - WATER.z) / WATER.b) ** 2 < k;
// 足もとの高さ。c は乗っている箱、m は動くのりもの
export function floor(x, z, y, vy = 0, prev = y) {
  let g = { y: Math.abs(x) < 21.6 && Math.abs(z) < 21.6 ? (inPond(x, z) ? -0.4 : 0) : -99, c: null, m: null };
  for (const c of G.col) if (x > c.x0 - 0.2 && x < c.x1 + 0.2 && z > c.z0 - 0.2 && z < c.z1 + 0.2 && c.y1 > g.y && (c.plat ? vy <= 0.01 && (c.ground || prev >= c.y1 - 0.12) : y >= c.y1 - 0.4)) { g = { y: c.y1, c, m: null }; }
  for (const m of G.movers) { const [a, b] = local(m, x, z); if (Math.abs(a) < m.w + 0.15 && Math.abs(b) < m.l + 0.15 && y >= m.top - 0.4 && m.top > g.y) g = { y: m.top, c: null, m }; }
  const r = G.ramp; if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) { const h = (x - r.x0) / (r.x1 - r.x0) * r.h; if (h > g.y && y > h - 0.6) g = { y: h, c: null, m: null, ramp: 1 }; }
  if (x > -12.25 && x < -8.8 && Math.abs(z - 8.7) < 0.65) { const h = 2.45 * (-8.8 - x) / 3.45; if (h > g.y && y > h - 0.5) g = { y: h, c: null, m: null, slide: 1 }; }
  return g;
}
export function push(o, r, y, h) {
  let hit = null;
  for (const c of G.col) { if (c.plat || y >= c.y1 - 0.36 || y + h < c.y0) continue; const px = clamp(o.x, c.x0, c.x1), pz = clamp(o.z, c.z0, c.z1); let dx = o.x - px, dz = o.z - pz, d = Math.hypot(dx, dz); if (d >= r) continue;
    if (d < 1e-5) { const e = [[o.x - c.x0, -1, 0], [c.x1 - o.x, 1, 0], [o.z - c.z0, 0, -1], [c.z1 - o.z, 0, 1]].sort((a, b) => a[0] - b[0])[0]; o.x += e[1] * (e[0] + r); o.z += e[2] * (e[0] + r); hit = [e[1], e[2], c]; } else { o.x = px + dx / d * r; o.z = pz + dz / d * r; hit = [dx / d, dz / d, c]; } }
  const q = G.ramp; if (o.z > q.z0 - r && o.z < q.z1 + r && o.x > q.x0 + 0.8 && o.x < q.x1 + r && y < (Math.min(o.x, q.x1) - q.x0) / 2.6 * q.h - 0.6) { o.x = q.x1 + r; hit = [1, 0, {}]; }
  return hit;
}
export function bikeModel(mat) { const w = z => [new T.TorusGeometry(0.33, 0.06, 6, 16), '#3a3350', [0, 0.36, z], [0, Math.PI / 2, 0]]; return mesh(merge([w(-0.55), w(0.55), [box(0.08, 0.08, 0.8), '#e8505b', [0, 0.62, 0]], [box(0.08, 0.5, 0.08), '#e8505b', [0, 0.6, -0.3]], [box(0.08, 0.62, 0.08), '#e8505b', [0, 0.65, 0.48], [-0.25, 0, 0]], [box(0.2, 0.09, 0.32), '#3a3350', [0, 0.88, -0.3]], [box(0.62, 0.07, 0.07), '#3a3350', [0, 0.98, 0.4]], [box(0.4, 0.26, 0.3), '#c98a4a', [0, 0.85, 0.72]]]), mat); }
export class Hero {
  constructor() {
    const m = this.m = toon(), g = this.g = new T.Group(), b = this.b = new T.Group(); g.add(b);
    // 赤いぼうし・茶色のかみ・水色の服・こん色のズボン・むらさきのリュック
    const SHIRT = '#27b7b0', CAP = '#f0524f', HAIR = '#6b4330';
    const body = this.torso = mesh(merge([[cone(0.46, 0.85, 12), SHIRT, [0, 0.62, 0]], [ball(0.385, 14, 10), HAIR, [0, 1.16, -0.05]], [ball(0.31, 12, 9), '#ffe0c2', [0, 1.13, 0.13]], ...eyes(0.12, 1.15, 0.42, 0.05), [ball(0.05, 6, 5), '#ff9d9d', [-0.2, 1.06, 0.36]], [ball(0.05, 6, 5), '#ff9d9d', [0.2, 1.06, 0.36]], [box(0.1, 0.03, 0.03), '#a04a4a', [0, 1.03, 0.43]],
      [ball(0.37, 14, 10), CAP, [0, 1.42, -0.02], [0, 0, 0], [1, 0.6, 1]], [box(0.4, 0.05, 0.24), CAP, [0, 1.43, 0.37], [-0.05, 0, 0]], [ball(0.07, 8, 6), '#fff', [0, 1.66, -0.02]],
      [box(0.42, 0.42, 0.22), '#8b6fe0', [0, 0.72, -0.36]], [box(0.3, 0.16, 0.08), '#ffd23a', [0, 0.64, -0.48]],
      [cyl(0.05, 0.05, 1.05, 7), '#a86f3c', [0.12, 0.85, -0.52], [0, 0, -0.6]], [cyl(0.09, 0.07, 0.14, 8), '#d6dbe8', [0.45, 1.33, -0.52], [0, 0, -0.6]], [cone(0.12, 0.34, 8), '#ff5f8f', [0.57, 1.51, -0.52], [0, 0, -0.6]]]), m); b.add(body);
    const leg = merge([[box(0.17, 0.2, 0.18), '#3f5494', [0, -0.05, 0]], [box(0.2, 0.18, 0.3), '#e8505b', [0, -0.2, 0.04]]]); this.l = [-0.15, 0.15].map(x => { const l = mesh(leg, m); l.position.set(x, 0.3, 0); b.add(l); return l; });
    const arm = merge([[box(0.14, 0.42, 0.15), SHIRT, [0, -0.16, 0]], [ball(0.09, 6, 5), '#ffe0c2', [0, -0.4, 0]]]); this.a = [-0.36, 0.36].map(x => { const l = mesh(arm, m); l.position.set(x, 0.92, 0); b.add(l); return l; });
    // 建物のうしろにいる時の影絵
    const gh = new T.Mesh(body.geometry, new T.MeshBasicMaterial({ color: '#127a74', opacity: 0.55, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, depthFunc: T.GreaterDepth, depthWrite: false })); b.add(gh);
    b.traverse(o => { o.renderOrder = 2; }); gh.renderOrder = 1; // 影絵は自分の体より先に描く（体の上にかぶらないように）
    const bal = this.bal = new T.Group(); const bg = merge([['#ff5f7f', -0.35, 0], ['#4fb0ff', 0.35, 0.1], ['#ffd23a', 0, -0.3]].flatMap(([c, x, z]) => [[ball(0.34, 12, 9), c, [x, 2.7, z], [0, 0, 0], [1, 1.2, 1]], [cyl(0.012, 0.012, 1.4, 4), '#5b4a78', [x * 0.5, 1.8, z * 0.5], [z * 0.5, 0, -x * 0.5]]])); bal.add(mesh(bg, toon())); bal.visible = false; b.add(bal);
    G.scene.add(g); Object.assign(this, { x: 0, y: 0, z: 4.6, vx: 0, vy: 0, vz: 0, rot: 0, ground: true, coy: 0, want: 0, bike: null, balT: 0, trampN: 0, sq: 0, safe: [0, 0, 4.6], step: 0, air: 0 });
  }
  hop(v) { this.vy = v; this.ground = false; this.coy = 0; this.ride = null; }
  update(dt, inp) {
    this.coy -= dt; this.want -= dt; this.sq = Math.max(0, this.sq - dt * 5); this.bcd = (this.bcd || 0) - dt; if (inp.jump) { inp.jump = false; this.want = 0.15; }
    if (this.ride) { const m = this.ride, [a, b] = local({ x: m.px, z: m.pz, a: m.pa }, this.x, this.z); this.x = m.x + a * Math.cos(m.a) + b * Math.sin(m.a); this.z = m.z - a * Math.sin(m.a) + b * Math.cos(m.a); this.rot += m.a - m.pa; }
    const il = Math.min(1, Math.hypot(inp.x, inp.z)), wet = this.ground && inPond(this.x, this.z), sp = (this.bike ? 11.8 : 6.4) * (wet ? 0.6 : 1);
    if (this.bike) { // 自転車は向いた方へ進む
      if (il > 0.2) this.rot += clamp(angDiff(this.rot, Math.atan2(inp.x, inp.z)), -1, 1) * Math.min(1, dt * 7); const s = damp(Math.hypot(this.vx, this.vz), il > 0.2 ? sp * il : 0, this.ground ? (il > 0.2 ? 2.4 : 3.5) : 0.2, dt); this.vx = Math.sin(this.rot) * s; this.vz = Math.cos(this.rot) * s;
    } else { const k = this.ground ? 14 : 5; this.vx = damp(this.vx, inp.x * sp, k, dt); this.vz = damp(this.vz, inp.z * sp, k, dt); if (il > 0.15) this.rot += angDiff(this.rot, Math.atan2(inp.x, inp.z)) * (1 - Math.exp(-14 * dt)); }
    if (this.want > 0 && this.coy > 0) { this.want = 0; this.hop(this.bike ? 7 : 9.7); this.sq = 0.6; sfx('jump'); }
    if (this.balT > 0) { this.balT -= dt; this.vy = damp(this.vy, this.y < 8.4 ? 3.4 : Math.sin(G.time * 3) * 0.5, 4, dt); if (this.balT <= 0) { sfx('pop'); fx.burst(this.x, this.y + 2.6, this.z, '#ff5f7f', 14, 5, 0.14); } } else this.vy -= (this.vy > 0 ? 22 : 27) * dt;
    // 手助け：トランポリンは中央へ、風船は雲へ、自転車はジャンプ台へ自然によせる
    if (this.trampN && !this.ground && Math.hypot(this.x - TR.x, this.z - TR.z) < 2.2) { this.vx += (TR.x - this.x) * 14 * dt; this.vz += (TR.z - this.z) * 14 * dt; }
    if (this.balT > 0 && this.pull) { this.vx += clamp(this.pull.x - this.x, -2, 2) * 9 * dt; this.vz += clamp(this.pull.z - this.z, -2, 2) * 9 * dt; }
    if (this.bike && this.vx > 3 && this.x < 5 && this.x > -9 && Math.abs(this.z - 12.6) < 2) { this.z = damp(this.z, 12.6, 5, dt); this.rot += angDiff(this.rot, Math.PI / 2) * Math.min(1, dt * 5); }
    const prev = this.y; this.x += this.vx * dt; this.z += this.vz * dt; this.y += this.vy * dt;
    const hit = push(this, 0.36, this.y, 1.4); if (hit && this.bike && Math.hypot(this.vx, this.vz) > 6 && -(this.vx * hit[0] + this.vz * hit[1]) > 5) { this.vx = hit[0] * 5; this.vz = hit[1] * 5; this.rot += Math.PI * 0; this.hop(4); shake(0.3); sfx('clunk'); }
    for (const m of G.movers) { const [a, b] = local(m, this.x, this.z); if (this.y < m.top - 0.4 && Math.abs(a) < m.w + 0.35 && Math.abs(b) < m.l + 0.35 && !(m.hit > G.time)) { m.hit = G.time + 0.6; const s = Math.sign(a) || 1, lx = Math.cos(m.a) * s, lz = -Math.sin(m.a) * s; this.vx = lx * 9; this.vz = lz * 9; this.x += lx * 0.4; this.z += lz * 0.4; this.hop(7.5); this.balT = 0; sfx(m.train ? 'whistle' : 'honk'); sfx('boing'); shake(0.25); this.onBump?.(); } }
    const f = floor(this.x, this.z, this.y, this.vy, prev), was = this.ground;
    if (this.vy <= 0 && this.y <= f.y + (was && !this.ride && f.y > -50 && this.y - f.y < 0.5 ? 0.35 : 0.001)) {
      if (f.c?.tramp) { this.y = f.y; const n = Math.min(this.trampN, 2); this.hop([11, 13.4, 15.8][n]); this.trampN++; this.sq = 1; sfx('boing'); fx.ring(this.x, this.z, 1.6, '#fff', 0.3); }
      else { if (!was && this.vy < -6) { this.sq = Math.min(1, -this.vy / 16); sfx('land'); fx.burst(this.x, f.y + 0.05, this.z, '#fff8ea', 5, 3, 0.12); } if (f.y < -0.2 && !was) { sfx('splash'); fx.burst(this.x, 0.3, this.z, '#7fd8ff', 16, 5, 0.16, 1.4); } this.y = f.y; this.vy = 0; this.ground = true; this.coy = 0.12; this.trampN = 0; this.ride = f.m; if (!f.m && !f.slide && f.y >= 0 && f.y < 1 && !hit) this.safe = [this.x, f.y, this.z]; if (f.slide && !this.bike) { this.vx = Math.max(this.vx, 7.5); if (!this.slid || this.slid < G.time) { sfx('boing'); } this.slid = G.time + 1; }
        if (f.ramp && this.bike && this.x > G.ramp.x1 - 0.5 && this.vx > 3) { this.vx = Math.max(this.vx, 11); this.rot = Math.PI / 2; this.hop(8.2); sfx('boing'); fx.burst(this.x, this.y, this.z, '#ffd23a', 12, 5, 0.15); } }
    } else { this.ground = false; if (was && this.vy > -1 && !this.bike) this.coy = 0.1; if (!f.m) this.ride = null; }
    if (this.y < -9) { const [x, y, z] = this.safe; Object.assign(this, { x: x * 0.92, y: y + 6, z: z * 0.92, vx: 0, vy: 0, vz: 0, bike: null }); sfx('fail'); fx.num(this.x, 5, this.z, 'おかえり', '#fff', 22, 1.2); }
  }
  animate(dt) {
    const s = Math.hypot(this.vx, this.vz), run = this.ground && !this.bike ? Math.min(1, s / 6) : 0; this.step += dt * (6 + s * 1.7); const w = this.step, k = this.sq * 0.35, st = !this.ground && this.vy > 2 ? 0.12 : 0;
    this.g.position.set(this.x, this.y, this.z); this.g.rotation.y = this.rot; this.b.scale.set(1 + k - st * 0.6, 1 - k + st, 1 + k - st * 0.6); this.b.position.y = (this.bike ? 0.42 : 0) + Math.abs(Math.sin(w)) * 0.09 * run; this.b.rotation.x = damp(this.b.rotation.x, run * 0.2 + (this.bike ? 0.12 : 0), 12, dt); this.b.rotation.z = Math.sin(w) * 0.05 * run;
    this.l[0].rotation.x = this.bike ? Math.sin(w * 0.8) * 0.7 - 0.6 : Math.sin(w) * run + (this.ground ? 0 : 0.6); this.l[1].rotation.x = this.bike ? -Math.sin(w * 0.8) * 0.7 - 0.6 : -Math.sin(w) * run - (this.ground ? 0 : 0.6);
    const up = this.balT > 0 || this.carry ? -2.9 : 0; this.a[0].rotation.x = damp(this.a[0].rotation.x, up || (this.bike ? -1.2 : this.ground ? -Math.sin(w) * run : -2.2), 16, dt); this.a[1].rotation.x = damp(this.a[1].rotation.x, up || (this.bike ? -1.2 : this.ground ? Math.sin(w) * run : -2.2), 16, dt); this.a[0].rotation.z = this.ground ? -0.15 : -0.5; this.a[1].rotation.z = -this.a[0].rotation.z; this.bal.visible = this.balT > 0;
    if (run > 0.8 && Math.random() < dt * 9) fx.burst(this.x, this.y + 0.05, this.z, '#fff8ea', 1, 1.5, 0.11);
  }
}
