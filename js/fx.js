// 演出：破片・光・稲妻・斬撃・地面の予告・数字
import * as T from 'three';
import { G, rand, clamp } from './state.js';
const dummy = new T.Object3D(), col = new T.Color(), ZERO = new T.Matrix4().makeScale(0, 0, 0);
let chunks, glows, bolts, boltGeo, slashes = [], decals = [], ctx, cv, dpr = 1; const N = 420, NG = 150;
const cs = [], gs = [], bs = [], nums = [], v = new T.Vector3();
let ci = 0, gi = 0;
export function init(scene, canvas) {
  cv = canvas; ctx = cv.getContext('2d');
  chunks = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial(), N);
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, '#fff'); g.addColorStop(0.25, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  glows = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), blending: T.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, fog: false }), NG);
  for (const [m, n, a] of [[chunks, N, cs], [glows, NG, gs]]) { m.frustumCulled = false; for (let i = 0; i < n; i++) { m.setMatrixAt(i, ZERO); m.setColorAt(i, col.set('#fff')); a.push({ life: 0 }); } scene.add(m); }
  glows.renderOrder = 5;
  boltGeo = new T.BufferGeometry(); boltGeo.setAttribute('position', new T.BufferAttribute(new Float32Array(3600 * 3), 3).setUsage(T.DynamicDrawUsage)); boltGeo.setAttribute('color', new T.BufferAttribute(new Float32Array(3600 * 3), 3).setUsage(T.DynamicDrawUsage));
  bolts = new T.Mesh(boltGeo, new T.MeshBasicMaterial({ vertexColors: true, blending: T.AdditiveBlending, transparent: true, depthWrite: false, depthTest: false, side: T.DoubleSide, fog: false })); bolts.frustumCulled = false; bolts.renderOrder = 6; scene.add(bolts);
  const sg = new T.PlaneGeometry(1, 1, 36, 1), dg = new T.PlaneGeometry(2, 2); dg.rotateX(-Math.PI / 2);
  for (let i = 0; i < 16; i++) {
    const m = new T.Mesh(sg, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { t: { value: 0 }, arc: { value: 2 }, dir: { value: 1 }, c: { value: new T.Color() } },
      vertexShader: 'uniform float arc,dir;varying vec2 u;void main(){u=uv;float a=(uv.x-.5)*arc*dir,r=mix(.42,1.,uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(sin(a)*r,(1.-uv.y)*.12,cos(a)*r,1.);}',
      fragmentShader: 'uniform float t;uniform vec3 c;varying vec2 u;void main(){float p=t*1.9;float a=smoothstep(p-1.,p,u.x)*step(u.x,p)*(1.-smoothstep(.45,1.,t));float e=pow(u.y,2.2)*smoothstep(1.,.9,u.y);gl_FragColor=vec4(mix(c,vec3(1.),pow(u.y,7.)),a*e*1.5);}' }));
    m.visible = false; m.frustumCulled = false; m.renderOrder = 4; scene.add(m); slashes.push({ m, life: 0 });
  }
  for (let i = 0; i < 60; i++) {
    const m = new T.Mesh(dg, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, mode: { value: 0 }, w: { value: 0.1 }, c: { value: new T.Color() } },
      vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform float t,mode,w;uniform vec3 c;varying vec2 u;void main(){float r=length(u),a=0.;
      if(mode<.5){a=step(r,1.)*.2+step(r,t)*.3+smoothstep(1.-w,1.-w*.6,r)*step(r,1.)*.75;}
      else if(mode<1.5){a=.2+step((1.-u.y)*.5,t)*.3+step(.9,abs(u.x))*.6;}
      else if(mode<2.5){a=smoothstep(1.-w,1.,r)*step(r,1.)*(1.-t);}
      else if(mode<3.5){float g=atan(u.y,u.x)+t*3.;a=(smoothstep(.06,.0,abs(r-.9))+smoothstep(.05,.0,abs(r-.6))+step(.8,cos(g*6.))*step(.6,r)*step(r,.9))*min(1.,t*4.)*.9;}
      else if(mode<4.5){a=smoothstep(1.,.2,r)*.5*(1.-smoothstep(.6,1.,t));}
      else{float g=abs(atan(u.x,-u.y));a=step(g,1.05)*step(r,1.)*(.2+step(r,t)*.35+step(1.-w,r)*.5);}
      if(a<.01)discard;gl_FragColor=vec4(c,a);
      #include <colorspace_fragment>
      }` }));
    m.visible = false; m.renderOrder = 1; scene.add(m); decals.push({ m, life: 0, max: 1 });
  }
}
export function resize(w, h, d) { dpr = d; cv.width = w * d; cv.height = h * d; }
export function burst(x, y, z, color, n = 8, sp = 6, size = 0.16, up = 1) {
  for (let i = 0; i < n; i++) { const p = cs[ci], a = rand(6.283), s = rand(0.3, 1) * sp; col.set(color).multiplyScalar(rand(0.8, 1.25)); chunks.setColorAt(ci, col); ci = (ci + 1) % N;
    Object.assign(p, { life: rand(0.3, 0.75), x, y, z, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: rand(1, 6) * up, s: size * rand(0.5, 1.4), r: rand(6), g: 16 }); p.max = p.life; }
  chunks.instanceColor.needsUpdate = true;
}
export function glow(x, y, z, color, size = 2, life = 0.25, vy = 0) { const p = gs[gi]; p.i = gi; Object.assign(p, { life, max: life, x, y, z, size, vy, c: color }); gi = (gi + 1) % NG; }
export function bolt(ax, ay, az, bx, by, bz, color = '#ffe45c', w = 0.16) { if (bs.length < 34) bs.push({ a: [ax, ay, az], b: [bx, by, bz], c: new T.Color(color), life: 0.2, w, t: 0, j: null }); }
export function slash(x, z, rot, r, color, arc = 2.6, dir = 1, life = 0.24, y = 0.75) { const s = slashes.find(s => s.life <= 0) || slashes[0]; s.life = s.max = life; s.m.visible = true; s.m.position.set(x, y, z); s.m.rotation.y = rot; s.m.scale.setScalar(r); const u = s.m.material.uniforms; u.arc.value = arc; u.dir.value = dir; u.c.value.set(color); return s; }
export function decal(mode, x, z, r, color, life, o = {}) {
  const d = decals.find(d => d.life <= 0) || decals[0]; d.life = d.max = life; d.mode = mode; d.grow = o.grow; d.r = r; const u = d.m.material.uniforms; u.mode.value = mode; u.c.value.set(color); u.w.value = o.w || 0.1; u.t.value = 0;
  d.m.visible = true; d.m.material.blending = o.add ? T.AdditiveBlending : T.NormalBlending; d.m.position.set(x, 0.04 + Math.random() * 0.02, z); d.m.rotation.set(0, o.rot || 0, 0); d.m.scale.set(o.sx || r, 1, r); if (o.grow) d.m.scale.setScalar(0.1); return d;
}
export const ring = (x, z, r, color, life = 0.4, w = 0.25) => decal(2, x, z, r, color, life, { grow: true, w, add: true });
export function boom(x, z, r, color = '#ff8a3c') {
  glow(x, 0.9, z, '#fff3c4', r * 2.3, 0.16); glow(x, 0.9, z, color, r * 3, 0.4); ring(x, z, r * 1.15, color, 0.42, 0.35); decal(4, x, z, r * 0.8, '#140a18', 2.2);
  burst(x, 0.6, z, color, 12, 9, 0.22, 1.5); burst(x, 0.6, z, '#4a3a4e', 6, 6, 0.32, 1.6);
}
export function num(x, y, z, text, color = '#fff', size = 20, life = 0.7) { if (nums.length > 46) nums.shift(); nums.push({ x: x + rand(-0.3, 0.3), y, z, text: String(text), color, size, life, max: life }); }
export function clear() { cs.forEach(p => p.life = 0); gs.forEach(p => p.life = 0); bs.length = nums.length = 0; for (const s of [...slashes, ...decals]) { s.life = 0; s.m.visible = false; } }
export function update(dt) {
  for (let i = 0; i < N; i++) { const p = cs[i]; if (p.life <= 0) { if (p.on) { chunks.setMatrixAt(i, ZERO); p.on = 0; } continue; } p.on = 1; p.life -= dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < 0.08) { p.y = 0.08; p.vy *= -0.4; p.vx *= 0.7; p.vz *= 0.7; }
    dummy.position.set(p.x, p.y, p.z); dummy.rotation.set(p.r + p.life * 9, p.r, 0); dummy.scale.setScalar(Math.max(0, p.s * Math.min(1, p.life / p.max * 2))); dummy.updateMatrix(); chunks.setMatrixAt(i, dummy.matrix); }
  chunks.instanceMatrix.needsUpdate = true;
  dummy.quaternion.copy(G.camera.quaternion);
  for (let i = 0; i < NG; i++) { const p = gs[i]; if (p.life <= 0) { if (p.on) { glows.setMatrixAt(i, ZERO); p.on = 0; } continue; } p.on = 1; p.life -= dt; p.y += p.vy * dt; const k = clamp(p.life / p.max, 0, 1);
    dummy.position.set(p.x, p.y, p.z); dummy.quaternion.copy(G.camera.quaternion); dummy.scale.setScalar(p.size * (1.15 - k * 0.15)); dummy.updateMatrix(); glows.setMatrixAt(i, dummy.matrix); glows.setColorAt(i, col.set(p.c).multiplyScalar(k)); }
  glows.instanceMatrix.needsUpdate = true; glows.instanceColor.needsUpdate = true;
  for (const s of slashes) if (s.life > 0) { s.life -= dt; s.m.material.uniforms.t.value = 1 - Math.max(0, s.life) / s.max; if (s.life <= 0) s.m.visible = false; }
  for (const d of decals) if (d.life > 0) { d.life -= dt; const t = 1 - Math.max(0, d.life) / d.max; d.m.material.uniforms.t.value = t; if (d.grow) d.m.scale.setScalar(d.r * (1 - (1 - t) ** 3)); if (d.life <= 0) d.m.visible = false; }
  drawBolts(dt);
  for (let i = nums.length; i--;) if ((nums[i].life -= dt) <= 0) nums.splice(i, 1);
}
function drawBolts(dt) {
  const P = boltGeo.attributes.position.array, K = boltGeo.attributes.color.array; let n = 0;
  const cam = G.camera.position, d = new T.Vector3(), s = new T.Vector3();
  const quad = (p, q, w, c, m) => { d.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]); s.set(cam.x - p[0], cam.y - p[1], cam.z - p[2]).cross(d).normalize().multiplyScalar(w);
    for (const [a, f] of [[p, 1], [p, -1], [q, 1], [q, 1], [p, -1], [q, -1]]) { if (n >= 3600) return; const i = n * 3; P[i] = a[0] + s.x * f; P[i + 1] = a[1] + s.y * f; P[i + 2] = a[2] + s.z * f; K[i] = c.r * m; K[i + 1] = c.g * m; K[i + 2] = c.b * m; n++; } };
  const white = new T.Color('#fff');
  for (let i = bs.length; i--;) { const b = bs[i]; b.life -= dt; b.t -= dt; if (b.life <= 0) { bs.splice(i, 1); continue; }
    if (b.t <= 0) { b.t = 0.035; const L = Math.hypot(b.b[0] - b.a[0], b.b[1] - b.a[1], b.b[2] - b.a[2]), k = 7, j = Math.min(0.55, L * 0.11); b.j = []; for (let q = 0; q <= k; q++) { const f = q / k, e = q && q < k ? j : 0; b.j.push([0, 1, 2].map(a => b.a[a] + (b.b[a] - b.a[a]) * f + rand(-e, e))); } }
    const m = b.life / 0.2; for (let q = 0; q < 7; q++) { quad(b.j[q], b.j[q + 1], b.w * 1.9, b.c, m * 0.55); quad(b.j[q], b.j[q + 1], b.w * 0.5, white, m); } }
  boltGeo.setDrawRange(0, n); boltGeo.attributes.position.needsUpdate = boltGeo.attributes.color.needsUpdate = true;
}
export const proj = (x, y, z) => { v.set(x, y, z).project(G.camera); return [(v.x * 0.5 + 0.5) * cv.width, (-v.y * 0.5 + 0.5) * cv.height]; };
export function overlay(m, h) {
  ctx.clearRect(0, 0, cv.width, cv.height); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; const W = cv.width, H = cv.height;
  if (m) {
    const [x, y] = proj(m.x, m.y + Math.sin(G.time * 5) * 0.18, m.z), on = v.z < 1 && x > 24 * dpr && x < W - 24 * dpr && y > 105 * dpr && y < H - 40 * dpr, s = 21 * dpr; ctx.fillStyle = m.c; ctx.strokeStyle = '#2b2440'; ctx.lineWidth = 4.5 * dpr;
    if (on) { ctx.beginPath(); ctx.moveTo(x, y + s * 1.1); ctx.lineTo(x - s, y - s * 0.15); ctx.lineTo(x - s * 0.42, y - s * 0.15); ctx.lineTo(x - s * 0.42, y - s * 1.1); ctx.lineTo(x + s * 0.42, y - s * 1.1); ctx.lineTo(x + s * 0.42, y - s * 0.15); ctx.lineTo(x + s, y - s * 0.15); ctx.closePath(); ctx.stroke(); ctx.fill(); }
    if (m.d > 3.2) { const dx = (m.x - h.x) / m.d, dz = (m.z - h.z) / m.d, [ax, ay] = proj(h.x + dx * 1.7, h.y + 0.1, h.z + dz * 1.7), [bx, by] = proj(h.x + dx * 2.5, h.y + 0.1, h.z + dz * 2.5); ctx.save(); ctx.translate(ax, ay); ctx.rotate(Math.atan2(by - ay, bx - ax)); const q = 17 * dpr, k = Math.sin(G.time * 8) * 3 * dpr; ctx.beginPath(); ctx.moveTo(q * 1.3 + k, 0); ctx.lineTo(-q * 0.7 + k, q); ctx.lineTo(-q * 0.2 + k, 0); ctx.lineTo(-q * 0.7 + k, -q); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore(); }
  }
  for (const n of nums) { const t = 1 - n.life / n.max, [x, y] = proj(n.x, n.y + t * 0.9, n.z), k = t < 0.15 ? 0.6 + t * 4 : 1.2 - Math.min(0.2, (t - 0.15) * 2); ctx.globalAlpha = Math.min(1, n.life / n.max * 3); ctx.font = `${n.size * dpr * k}px "Dela Gothic One","BIZ UDPGothic",sans-serif`; ctx.lineWidth = 6 * dpr; ctx.strokeStyle = '#2b2440'; ctx.strokeText(n.text, x, y); ctx.fillStyle = n.color; ctx.fillText(n.text, x, y); }
  ctx.globalAlpha = 1;
}
