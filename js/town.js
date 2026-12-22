// 町の地形と建物。全部まとめて1つの形にし、当たり判定は箱で持つ
import * as T from 'three';
import { G, rand, pick } from './state.js';
import { merge, box, ball, cone, cyl, rock, paint, mesh, outline, lines, eyes, toon } from './models.js';
const baked = [], glass = [], flat = []; const M = new T.Matrix4();
const bake = (parts, x = 0, y = 0, z = 0, ry = 0, list = baked) => { const g = merge(parts); M.makeRotationY(ry).setPosition(x, y, z); g.applyMatrix4(M); g.attributes.sm.applyMatrix4(new T.Matrix4().makeRotationY(ry)); list.push(g); };
export function join(list) { const o = new T.BufferGeometry(); for (const k of ['position', 'normal', 'color', 'sm']) { let n = 0; for (const g of list) n += g.attributes[k].array.length; const a = new Float32Array(n); n = 0; for (const g of list) { a.set(g.attributes[k].array, n); n += g.attributes[k].array.length; } o.setAttribute(k, new T.BufferAttribute(a, 3)); } return o; }
export const solid = (x, z, w, d, y1, y0 = -1, o = {}) => { const c = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y0, y1, ...o }; G.col.push(c); return c; };
// 角の丸い四角の線路・道路
export function path(hx, hz, r) { const a = hx - r, b = hz - r, q = Math.PI * r / 2, seg = [[2 * a, s => [-a + s, hz, Math.PI / 2]], [q, s => { const t = s / r; return [a + Math.sin(t) * r, b + Math.cos(t) * r, Math.PI / 2 + t]; }], [2 * b, s => [hx, b - s, Math.PI]], [q, s => { const t = s / r; return [a + Math.cos(t) * r, -b - Math.sin(t) * r, Math.PI + t]; }], [2 * a, s => [a - s, -hz, Math.PI * 1.5]], [q, s => { const t = s / r; return [-a - Math.sin(t) * r, -b - Math.cos(t) * r, Math.PI * 1.5 + t]; }], [2 * b, s => [-hx, -b + s, 0]], [q, s => { const t = s / r; return [-a - Math.cos(t) * r, b + Math.sin(t) * r, t]; }]], len = seg.reduce((s, v) => s + v[0], 0); return { len, at: s => { s = ((s % len) + len) % len; for (const [l, f] of seg) { if (s < l) return f(s); s -= l; } return seg[0][1](0); } }; }
export const RAIL = path(19.2, 19.2, 4.5), ROAD = path(9.6, 6.6, 2);
function house(x, z, w, d, h, ry, o) {
  const p = [[box(w, h, d), o.wall, [0, h / 2, 0]], [box(w + 0.08, 0.35, d + 0.08), o.base || '#8d7a86', [0, 0.17, 0]]], g = [];
  if (o.flat) { p.push([box(w + 0.3, 0.28, d + 0.3), o.roof, [0, h - 0.13, 0]]); }
  else { const s = new T.Shape([new T.Vector2(-d / 2 - 0.35, 0), new T.Vector2(d / 2 + 0.35, 0), new T.Vector2(0, d * 0.42)]); const e = new T.ExtrudeGeometry(s, { depth: w + 0.5, bevelEnabled: false }); p.push([e, o.roof, [-w / 2 - 0.25, h, 0], [0, Math.PI / 2, 0]]); p.push([box(0.5, 1.1, 0.5), o.base || '#8d7a86', [w * 0.28, h + d * 0.36, -d * 0.12]]); }
  const D = o.door ?? 0; p.push([box(1.05, 1.75, 0.12), o.dc || '#7a4a35', [D, 0.87, d / 2 + 0.03]], [box(1.25, 0.12, 0.3), '#fff3dc', [D, 1.82, d / 2 + 0.1]], [ball(0.07, 6, 5), '#ffd23a', [D + 0.35, 0.85, d / 2 + 0.12]]);
  for (let f = 0; f * 1.9 + 1.2 < h - 0.4; f++) for (let i = -1; i <= 1; i++) { const X = i * w * 0.31; if (f === 0 && Math.abs(X - D) < 1.15) continue; const Y = f * 1.9 + 1.25; if (o.awn && f === 0) { p.push([box(w * 0.26, 1.15, 0.1), '#fff3dc', [X, Y - 0.1, d / 2 + 0.02]]); g.push([box(w * 0.22, 0.95, 0.06), '#ffffff', [X, Y - 0.1, d / 2 + 0.06]]); } else { p.push([box(0.88, 0.98, 0.1), '#fff3dc', [X, Y, d / 2 + 0.02]], [box(0.95, 0.12, 0.26), '#fff3dc', [X, Y - 0.52, d / 2 + 0.1]]); g.push([box(0.66, 0.76, 0.06), '#ffffff', [X, Y, d / 2 + 0.06]]); if (f) p.push([box(0.8, 0.2, 0.22), pick(['#ff7b8f', '#ffcf4a', '#b98cff']), [X, Y - 0.38, d / 2 + 0.17]]); } }
  if (o.sign) p.push([box(w * 0.62, 0.6, 0.16), o.sc || '#fff3dc', [0, o.awn ? 3.05 : h - 0.75, d / 2 + 0.12]], ...o.sign);
  bake(p, x, 0, z, ry); bake(g, x, 0, z, ry, glass);
  const s = Math.abs(Math.sin(ry)) > 0.5; solid(x, z, s ? d : w, s ? w : d, h);
  if (o.awn) { const a = [], n = Math.round(w / 0.6); for (let i = 0; i < n; i++) a.push([box(w / n, 0.12, 1.5), i % 2 ? '#fff8ea' : o.awn, [(i + 0.5) * w / n - w / 2, 2.35, d / 2 + 0.72], [0.22, 0, 0]], [box(w / n, 0.3, 0.06), i % 2 ? '#fff8ea' : o.awn, [(i + 0.5) * w / n - w / 2, 2.06, d / 2 + 1.45]]); bake(a, x, 0, z, ry); }
}
export const WATER = { x: 9.6, z: 12.6, a: 4.3, b: 2.9 };
export const TR = { x: -1, z: 9.9 };
export const LAMPS = [[-7, -4.2], [0, -4.4], [7, -4.2], [7, 4.2], [-7, 4.2]];
export const lampM = [];
export function build() {
  const s = G.scene;
  // 台座・草・道
  bake([[box(43, 1, 43), '#8fce6e', [0, -0.5, 0]], [box(43.2, 0.9, 43.2), '#a8784f', [0, -1.45, 0]], [box(43.6, 0.7, 43.6), '#7a5138', [0, -2.2, 0]], [box(46, 0.8, 46), '#5a3b2b', [0, -2.95, 0]]]);
  const p = []; for (let i = 0; i < 16; i++) for (let j = 0; j < 10; j++) p.push([box(0.97, 0.08, 0.97), (i + j) % 2 ? '#f3d9b0' : '#e9c595', [i - 7.5, 0.02, j - 4.5]]);
  for (let t = 0; t < RAIL.len; t += 0.9) { const [x, z, a] = RAIL.at(t); p.push([box(1.5, 0.1, 0.32), '#8a6248', [x, 0.05, z], [0, a, 0]]); for (const o of [-0.5, 0.5]) p.push([box(0.1, 0.12, 0.95), '#9aa3b5', [x + Math.cos(a) * o, 0.13, z - Math.sin(a) * o], [0, a, 0]]); }
  for (let t = 0; t < ROAD.len; t += 0.5) { const [x, z, a] = ROAD.at(t); p.push([box(3, 0.06, 0.62), '#6f7690', [x, 0.03, z], [0, a, 0]]); if (Math.floor(t) % 2 && t % 1 === 0) p.push([box(0.14, 0.03, 0.6), '#fff8ea', [x, 0.07, z], [0, a, 0]]); }
  for (const [x, z, h] of [[0, 6.6, 0], [0, -6.6, 0], [9.6, 0, 1], [-9.6, 0, 1]]) for (let i = -2; i <= 2; i++) p.push(h ? [box(2.7, 0.03, 0.3), '#fff8ea', [x, 0.075, z + i * 0.6]] : [box(0.3, 0.03, 2.7), '#fff8ea', [x + i * 0.6, 0.075, z]]);
  p.push([box(24, 0.1, 1.4), '#d9cbb8', [0, 0, -8.7]], [box(13, 0.06, 2.2), '#e2b98a', [-1.5, 0.02, 12.6]], [box(2.2, 0.06, 8), '#e2b98a', [-1, 0.02, 12]], [box(13, 0.05, 1.7), '#e2b98a', [9, 0.02, 8.75]]);
  bake(p, 0, 0, 0, 0, flat);
  // 建物
  house(-8, -11.4, 5, 4, 4.6, 0, { wall: '#ffd9a0', roof: '#d9653f', awn: '#ff8a4a', door: -1.5, sign: [[ball(0.42, 10, 8), '#d98a3c', [0, 3.1, 2.25], [0, 0, 0], [1.5, 0.75, 0.6]], [box(0.08, 0.4, 0.1), '#ffe2ac', [-0.25, 3.15, 2.5], [0, 0, 0.4]], [box(0.08, 0.4, 0.1), '#ffe2ac', [0.1, 3.15, 2.52], [0, 0, 0.4]]] });
  house(-2, -11.4, 4.6, 4, 5.6, 0, { wall: '#a8d8e8', roof: '#4f7fc4', awn: '#4f9be0', door: 1.3, sign: [[box(0.6, 0.42, 0.14), '#e8505b', [-0.32, 3.05, 2.2], [0, 0, 0.08]], [box(0.6, 0.42, 0.14), '#e8505b', [0.32, 3.05, 2.2], [0, 0, -0.08]]] });
  house(10, -11.4, 5, 4, 4.8, 0, { wall: '#f6b8c4', roof: '#a0587a', awn: '#e8607f', door: 1.5, sign: [[cyl(0.26, 0.2, 0.4, 10), '#ffffff', [0, 3.05, 2.3]], [cyl(0.2, 0.2, 0.05, 10), '#7a4a35', [0, 3.26, 2.3]]] });
  const E = Math.PI / 2; house(-14.4, 1.2, 4.2, 3.8, 2.6, E, { wall: '#ffe08a', roof: '#c98a3a', flat: 1, dc: '#4f9b6a' }); house(-14.4, -4.3, 4.4, 3.8, 3.8, E, { wall: '#b8e0a0', roof: '#5f9b58', flat: 1, dc: '#d9653f' }); house(-14.4, -10.2, 4.6, 4.2, 5, E, { wall: '#d3bdf0', roof: '#8a68b8', flat: 1 });
  house(14.4, -3.6, 5, 3.8, 3.6, -E, { wall: '#ffc3d8', roof: '#58a878', awn: '#58b878', sign: [[ball(0.3, 8, 6), '#ff7b8f', [-0.5, 3.05, 2.2]], [ball(0.3, 8, 6), '#ffd23a', [0, 3.1, 2.25]], [ball(0.3, 8, 6), '#b98cff', [0.5, 3.05, 2.2]]] }); house(14.4, 3.6, 4.6, 3.8, 3.4, -E, { wall: '#eaf4ff', roof: '#4f7fc4', dc: '#4f7fc4', sc: '#4f9be0', sign: [[cyl(0.17, 0.17, 0.36, 10), '#fff', [0, 2.6, 2.1]], [cyl(0.09, 0.17, 0.18, 10), '#fff', [0, 2.86, 2.1]]] });
  // 屋根へ登る箱と、しましま屋根のトランポリン
  const crate = (x, z, s, y = 0, c = '#d99a58') => { bake([[box(s, s, s), c, [0, s / 2, 0]], [box(s + 0.06, 0.14, s + 0.06), '#a86f3c', [0, s - 0.07, 0]], [box(s + 0.06, 0.14, s + 0.06), '#a86f3c', [0, 0.07, 0]]], x, y, z); solid(x, z, s, s, y + s, y - 1); };
  crate(-11.75, 2.4, 1.25); crate(-5, -8.5, 1.15); 
  G.tramp = [[-8, 5], [-2, 4.6], [10, 5]].map(([x, w]) => solid(x, -8.65, w, 1.6, 2.35, 2.2, { plat: 1, tramp: 1 })); G.tramp.push(solid(11.8, -3.6, 1.6, 5, 2.35, 2.2, { plat: 1, tramp: 1 }));
  // 時計塔
  const tw = [[box(3.4, 5.4, 3.4), '#e8a06a', [0, 2.7, 0]], [box(3.7, 0.5, 3.7), '#b8653f', [0, 0.25, 0]], [box(3.8, 0.3, 3.8), '#fff3dc', [0, 5.25, 0]], [box(3.5, 1.5, 3.5), '#e8a06a', [0, 9, 0]], [cyl(0.78, 0.78, 0.16, 20), '#fff8ea', [0, 9, 1.77], [Math.PI / 2, 0, 0]], [cyl(0.9, 0.9, 0.12, 20), '#5b4a78', [0, 9, 1.73], [Math.PI / 2, 0, 0]], [box(0.1, 0.55, 0.08), '#2b2440', [0, 9.22, 1.88]], [box(0.42, 0.1, 0.08), '#2b2440', [0.17, 9, 1.88]], [cone(2.9, 2.2, 4), '#4f7fc4', [0, 10.85, 0], [0, Math.PI / 4, 0]], [ball(0.25), '#ffd23a', [0, 12, 0]]];
  for (const a of [-1.55, 1.55]) for (const b of [-1.55, 1.55]) tw.push([box(0.28, 3, 0.28), '#fff3dc', [a, 6.8, b]]); bake(tw, 4, 0, -11.6); solid(4, -11.6, 3.4, 3.4, 5.4);
  // 左から右へのぼる、幅の広い階段
  for (let i = 0; i < 4; i++) { const h = 1.1 * (i + 1), x = 1.35 + i * 1.62; bake([[box(1.6, h, 1.75), i % 2 ? '#ffd23a' : '#ff8a4a', [0, h / 2, 0]], [box(1.62, 0.12, 1.78), '#fff3dc', [0, h - 0.05, 0]]], x, 0, -9); solid(x, -9, 1.62, 1.75, h); }
  // 地面のトランポリン
  bake([[new T.TorusGeometry(1.25, 0.14, 8, 28), '#e8505b', [0, 0.42, 0], [Math.PI / 2, 0, 0]], [cyl(1.2, 1.2, 0.06, 28), '#4fb0ff', [0, 0.4, 0]], ...[0, 1, 2, 3, 4, 5].map(i => [cyl(0.07, 0.07, 0.42, 6), '#5b4a78', [Math.sin(i * 1.047) * 1.2, 0.2, Math.cos(i * 1.047) * 1.2]])], TR.x, 0, TR.z); G.tramp.push(solid(TR.x, TR.z, 2.3, 2.3, 0.4, -1, { plat: 1, tramp: 1, ground: 1 }));
  // 噴水
  bake([[cyl(2.35, 2.5, 0.5, 20), '#d6dbe8', [0, 0.25, 0]], [cyl(0.35, 0.5, 1.3, 10), '#d6dbe8', [0, 0.9, 0]], [cyl(0.95, 0.35, 0.3, 14), '#d6dbe8', [0, 1.5, 0]]]);
  // 公園：ゴール・すべり台・ブランコ
  bake([[cyl(0.09, 0.09, 2.1, 8), '#fff', [0, 1.05, -1.9]], [cyl(0.09, 0.09, 2.1, 8), '#fff', [0, 1.05, 1.9]], [cyl(0.09, 0.09, 3.9, 8), '#fff', [0, 2.1, 0], [Math.PI / 2, 0, 0]], ...Array.from({ length: 9 }, (_, i) => [box(0.04, 2.05, 0.04), '#e8eef5', [-1, 1, i * 0.47 - 1.9], [0, 0, -0.15]]), ...[0.5, 1, 1.5].map(y => [box(0.04, 0.04, 3.8), '#e8eef5', [-1.1 + y * 0.1, y, 0]])], -15.7, 0, 12.4); solid(-17, 12.4, 0.3, 4.2, 2.1); solid(-16.3, 10.4, 1.3, 0.2, 2.1); solid(-16.3, 14.4, 1.3, 0.2, 2.1);
  const sl = [[box(1.5, 0.15, 1.5), '#ff8a4a', [0, 2.4, 0]], [box(1.1, 0.12, 4.1), '#4f9be0', [0, 1.28, 2.45], [0.6, 0, 0]]]; for (const a of [-0.65, 0.65]) sl.push([box(0.12, 0.35, 4.1), '#ffd23a', [a * 0.9, 1.45, 2.45], [0.6, 0, 0]], [box(0.14, 2.4, 0.14), '#e8505b', [a, 1.2, -0.6]], [box(0.14, 2.4, 0.14), '#e8505b', [a, 1.2, 0.6]]); bake(sl, -13, 0, 8.7, E); for (let i = 0; i < 2; i++) crate(-14.6 + (i ? 0.2 : -0.7), 9.2 + (i ? -0.8 : 0.7), 0.8 + i * 0.75, 0, '#ffd23a'); solid(-13, 8.7, 1.5, 1.5, 2.45, 2.3, { plat: 1 });
  // 池と自転車のジャンプ台
  bake([[cyl(1, 1.06, 0.14, 28), '#c9d2dc', [0, 0.05, 0], [0, 0, 0], [WATER.a + 0.35, 1, WATER.b + 0.35]]], WATER.x, 0, WATER.z);
  const wd = new T.Shape([new T.Vector2(0, 0), new T.Vector2(2.6, 0), new T.Vector2(2.6, 1.3)]), wg = new T.ExtrudeGeometry(wd, { depth: 2.2, bevelEnabled: false }); bake([[wg, '#ff8a4a', [0, 0, -1.1]], ...[0, 1, 2].map(i => [box(0.5, 0.05, 0.4), '#fff8ea', [0.6 + i * 0.75, 0.33 + i * 0.375, 0], [0, 0, 0.464]])], 2.3, 0, 12.6); G.ramp = { x0: 2.3, x1: 4.9, z0: 11.5, z1: 13.7, h: 1.3 };
  // 駅
  bake([[box(9, 0.8, 1.9), '#d9cbb8', [0, 0.4, 0]], [box(9, 0.06, 0.25), '#ffd23a', [0, 0.82, 0.8]], ...[-3.4, 3.4].flatMap(x => [[box(0.18, 2.6, 0.18), '#4f7fc4', [x, 2, -0.6]]]), [box(8.4, 0.2, 2), '#e8505b', [0, 3.35, -0.1], [0.1, 0, 0]], [box(2.6, 0.6, 0.12), '#fff8ea', [0, 2.7, -0.6]], [box(2.6, 0.14, 0.14), '#4f7fc4', [0, 2.6, -0.59]]], 0, 0, 17.1); solid(0, 17.1, 9, 1.9, 0.8); crate(-5.1, 17.2, 0.55, 0, '#d9cbb8');
  // 木・ベンチ・生け垣
  for (const [x, z, k] of [[-17, -15.5, 1.2], [-12, -15.8, 1], [-5, -15.6, 1.3], [1, -15.8, 1], [7, -15.6, 1.1], [13, -15.6, 1.3], [17, -14, 1], [17, -9.5, 1.1], [16.8, 7.4, 0.9], [16.6, 15.6, 1.2], [12, 16.6, 1], [6.3, 16.4, 0.9], [-17, 6, 1], [-16.6, 16.4, 1.2], [-11, 16.4, 1], [-7.5, 15.9, 1.1], [-17.2, -1.6, 0.8], [-6, 9.7, 0.9]]) { const c = pick(['#4fa85e', '#69b856', '#3f9b6a', '#ff9ec0']); bake([[cyl(0.16, 0.24, 1.2, 7), '#8a5a3c', [0, 0.6, 0]], [rock(0.95), c, [0, 1.9, 0]], [rock(0.65), c, [0.5, 2.55, 0.1]], [rock(0.55), c, [-0.5, 2.4, -0.2]]].map(q => [q[0], q[1], q[2].map(v => v * k), q[3], [k, k, k]]), x, 0, z, rand(6)); solid(x, z, 0.5 * k, 0.5 * k, 3 * k); }
  for (const [x, z, a] of [[-4.2, -4.2, 0], [4, -4.2, 0], [-5.2, 4.2, Math.PI], [3.8, 4.2, Math.PI]]) { bake([[box(1.7, 0.12, 0.55), '#c98a4a', [0, 0.48, 0]], [box(1.7, 0.5, 0.1), '#c98a4a', [0, 0.85, -0.26]], [box(0.12, 0.48, 0.5), '#5b4a78', [-0.7, 0.24, 0]], [box(0.12, 0.48, 0.5), '#5b4a78', [0.7, 0.24, 0]]], x, 0, z, a); solid(x, z, 1.7, 0.6, 0.55); }
  LAMPS.forEach(([x, z]) => { bake([[cyl(0.09, 0.14, 2.8, 8), '#4a4468', [0, 1.4, 0]], [cyl(0.25, 0.3, 0.2, 8), '#4a4468', [0, 0.1, 0]], [cone(0.36, 0.25, 8), '#4a4468', [0, 3.28, 0]]], x, 0, z); solid(x, z, 0.25, 0.25, 3); const m = new T.Mesh(ball(0.27, 10, 8), new T.MeshBasicMaterial({ color: '#fff' })); m.position.set(x, 2.98, z); s.add(m); lampM.push(m); });
  for (const [x, z] of [[3.05, 0], [6.6, 0]]) bake([[box(0.14, 0.3, 6.4), '#b8653f', [0, 0.15, 0]]], x, 0, z);
  const st = mesh(join(baked), paint); st.receiveShadow = true; s.add(st); const fl = mesh(join(flat), paint, false); fl.castShadow = false; fl.receiveShadow = true; s.add(fl);
  G.glass = new T.Mesh(join(glass), new T.MeshBasicMaterial({ color: '#bfe3f2' })); s.add(G.glass);
  // 水面
  const wm = new T.MeshBasicMaterial({ color: '#58c4f0', transparent: true, opacity: 0.88 }); G.pond = new T.Mesh(new T.CircleGeometry(1, 40), wm); G.pond.rotation.x = -Math.PI / 2; G.pond.scale.set(WATER.a, WATER.b, 1); G.pond.position.set(WATER.x, 0.2, WATER.z); G.basin = new T.Mesh(new T.CircleGeometry(2.1, 30), wm.clone()); G.basin.rotation.x = -Math.PI / 2; G.basin.position.y = 0.52; s.add(G.pond, G.basin);
}
