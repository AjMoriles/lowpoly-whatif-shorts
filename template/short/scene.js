// "What if a volcano erupted in the middle of town?" — 39 s vertical short (1080x1920), deterministic: window.render(t).
// Low-poly rules: flat shading, palette colours, key + fill + rim light, fog.
// Detail level: finer faceted terrain with per-face colour, rougher volcano,
// two house types with chimneys/trim, pines + oaks, bushes, street lamps, sidewalks, road dashes, cars, clouds, falling ash.
// Beat times come from the narration (build/voice.wav, lines.json): narrate first, then set T/KEYS/SHOTS.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const W = 1080, H = 1920;
const T = { SHAKE: 5.8, CRACK: 8.4, RISE0: 9.8, RISE1: 18.3, BOOM: 18.55, LAVA: 24.4, LAVA_END: 31.5, ASH: 30.4, END: 39 };
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H); renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(52, W / H, 0.5, 500);

let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const ease = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const lin = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
const mix = (a, b, k) => a + (b - a) * k;
const hash3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };

const PAL = {
  skyDay: new THREE.Color('#9fd3ea'), skyFire: new THREE.Color('#e3714a'), skyAsh: new THREE.Color('#3b2f33'),
  grass: ['#8cc265', '#84bb5e', '#93c96b', '#7fb35a'], road: '#a9a49a', walk: '#d8d3c6', plaza: '#e8dfcc',
  walls: ['#f4e3c4', '#f2d0b8', '#dfe8d0', '#f0e6d8', '#e6d4ea', '#d9e6f0'], roofs: ['#d2564a', '#e08a3c', '#4f7fb0', '#8a5a9a', '#3f8a6a', '#c9a23a'],
  cars: ['#e0483e', '#3f7fd0', '#f2c230', '#f4f4f0', '#47a86b', '#ef7f2f'], smoke: '#6e6a70',
};
const flat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: .9, metalness: 0, ...extra });

// lights
const hemi = new THREE.HemisphereLight('#dff1ff', '#6c8a4a', 1.1); scene.add(hemi);
const key = new THREE.DirectionalLight('#fff1d6', 2.4); key.position.set(18, 28, 14); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 90 }); scene.add(key);
const rim = new THREE.DirectionalLight('#b8d4ff', .9); rim.position.set(-20, 12, -18); scene.add(rim);
const lavaLight = new THREE.PointLight('#ff7a2a', 0, 70, 1.6); scene.add(lavaLight);
scene.fog = new THREE.Fog(PAL.skyDay.clone(), 55, 150);

// terrain: finer facets, each triangle gets its own grass shade
{
  let g = new THREE.PlaneGeometry(170, 170, 96, 96); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z); p.setY(i, d > 22 ? (hash3(x, 0, z) * 1.0 + Math.max(0, d - 30) * .16) : hash3(x, 1, z) * .1 - .3); }
  g = g.toNonIndexed(); g.computeVertexNormals();
  const cols = new Float32Array(g.attributes.position.count * 3), c = new THREE.Color();
  for (let f = 0; f < cols.length / 9; f++) { c.set(PAL.grass[Math.floor(hash3(f, 2, 3) * 4)]); for (let v = 0; v < 3; v++) c.toArray(cols, f * 9 + v * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const ground = new THREE.Mesh(g, flat('#ffffff', { vertexColors: true })); ground.receiveShadow = true; scene.add(ground);
}
const DIRS = [0, 1, 2, 3].map(i => new THREE.Vector3(Math.sin(i * Math.PI / 2), 0, Math.cos(i * Math.PI / 2)));
const roadMat = flat(PAL.road), walkMat = flat(PAL.walk), dashMat = flat('#f6f3ea');
for (const r of [0, Math.PI / 2]) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(3, .16, 64), roadMat); m.rotation.y = r; m.position.y = -.2; m.receiveShadow = true; scene.add(m);
  for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(.9, .2, 64), walkMat); w.rotation.y = r; w.position.set(r ? 0 : s * 1.95, -.18, r ? s * 1.95 : 0); w.receiveShadow = true; scene.add(w); }
}
for (const d of DIRS) for (let k = 6; k < 31; k += 2.2) { const m = new THREE.Mesh(new THREE.BoxGeometry(.12, .02, .9), dashMat); m.position.set(d.x * k, -.11, d.z * k); m.rotation.y = Math.atan2(d.x, d.z); scene.add(m); }
const plaza = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.4, .18, 16), flat(PAL.plaza)); plaza.position.y = -.15; plaza.receiveShadow = true; scene.add(plaza);
const fountain = new THREE.Group();
fountain.add(new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.25, .5, 10), flat('#cfc6b4')));
const pool = new THREE.Mesh(new THREE.CylinderGeometry(.92, .92, .1, 10), flat('#6fb3d6')); pool.position.y = .25; fountain.add(pool);
const spout = new THREE.Mesh(new THREE.CylinderGeometry(.15, .22, .8, 6), flat('#cfc6b4')); spout.position.y = .5; fountain.add(spout);
scene.add(fountain);
// glowing cracks across the plaza (grow at T.CRACK)
const cracks = [];
for (let i = 0; i < 9; i++) {
  const g = new THREE.BoxGeometry(.12, .05, 1); g.translate(0, 0, .5);
  const m = new THREE.Mesh(g, flat('#2a1a14', { emissive: new THREE.Color('#ff5a10'), emissiveIntensity: 0 }));
  m.rotation.y = i * 0.7 + hash3(i, 4, 4); m.position.y = -.04; m.userData.len = 2.5 + hash3(i, 5, 5) * 2.5; m.visible = false; scene.add(m); cracks.push(m);
}
// lava rivers down each road
const flows = [];
for (let i = 0; i < 4; i++) {
  const g = new THREE.BoxGeometry(2.4, .28, 1, 3, 1, 12); g.translate(0, 0, .5);
  const m = new THREE.Mesh(g, flat('#e8460c', { emissive: new THREE.Color('#ff3a00'), emissiveIntensity: .9, roughness: .5 }));
  m.rotation.y = i * Math.PI / 2; m.position.y = -.02; m.visible = false; scene.add(m); flows.push(m);
}
const flowLen = (t, i) => 5 + ease(lin(t, T.LAVA + i * .3, T.LAVA_END)) * 27;

const loader = new GLTFLoader();
const load = n => new Promise((res, rej) => loader.load(`models/${n}.glb`, g => res(g.scene), undefined, rej));
const fixModel = root => { root.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.flatShading = true; o.material.needsUpdate = true; o.castShadow = o.receiveShadow = true; } }); return root; };
const placed = (src, s) => { const m = fixModel(src.clone(true)), g = new THREE.Group(); g.add(m); m.scale.setScalar(s); return g; };
const houses = [], trees = [], rocks = [], smoke = [], cars = [], clouds = [], glass = [], bulbs = [];
let volcano = null, ash = null;

window.ready = (async () => {
  const names = ['house_a', 'house_b', 'pine', 'oak', 'volcano', 'rock', 'lamp', 'car', 'bush', 'cloud'];
  const M = Object.fromEntries(await Promise.all(names.map(async n => [n, await load(n)])));
  const s = new THREE.Box3().setFromObject(M.pine).getSize(new THREE.Vector3());
  if (s.z > s.y) for (const n of names) M[n].rotation.x = -Math.PI / 2;  // Sculta is Z-up
  let k = 0;
  for (const side of [-1, 1]) for (let axis = 0; axis < 2; axis++) for (let i = 0; i < 7; i++) {
    const d = 6 + i * 3.6, b = (k + i) % 3 === 1, wrap = placed(b ? M.house_b : M.house_a, b ? 1.9 : 2.1);
    const along = d * (i % 2 ? 1 : -1), off = side * 3.6;
    if (axis === 0) { wrap.position.set(off, 0, along); wrap.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2; }
    else { wrap.position.set(along, 0, off); wrap.rotation.y = side > 0 ? Math.PI : 0; }
    wrap.traverse(o => { if (!o.isMesh) return; const n = o.material.name;
      if (n === 'wall') o.material.color.set(PAL.walls[k % 6]); if (n === 'roof') o.material.color.set(PAL.roofs[(k * 5) % 6]);
      if (n === 'glass') { o.material.emissive = new THREE.Color('#ffc46a'); o.material.emissiveIntensity = 0; glass.push(o.material); } });
    wrap.userData = { base: wrap.position.clone(), r: Math.hypot(wrap.position.x, wrap.position.z), ry: wrap.rotation.y }; k++;
    scene.add(wrap); houses.push(wrap);
    if (hash3(k, 7, 7) > .35) { const bu = placed(M.bush, 1.4 + hash3(k, 8, 8)); const back = new THREE.Vector3(1.3, 0, 1.4).applyAxisAngle(new THREE.Vector3(0, 1, 0), wrap.rotation.y);
      bu.position.copy(wrap.position).add(back); bu.userData = { r: wrap.userData.r }; scene.add(bu); trees.push(bu); }
  }
  for (const d of DIRS) for (let j = 0; j < 5; j++) {
    const along = 8 + j * 5, side = j % 2 ? 1 : -1, perp = new THREE.Vector3(d.z, 0, -d.x);
    const l = placed(M.lamp, 2.0); l.position.copy(d).multiplyScalar(along).addScaledVector(perp, side * 2.25);
    l.traverse(o => { if (o.isMesh && o.material.name === 'bulb') bulbs.push(o.material); }); scene.add(l);
  }
  for (let i = 0; i < 90; i++) {
    let x, z; do { x = (rnd() - .5) * 84; z = (rnd() - .5) * 84; } while (Math.abs(x) < 7.5 || Math.abs(z) < 7.5 || Math.hypot(x, z) < 10);
    const pine = rnd() < .55, t = placed(pine ? M.pine : M.oak, (pine ? 1.8 : 1.6) + rnd() * 1.6);
    t.position.set(x, 0, z); t.rotation.y = rnd() * 6; t.userData = { r: Math.hypot(x, z) }; scene.add(t); trees.push(t);
  }
  for (let i = 0; i < 8; i++) {
    const c = placed(M.car, 1.6), road = i % 4, lane = (i < 4 ? 1 : -1) * .75;
    c.traverse(o => { if (o.isMesh && o.material.name.startsWith('paint')) o.material.color.set(PAL.cars[i % 6]); });
    c.userData = { road, lane, d0: 9 + rnd() * 14, v0: (rnd() < .5 ? 1 : -1) * (.8 + rnd() * .8), vFlee: 2.2 + rnd() * 4.5 };
    scene.add(c); cars.push(c);
  }
  for (let i = 0; i < 7; i++) { const c = placed(M.cloud, 3 + rnd() * 2.5); c.position.set((rnd() - .5) * 80, 20 + rnd() * 8, (rnd() - .5) * 80); c.userData.x0 = c.position.x;
    c.traverse(o => { if (o.isMesh) { o.castShadow = false; o.material.emissive = new THREE.Color('#ffffff'); o.material.emissiveIntensity = .15; } }); scene.add(c); clouds.push(c); }
  // volcano: roughen the surface for more facets (displacement keyed on position so shared vertices stay together)
  volcano = fixModel(M.volcano);
  volcano.traverse(o => { if (!o.isMesh) return;
    if (o.material.name === 'lava') { o.material.emissive = new THREE.Color('#ff5a10'); o.material.emissiveIntensity = 0; return; }
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), up = Math.max(Math.abs(y), Math.abs(z)), rr = Math.hypot(x, Math.abs(z) > Math.abs(y) ? y : z);
      if (up < .05 || rr < 1.2) continue; const n = (hash3(Math.round(x * 50), Math.round(y * 50), Math.round(z * 50)) - .5) * .5, f = 1 + n / Math.max(rr, 1) * 1.6;
      p.setX(i, x * f); if (Math.abs(z) > Math.abs(y)) p.setY(i, y * f); else p.setZ(i, z * f); }
    o.geometry.computeVertexNormals(); });
  const vg = new THREE.Group(); vg.add(volcano); vg.scale.set(1.25, .001, 1.25); scene.add(vg); volcano = vg;
  for (let i = 0; i < 64; i++) {
    const r = M.rock.clone(true); r.traverse(o => { if (o.isMesh) o.material = flat('#3a2a26', { emissive: new THREE.Color('#ff5a10'), emissiveIntensity: 1.2 }); });
    const g = new THREE.Group(); g.add(r); g.scale.setScalar(.35 + rnd() * .55);
    g.userData = { t0: T.BOOM + rnd() * 9, vy: 13 + rnd() * 10, vr: 4 + rnd() * 10, a: rnd() * Math.PI * 2, spin: rnd() * 6 };
    g.visible = false; scene.add(g); rocks.push(g);
  }
  const puffGeo = new THREE.IcosahedronGeometry(1, 0);
  for (let i = 0; i < 90; i++) {
    const m = new THREE.Mesh(puffGeo, flat(PAL.smoke, { transparent: true, opacity: .85 }));
    m.userData = { t0: T.BOOM - .1 + (i / 90) * (T.END - T.BOOM), dx: (rnd() - .5) * 2, dz: (rnd() - .5) * 2, sp: 3 + rnd() * 2.5, sz: .58 + rnd() * .6, rot: rnd() * 6 };
    m.visible = false; m.castShadow = true; scene.add(m); smoke.push(m);
  }
  ash = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(.09, 0), flat('#4a4448'), 500); ash.userData.p = [];
  for (let i = 0; i < 500; i++) ash.userData.p.push([(rnd() - .5) * 60, rnd() * 30, (rnd() - .5) * 60, rnd() * 6]);
  ash.visible = false; scene.add(ash);
})();

// camera keyframes [t, orbit angle, radius, height, lookY]; Catmull-Rom between them
// angles near pi/2 keep the low shots over the road (z axis) instead of flying through houses
const KEYS = [[0, .55, 38, 30, 0], [3.6, 1.15, 30, 19, .5], [7.8, 1.52, 22, 6.5, 1], [12, 1.57, 25, 8, 3], [18.3, 1.6, 26, 10, 5],
  [22, 1.66, 32, 10, 11], [24.6, 1.78, 31, 19, 4], [30.2, 2.3, 33, 25, 1], [34.2, 2.75, 27, 13, 4], [39, 3.1, 50, 38, 3]];
const camAt = t => {
  let j = 0; while (j < KEYS.length - 2 && t > KEYS[j + 1][0]) j++;
  const k0 = KEYS[Math.max(0, j - 1)], k1 = KEYS[j], k2 = KEYS[j + 1], k3 = KEYS[Math.min(KEYS.length - 1, j + 2)];
  const u = Math.min(1, Math.max(0, (t - k1[0]) / (k2[0] - k1[0]))), u2 = u * u, u3 = u2 * u;
  return [1, 2, 3, 4].map(c => .5 * (2 * k1[c] + (-k0[c] + k2[c]) * u + (2 * k0[c] - 5 * k1[c] + 4 * k2[c] - k3[c]) * u2 + (-k0[c] + 3 * k1[c] - 3 * k2[c] + k3[c]) * u3));
};

// distance of a car from the centre along its road: cruises between 8 and 27 before the boom, then flees outward
const carDist = (u, t) => {
  const raw = u.d0 + u.v0 * Math.min(t, T.BOOM), ph = ((raw - 8) % 38 + 38) % 38;
  const d = 8 + (ph < 19 ? ph : 38 - ph), back = (ph < 19) !== (u.v0 > 0);
  return t >= T.BOOM ? { d: d + u.vFlee * (t - T.BOOM), back: false } : { d, back };
};
// Cutaways (picture changes every 2-4 s): [from, to, camera start, camera end, look at, scene-time map?]
// Outside these windows the orbiting keyframe camera runs. The first shot is a 0.6 s flash-forward to the eruption.
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const SHOTS = [
  [0, .6, v3(0, 2.5, 21), v3(0, 2.8, 17.5), v3(0, 9, 0), t => 22 + t * .8],       // flash-forward: eruption
  [4.6, 6.3, v3(1.3, 1.3, 17), v3(1.1, 1.2, 14.5), v3(-.4, 1, 3)],                // street level, cars on Main Street
  [8.7, 10.3, v3(3.2, 4.2, 5.2), v3(2.6, 3.4, 4.2), v3(0, 0, 0)],                 // the plaza cracks
  [13.2, 15.2, v3(1.0, .7, 17), v3(1.0, .9, 15), v3(0, 4.5, 0)],                    // worm's-eye: volcano rising behind houses
  [18.5, 19.7, v3(0, 3, 18), v3(0, 3.4, 16), v3(0, 7.5, 0)],                      // the boom
  [20.6, 22.4, v3(-15, 6, 11), v3(-13.5, 6.5, 9.5), v3(0, 9, 0)],                 // lava bombs
  [25.6, 27.4, v3(17.5, 3.2, 0), v3(16, 3.0, 0), v3(6, .3, 0)],                     // lava front rolling toward the camera down a side street (road centre, clear of houses)
  [28.2, 29.9, v3(-1.1, 2.4, -19), v3(-1.0, 2.2, -17), v3(0, .4, -9)],            // a car caught in the lava
  [31.0, 32.9, v3(-.6, 2.1, -9.6), v3(-.2, 2.2, -10.4), v3(3.6, 1.4, -13.2)],     // glowing windows, falling ash
];
const shotAt = t => SHOTS.find(s => t >= s[0] && t < s[1]);
const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpS = new THREE.Vector3();
window.render = (tv) => {
  const shot = shotAt(tv), t = shot && shot[5] ? shot[5](tv) : tv;   // tv = video time, t = scene time
  const rise = ease(lin(t, T.RISE0, T.RISE1)), boom = t >= T.BOOM, fire = ease(lin(t, T.BOOM, T.BOOM + 2.5)), dark = ease(lin(t, T.ASH, T.ASH + 3));
  const vh = 4.4 * 1.25 * rise;
  if (volcano) { volcano.scale.y = Math.max(.001, 1.25 * rise); volcano.visible = rise > .002; }
  fountain.position.y = rise * 6; fountain.visible = rise < .6; fountain.rotation.z = rise * 1.2;
  plaza.visible = rise < .95;
  const ck = ease(lin(t, T.CRACK, T.CRACK + 1.4));
  for (const c of cracks) { c.visible = ck > 0 && rise < .9; c.scale.set(1 + ck, 1, Math.max(.01, c.userData.len * ck)); c.material.emissiveIntensity = ck * (1.5 + .6 * Math.sin(t * 9 + c.rotation.y)); }
  for (const h of houses) {
    const { base, r, ry } = h.userData, push = Math.max(0, 1 - (r - 5) / 9) * rise;
    h.position.set(base.x * (1 + .12 * push), push * 1.8 * Math.max(0, 1 - (r - 6) / 6), base.z * (1 + .12 * push));
    h.rotation.set(0, ry, 0); h.rotateOnWorldAxis(new THREE.Vector3(base.z, 0, -base.x).normalize(), push * .35);
  }
  const quake = lin(t, T.SHAKE, T.SHAKE + .8) * (1 - lin(t, 34, 39)) * (boom ? 1.6 : .7);
  for (const tr of trees) tr.rotation.z = Math.sin(t * 31 + tr.userData.r) * .03 * quake;
  if (volcano) volcano.traverse(o => { if (o.isMesh && o.material.name === 'lava') o.material.emissiveIntensity = boom ? 3 + Math.sin(t * 20) : rise * .6; });
  lavaLight.position.set(0, vh + 1, 0); lavaLight.intensity = boom ? (160 + 40 * Math.sin(t * 17)) * fire * (1 + dark * .6) : 60 * rise;
  const sky = PAL.skyDay.clone().lerp(PAL.skyFire, fire * .85).lerp(PAL.skyAsh, dark * .9); scene.background = sky; scene.fog.color.copy(sky);
  scene.fog.near = mix(55, 30, dark); scene.fog.far = mix(150, 95, dark);
  key.color.set('#fff1d6').lerp(new THREE.Color('#ffb38a'), fire); key.intensity = (2.4 - fire * .9) * (1 - dark * .75);
  hemi.color.set('#dff1ff').lerp(new THREE.Color('#ffcfb0'), fire); hemi.intensity = 1.1 * (1 - dark * .55); rim.intensity = .9 * (1 - dark * .6);
  for (const g of glass) g.emissiveIntensity = dark * 1.4;
  for (const b of bulbs) b.emissiveIntensity = .4 + dark * 2.2;
  for (const c of clouds) { c.position.x = c.userData.x0 + t * .4; c.traverse(o => { if (o.isMesh) { o.material.color.set('#ffffff').lerp(new THREE.Color('#9a8a8c'), fire * .5 + dark * .4); o.material.emissiveIntensity = .15 * (1 - dark); } }); }
  for (const c of cars) {
    const u = c.userData, dir = DIRS[u.road], perp = new THREE.Vector3(dir.z, 0, -dir.x);
    const { d, back } = carDist(u, t);
    // caught = first time the lava front passed the car (searched in 0.1 s steps so any frame order gives the same answer)
    if (u.tc === undefined) { u.tc = null; for (let s = T.LAVA; s <= T.END; s += .1) if (flowLen(s, u.road) >= carDist(u, s).d + .5) { u.tc = s; break; } }
    const caught = u.tc !== null && t >= u.tc, sink = caught ? Math.min(1, (t - u.tc) / 2.5) : 0;
    const dd = caught ? carDist(u, u.tc).d : d;                       // a caught car stops where the lava reached it
    c.position.copy(dir).multiplyScalar(dd).addScaledVector(perp, u.lane); c.position.y = -sink * .45;
    c.rotation.set(0, Math.atan2(dir.x, dir.z) - Math.PI / 2 + (back ? Math.PI : 0), Math.sin(t * 40 + u.d0) * .02 * quake + sink * .15);
    c.traverse(o => { if (o.isMesh && o.material.name.startsWith('paint')) { o.material.emissive = new THREE.Color('#ff4a10'); o.material.emissiveIntensity = sink * .6; } });
  }
  for (const r of rocks) {
    const u = r.userData, tt = t - u.t0;
    if (tt < 0 || tt > 3.2) { r.visible = false; continue; }
    r.visible = true; const y = vh + u.vy * tt - 8 * tt * tt;
    r.position.set(Math.cos(u.a) * u.vr * tt, Math.max(.3, y), Math.sin(u.a) * u.vr * tt); r.rotation.set(u.spin * tt, u.spin * tt * .7, 0);
  }
  for (const m of smoke) {
    const u = m.userData, tt = t - u.t0;
    if (tt < 0) { m.visible = false; continue; }
    m.visible = true; m.position.set(u.dx * (1 + tt) + tt * tt * .35, vh + 1 + tt * u.sp, u.dz * (1 + tt) - tt * tt * .25);
    m.scale.setScalar(u.sz * (1 + tt * .5 + dark * .3)); m.rotation.set(u.rot + tt * .3, u.rot, 0);
    m.material.opacity = Math.max(0, .78 - tt * .06); m.material.color.set('#ff8a40').lerp(new THREE.Color(PAL.smoke), Math.min(1, tt * 1.5)).lerp(new THREE.Color('#8a8086'), Math.min(1, tt * .12));
  }
  if (ash) { ash.visible = dark > 0; ash.userData.p.forEach(([x, y, z, ph], i) => {
    const yy = ((y - t * 1.6) % 30 + 30) % 30; tmpQ.setFromEuler(new THREE.Euler(t + ph, t * .7 + ph, 0)); tmpS.setScalar(1);
    tmpM.compose(new THREE.Vector3(x + Math.sin(t * .8 + ph) * .6, yy, z), tmpQ, tmpS); ash.setMatrixAt(i, tmpM); }); ash.instanceMatrix.needsUpdate = true; }
  flows.forEach((f, i) => { f.visible = t > T.LAVA + i * .3; f.scale.set(1, 1, flowLen(t, i)); });
  const sh = quake * (boom ? Math.exp(-(t - T.BOOM) * 1.2) + .08 : .12);
  if (shot) {                                                       // cutaway: slow push from start to end position
    const k = ease((tv - shot[0]) / (shot[1] - shot[0]));
    camera.position.lerpVectors(shot[2], shot[3], k);
    camera.position.x += Math.sin(t * 53) * sh * .6; camera.position.y += Math.cos(t * 47) * sh * .6;
    camera.lookAt(shot[4]);
  } else {
    const [ang, rad, hgt, ly] = camAt(t);
    camera.position.set(Math.cos(ang) * rad, hgt, Math.sin(ang) * rad);
    camera.position.x += Math.sin(t * 53) * sh; camera.position.y += Math.cos(t * 47) * sh;
    camera.lookAt(0, ly, 0);
  }
  renderer.render(scene, camera);
  return true;
};
