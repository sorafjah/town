// 追加の15ミッション。印にさわる形にそろえ、のぼり道は矢印が順に案内する
import * as T from 'three';
import { G } from './state.js';
import { box, ball, cone, cyl, eyes } from './models.js';
import * as fx from './fx.js';
import { sfx } from './audio.js';

// 印の形（原点が中心）
const star = () => { const s = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = i % 2 ? 0.27 : 0.6; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } return [[new T.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: false }), '#ffe45c', [0, 0, -0.1]]]; };
const SHAPE = {
  star,
  balloon: () => [[ball(0.55, 12, 10), '#ff5f7f', [0, 0, 0], [0, 0, 0], [1, 1.2, 1]], [cone(0.14, 0.18, 6), '#ff5f7f', [0, -0.72, 0]], [cyl(0.015, 0.015, 0.7, 4), '#5b4a78', [0, -1.1, 0]]],
  apple: () => [[ball(0.34, 12, 10), '#ff5a4a'], [cyl(0.04, 0.04, 0.2, 5), '#7a4a35', [0, 0.4, 0]], [box(0.26, 0.05, 0.14), '#5fc86a', [0.14, 0.42, 0]]],
  coin: () => [[cyl(0.36, 0.36, 0.1, 16), '#ffd23a', [0, 0, 0], [Math.PI / 2, 0, 0]], [box(0.09, 0.36, 0.13), '#e8a13a']],
  flag: () => [[cyl(0.06, 0.06, 1.5, 6), '#fff', [0, 0, 0]], [box(0.8, 0.5, 0.06), '#ff5a5a', [0.43, 0.48, 0]], [ball(0.12, 8, 6), '#ffd23a', [0, 0.8, 0]]],
  kitten: () => [[box(0.34, 0.3, 0.5), '#ffffff', [0, -0.1, 0]], [ball(0.24, 10, 8), '#ffffff', [0, 0.2, 0.2]], [cone(0.09, 0.2, 4), '#ff9a45', [-0.13, 0.45, 0.18]], [cone(0.09, 0.2, 4), '#ff9a45', [0.13, 0.45, 0.18]], ...eyes(0.09, 0.23, 0.42, 0.035), [box(0.07, 0.07, 0.42), '#ff9a45', [0, 0.1, -0.35], [0.9, 0, 0]]],
  lily: () => [[cyl(0.7, 0.7, 0.08, 14), '#4fa85e'], [ball(0.2, 8, 6), '#ff9ec0', [0.15, 0.18, 0]]],
  gem: () => [[ball(0.26, 4, 2), '#ffe45c', [0, 0, 0], [0, 0, 0], [1, 1.4, 1]]],
};
const roofRoute = (y, p) => y < 0.9 ? [-11.75, 1.25, 2.4] : y < 2.4 ? [-13.2, 2.6, 2] : p[2] < -1 && y < 3.6 ? [-14.4, 3.8, -2.7] : p[2] < -8 && y < 4.8 ? [-14.4, 5, -8.5] : null;
// 建物のうらへは、すきまを通る道を案内する
const kittenRoute = (y, p, H) => { if (p[2] < -12) { const x = p[0] < 0 ? -11.5 : 14; return H.z > -8 ? [x, 0, -8] : H.z > -13.6 ? [x, 0, -14.4] : null; } return p[2] > 18 && H.z < 18.2 ? [6, 0, 18.8] : null; };
const towerRoute = y => { if (y >= 4.2) return null; const i = y > 0.9 ? Math.min(3, Math.floor((y + 0.2) / 1.1)) : 0; return [1.35 + i * 1.62, 1.1 * (i + 1), -9]; };
const slideRoute = y => y < 0.6 ? [-15.3, 0.8, 9.9] : y < 1.3 ? [-14.4, 1.55, 8.4] : y < 2.3 ? [-12.8, 2.45, 8.7] : null;
const awningRoute = (y, p) => p[2] < 0 && y < 0.9 ? [-5, 1.15, -8.5] : null;

// pts は [x, y, z]。reach は横の近さ、low/high は足の高さから見て届く幅
export const EX = [
  { id: 'roof', c: '#ff8a4a', t: '屋根を とびうつろう', shape: 'star', pts: [[-14.4, 3.5, 1.2], [-14.4, 4.7, -4.3], [-14.4, 5.9, -10.2]], reach: 1.3, high: 1.9, route: roofRoute },
  { id: 'balloon', c: '#ff5f7f', t: 'はねて 風船を わろう', shape: 'balloon', pts: [[-8, 5.8, -8.65], [-2, 5.8, -8.65], [-1, 4.4, 9.9]], reach: 1.5, high: 2.4, route: awningRoute },
  { id: 'slide', c: '#4f9be0', t: 'すべり台を すべろう', shape: 'gem', pts: [[-10.5, 1.9, 8.7]], route: slideRoute, custom: 1 },
  { id: 'bus', c: '#5fc8b0', t: 'バスの 上に のろう', shape: 'gem', pts: [[0, 3, 6.6]], custom: 1 },
  { id: 'people', c: '#ffb52e', t: '町の人 5人に あいさつ', shape: 'gem', need: 5, pts: [[0, 2.4, 0]], custom: 1 },
  { id: 'kick', c: '#58a878', t: '物を 5こ けとばそう', shape: 'gem', need: 5, pts: [[0, 1.6, 0]], custom: 1 },
  { id: 'bench', c: '#c98a4a', t: 'ベンチに とびのろう', shape: 'gem', pts: [[-4.2, 1.6, -4.2], [4, 1.6, -4.2], [-5.2, 1.6, 4.2], [3.8, 1.6, 4.2]], custom: 1 },
  { id: 'apple', c: '#ff5a4a', t: 'ジャンプで りんご', shape: 'apple', pts: [[-6, 3, 8.6], [-11, 3, 15.2], [6.3, 3, 15.2], [15.6, 3, 7.4]], reach: 1.1, high: 2 },
  { id: 'fsky', c: '#7fd8ff', t: 'ふん水で 空の星へ', shape: 'star', pts: [[0, 5.8, 0]], reach: 1.8, high: 2.4 },
  { id: 'lap', c: '#e8505b', t: '町の 4つの 旗へ', shape: 'flag', pts: [[-10.8, 0.9, -6], [10.8, 0.9, -6], [6.5, 0.9, 15], [-9, 0.9, 13]], reach: 1.5 },
  { id: 'bikeflag', c: '#b98cff', t: '自転車で 旗を まわろう', shape: 'flag', pts: [[0, 0.9, 6.6], [9.6, 0.9, 0], [0, 0.9, -6.6], [-9.6, 0.9, 0]], reach: 1.6, bike: 1 },
  { id: 'lily', c: '#4fa85e', t: '池の はっぱを ふもう', shape: 'lily', pts: [[7, 0.26, 12], [9, 0.26, 14.2], [11, 0.26, 11], [12.4, 0.26, 13.2]], reach: 1 },
  { id: 'flag', c: '#ffd23a', t: '時計塔の 屋上へ', shape: 'flag', pts: [[4, 6.2, -11.6]], reach: 1.6, high: 1.2, low: 0.2, route: towerRoute },
  { id: 'kitten', c: '#ff9ec0', t: 'かくれた 子ネコを さがそう', shape: 'kitten', pts: [[-8, 0.45, -14.4], [12.6, 0.45, -14.2], [0, 0.45, 18.7]], reach: 1.2, route: kittenRoute },
  { id: 'coin', c: '#e8a13a', t: '駅の コインを あつめよう', shape: 'coin', pts: [[-3, 1.6, 17], [-1.5, 1.6, 17], [0, 1.6, 17], [1.5, 1.6, 17], [3, 1.6, 17]], reach: 0.8 },
];
for (const e of EX) Object.assign(e, { x: e.pts[0][0], y: e.pts[0][1], z: e.pts[0][2], extra: 1 });

const M = {}; let got = new Set(), slid = 0;
export function init(live) { for (const e of EX) M[e.id] = e.pts.map(p => { const m = live(SHAPE[e.shape](), e.id); m.position.set(...p); m.visible = false; return m; }); }
const total = e => e.need || e.pts.length;
export function update(now, H, A, complete) {
  let text = '';
  for (const e of EX) {
    const on = e.id === now; M[e.id].forEach((m, i) => { m.visible = on && (e.need ? true : !got.has(e.id + i)); });
    if (!on) continue;
    const hit = (k, x, y, z) => { if (got.has(e.id + k)) return; got.add(e.id + k); sfx('tick', k * 2); fx.burst(x, y, z, e.c, 14, 5, 0.16); fx.glow(x, y, z, e.c, 3, 0.4); };
    if (e.id === 'slide') { if (H.y > 2 && H.x < -11.8 && Math.abs(H.z - 8.7) < 1) slid = 1; if (slid && H.slid > G.time && H.x > -11) hit(0, H.x, H.y + 1, H.z); }
    else if (e.id === 'bus') { const B = A.bus; M.bus[0].position.set(B.x, 3, B.z); if (H.ride === B) hit(0, H.x, H.y + 1, H.z); }
    else if (e.id === 'people') { A.ppl.forEach((p, i) => { if (Math.hypot(p.x - H.x, p.z - H.z) < 1 && Math.abs(H.y - p.y) < 1) hit(i, p.x, 1.8, p.z); }); nearest(M.people[0], A.ppl.filter((p, i) => !got.has('people' + i)), H, 2.2); }
    else if (e.id === 'kick') { A.props.forEach((p, i) => { if (p.kc > G.time) hit(i, p.x, p.y + 0.5, p.z); }); nearest(M.kick[0], A.props.filter((p, i) => !got.has('kick' + i) && p.y < 1), H, 1.5); }
    else if (e.id === 'bench') e.pts.forEach(([x, , z], i) => { if (H.ground && H.y > 0.4 && H.y < 0.7 && Math.abs(H.x - x) < 1.1 && Math.abs(H.z - z) < 0.7) hit(i, x, 1, z); });
    else e.pts.forEach(([x, y, z], i) => { const d = y - H.y; if (Math.hypot(H.x - x, H.z - z) < e.reach && d > (e.low ?? -0.9) && d < (e.high ?? 1.7)) hit(i, x, y, z); });
    if (!e.custom) M[e.id].forEach(m => { if (e.shape !== 'lily' && e.shape !== 'kitten') m.rotation.y = G.time * 2; });
    else M[e.id].forEach(m => { m.rotation.y = G.time * 3; });
    const n = [...got].filter(k => k.startsWith(e.id) && /^\d+$/.test(k.slice(e.id.length))).length;
    if (total(e) > 1) text = `${Math.min(n, total(e))}/${total(e)}`;
    if (n >= total(e)) complete(e.id, clampTo(H.x), clampTo(H.z));
  }
  return text;
}
const clampTo = v => Math.max(-14, Math.min(14, v));
function nearest(m, list, H, y) { let q = null, b = 1e9; for (const o of list) { const d = Math.hypot(o.x - H.x, o.z - H.z); if (d < b) { b = d; q = o; } } if (q) m.position.set(q.x, y, q.z); else m.visible = false; }
// 矢印の行き先
let gy = 0; // 矢印は、最後に足がついた高さで決める（ジャンプ中にくるくる変わらないように）
export function mark(e, H) {
  if (H.ground) gy = H.y;
  let q = null, b = 1e9; M[e.id].forEach((m, i) => { if (!e.need && got.has(e.id + i)) return; const d = Math.hypot(m.position.x - H.x, m.position.z - H.z); if (d < b) { b = d; q = m.position; } });
  if (!q) q = M[e.id][0].position;
  const r = e.route?.(gy, [q.x, q.y, q.z], H);
  return r ? { x: r[0], y: r[1] + 1.4, z: r[2], step: r[1] } : { x: q.x, y: q.y + 1.1, z: q.z, goal: q.y };
}
