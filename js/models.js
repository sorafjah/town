// ローポリの部品を1つにまとめて、色つきのキャラを作る
import * as T from 'three';
const K_ = new T.Color(), M = new T.Matrix4(), E = new T.Euler(), Q = new T.Quaternion();
const box = (x = 1, y = 1, z = 1) => new T.BoxGeometry(x, y, z);
const ball = (r = 1, w = 14, h = 10) => new T.SphereGeometry(r, w, h);
const cone = (r, h, n = 8) => new T.ConeGeometry(r, h, n);
const cyl = (a, b, h, n = 8) => new T.CylinderGeometry(a, b, h, n);
const rock = (r, d = 0) => new T.DodecahedronGeometry(r, d);
export function merge(parts) {
  const pos = [], nor = [], col = [];
  for (const [g, color, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]] of parts) {
    const n = g.index ? g.toNonIndexed() : g.clone();
    n.applyMatrix4(M.compose(new T.Vector3(...p), Q.setFromEuler(E.set(...r)), new T.Vector3(...s)));
    pos.push(...n.attributes.position.array); nor.push(...n.attributes.normal.array);
    K_.set(color); for (let i = 0; i < n.attributes.position.count; i++) col.push(K_.r, K_.g, K_.b);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  // ふちどり用：同じ位置の面の向きを平均する
  const m = new Map(), key = i => `${pos[i].toFixed(3)},${pos[i + 1].toFixed(3)},${pos[i + 2].toFixed(3)}`;
  for (let i = 0; i < pos.length; i += 3) { const k = key(i), v = m.get(k) || [0, 0, 0]; v[0] += nor[i]; v[1] += nor[i + 1]; v[2] += nor[i + 2]; m.set(k, v); }
  const sm = []; for (let i = 0; i < pos.length; i += 3) { const v = m.get(key(i)), l = Math.hypot(...v) || 1; sm.push(v[0] / l, v[1] / l, v[2] / l); }
  g.setAttribute('sm', new T.Float32BufferAttribute(sm, 3));
  return g;
}
const ramp = new T.DataTexture(new Uint8Array([120, 120, 120, 255, 190, 190, 190, 255, 255, 255, 255, 255]), 3, 1);
ramp.minFilter = ramp.magFilter = T.NearestFilter; ramp.needsUpdate = true;
export const toon = () => new T.MeshToonMaterial({ vertexColors: true, gradientMap: ramp });
export const outline = new T.ShaderMaterial({
  side: T.BackSide, uniforms: { w: { value: 0.045 } },
  vertexShader: 'attribute vec3 sm;uniform float w;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position+sm*w,1.);}',
  fragmentShader: 'void main(){gl_FragColor=vec4(.055,.04,.09,1.);}',
});
export const lines = new Set();
function mesh(geo, mat, edge = true) {
  const m = new T.Mesh(geo, mat); m.castShadow = true;
  if (edge) { const o = new T.Mesh(geo, outline); m.add(o); lines.add(o); }
  return m;
}
export const eyes = (x, y, z, r, c = '#2b2440') => [[ball(r, 8, 6), c, [-x, y, z], [0, 0, 0], [1, 1.35, 0.6]], [ball(r, 8, 6), c, [x, y, z], [0, 0, 0], [1, 1.35, 0.6]]];
export { mesh };
// 色の広がり：C に入れた円の中だけ色がつき、外は石こうのように白い
export const C = Array.from({ length: 17 }, () => new T.Vector3(0, 0, -5));
export const glowRim = { value: 1 };
export function painted(m, force = { value: 0 }) {
  m.onBeforeCompile = s => {
    s.uniforms.C = { value: C }; s.uniforms.rim = glowRim; s.uniforms.force = force;
    s.vertexShader = 'varying vec3 vWP;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 wq = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
      wq = instanceMatrix * wq;
      #endif
      vWP = (modelMatrix * wq).xyz;`);
    s.fragmentShader = 'varying vec3 vWP;uniform vec3 C[17];uniform float rim,force;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `#include <opaque_fragment>
      float k = 0., e = 0., wob = sin(vWP.x * 2.3 + vWP.y * 1.7) * .35 + sin(vWP.z * 2.9 - vWP.y * 2.1) * .3 + sin((vWP.x + vWP.z) * 5.1) * .12;
      for (int i = 0; i < 17; i++) { float d = distance(vWP.xz, C[i].xy) + wob - C[i].z; k = max(k, 1. - smoothstep(-.12, .12, d)); e = max(e, smoothstep(-1.1, -.1, d) * (1. - smoothstep(-.1, .1, d))); }
      float all_ = 0.; for (int i = 0; i < 17; i++) all_ = max(all_, 1. - smoothstep(-1.3, -.9, distance(vWP.xz, C[i].xy) + wob - C[i].z));
      float l = dot(gl_FragColor.rgb, vec3(.3, .59, .11)); vec3 g = mix(vec3(.36, .37, .47), vec3(.93, .925, .91), pow(clamp(l, 0., 1.), .42));
      k = max(k, force); gl_FragColor.rgb = mix(g, gl_FragColor.rgb, k) + vec3(1., .85, .45) * e * (1. - all_) * .55 * rim;`);
  };
  m.customProgramCacheKey = () => 'painted'; return m;
}
export const paint = painted(toon());
export { box, ball, cone, cyl, rock };
