// "Explosive Explanations" channel art: low-poly erupting volcano at dusk. ?mode=banner (2560x1440) | pfp (800x800).
// Uses the same Sculta models as the short template (models/).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const MODE = new URLSearchParams(location.search).get('mode') || 'banner';
const [W, H] = MODE === 'pfp' ? [800, 800] : [2560, 1440];
document.body.classList.add(MODE);
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H); renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(MODE === 'pfp' ? 40 : 34, W / H, 0.5, 900);

let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const hash3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
const flat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: .9, metalness: 0, ...extra });
const glow = (color, k = 2) => flat('#2a1208', { emissive: new THREE.Color(color), emissiveIntensity: k });

// dusk sky gradient
{
  const c = document.createElement('canvas'); c.width = 4; c.height = 512; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, '#120a2e'); gr.addColorStop(.42, '#3d1d5c'); gr.addColorStop(.7, '#a33a5a'); gr.addColorStop(.86, '#f07a3c'); gr.addColorStop(1, '#ffc066');
  g.fillStyle = gr; g.fillRect(0, 0, 4, 512);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; scene.background = tex;
}
scene.fog = new THREE.Fog('#7a3050', 70, 220);

scene.add(new THREE.HemisphereLight('#8a7ad0', '#3a2a30', 1.0));
const key = new THREE.DirectionalLight('#ffb27a', 2.2); key.position.set(-30, 18, 20); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 160 }); scene.add(key);
const rim = new THREE.DirectionalLight('#7aa0ff', .8); rim.position.set(25, 15, -30); scene.add(rim);
const lavaLight = new THREE.PointLight('#ff6a1a', 900, 120, 1.5); scene.add(lavaLight);

// faceted hills, per-face colour
{
  let g = new THREE.PlaneGeometry(320, 320, 110, 110); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z);
    p.setY(i, hash3(x, 0, z) * 1.2 + Math.max(0, d - 40) * .12 + Math.sin(x * .07) * Math.cos(z * .05) * 2); }
  g = g.toNonIndexed(); g.computeVertexNormals();
  const pal = ['#4f8a4a', '#5a9650', '#467d44', '#63a055', '#3f7340'];
  const cols = new Float32Array(g.attributes.position.count * 3), c = new THREE.Color();
  for (let f = 0; f < cols.length / 9; f++) { c.set(pal[Math.floor(hash3(f, 2, 3) * pal.length)]); for (let v = 0; v < 3; v++) c.toArray(cols, f * 9 + v * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const m = new THREE.Mesh(g, flat('#ffffff', { vertexColors: true })); m.receiveShadow = true; scene.add(m);
}
// far purple mountain ring
for (let i = 0; i < 26; i++) {
  const a = i / 26 * Math.PI * 2 + rnd() * .1, r = 150 + rnd() * 30, h = 25 + rnd() * 35;
  const m = new THREE.Mesh(new THREE.ConeGeometry(18 + rnd() * 16, h, 5 + Math.floor(rnd() * 3), 2), flat(['#4a2d5e', '#5a3468', '#3d2652'][i % 3]));
  m.position.set(Math.cos(a) * r, h / 2 - 2, Math.sin(a) * r); m.rotation.y = rnd() * 3; scene.add(m);
}
// stars
{
  const g = new THREE.OctahedronGeometry(.5, 0), mat = new THREE.MeshBasicMaterial({ color: '#fff3d0', fog: false });
  const inst = new THREE.InstancedMesh(g, mat, 160), o = new THREE.Object3D();
  for (let i = 0; i < 160; i++) { const a = rnd() * Math.PI * 2, el = .35 + rnd() * 1.0;
    o.position.set(Math.cos(a) * Math.cos(el) * 400, Math.sin(el) * 400, Math.sin(a) * Math.cos(el) * 400); o.scale.setScalar(.5 + rnd() * 1.4); o.rotation.set(rnd(), rnd(), rnd()); o.updateMatrix(); inst.setMatrixAt(i, o.matrix); }
  scene.add(inst);
}

const loader = new GLTFLoader();
const load = n => new Promise((res, rej) => loader.load(`models/${n}.glb`, g => res(g.scene), undefined, rej));
const fix = root => { root.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.flatShading = true; o.material.needsUpdate = true; o.castShadow = o.receiveShadow = true; } }); return root; };
const placed = (src, s) => { const m = fix(src.clone(true)), g = new THREE.Group(); g.add(m); m.scale.setScalar(s); return g; };

// volcano scale and crater height (model: radius 6, height 4.4, crater at y≈4.1)
const VS = 3.2, CRATER = new THREE.Vector3(0, 4.15 * VS, 0);

function plume() {
  const geo = new THREE.IcosahedronGeometry(1, 0), dark = new THREE.Color('#3a3036'), mid = new THREE.Color('#6e5a5e'), hot = new THREE.Color('#ff7a30');
  for (let i = 0; i < 240; i++) {
    const u = rnd(), h = u * 44, spread = 1.2 + u * 6 + (u > .78 ? (u - .78) * 34 : 0);  // column, then mushroom cap
    const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()) * spread;
    const m = new THREE.Mesh(geo, flat(dark.clone().lerp(mid, rnd() * .6).lerp(hot, Math.max(0, .3 - u) * 2.4),
      { emissive: hot.clone(), emissiveIntensity: Math.max(0, .22 - u) * 4 }));
    m.position.set(CRATER.x + Math.cos(a) * rr + u * u * 9, CRATER.y + 1 + h, CRATER.z + Math.sin(a) * rr);
    m.scale.setScalar(1.1 + u * 3.2 + rnd() * 1.6); m.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6); scene.add(m);
  }
}
function bombs(M) {
  for (let i = 0; i < 34; i++) {
    const a = rnd() * Math.PI * 2, vr = 6 + rnd() * 14, vy = 16 + rnd() * 14, t = .5 + rnd() * 1.6, gr = 9.8;
    const pos = tt => new THREE.Vector3(Math.cos(a) * vr * tt, vy * tt - .5 * gr * tt * tt, Math.sin(a) * vr * tt).add(CRATER);
    const r = M.rock.clone(true); r.traverse(o => { if (o.isMesh) o.material = glow('#ff5a10', 1.6); });
    const g = new THREE.Group(); g.add(r); g.scale.setScalar(.6 + rnd() * .9); g.position.copy(pos(t)); g.rotation.set(rnd() * 6, rnd() * 6, 0); scene.add(g);
    for (let k = 1; k <= 5; k++) { const s = new THREE.Mesh(new THREE.OctahedronGeometry(.35 * (1 - k / 7), 0), glow('#ffb040', 2.5 - k * .3));
      s.position.copy(pos(Math.max(0, t - k * .07))); scene.add(s); }
  }
}
function lavaRivers() {
  const mat = glow('#ff4a08', 2.2);
  for (let i = 0; i < 5; i++) {
    const a0 = -1.1 + i * .55 + rnd() * .2, pts = [];
    for (let k = 0; k <= 10; k++) { const f = k / 10, r = 3.2 + f * 18, a = a0 + Math.sin(f * 4 + i) * .12;
      pts.push(new THREE.Vector3(Math.cos(a) * r, Math.max(.3, (1 - f) * 4.15 * VS * .93 - f * .3), Math.sin(a) * r)); }
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, .9 - i * .06, 4), mat));
  }
}

window.ready = (async () => {
  const names = ['volcano', 'pine', 'oak', 'rock', 'house_a', 'house_b', 'cloud', 'bush'];
  const M = Object.fromEntries(await Promise.all(names.map(async n => [n, await load(n)])));
  const s = new THREE.Box3().setFromObject(M.pine).getSize(new THREE.Vector3());
  if (s.z > s.y) for (const n of names) M[n].rotation.x = -Math.PI / 2;
  const v = fix(M.volcano);
  v.traverse(o => { if (!o.isMesh) return;
    if (o.material.name === 'lava') { o.material.emissive = new THREE.Color('#ff6a10'); o.material.emissiveIntensity = 3.5; return; }
    o.material.color.set('#5a4440');
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), rr = Math.hypot(x, z);
      if (y < .05 || rr < 1.2) continue; const f = 1 + (hash3(Math.round(x * 50), Math.round(y * 50), Math.round(z * 50)) - .5) * .5 / Math.max(rr, 1) * 1.6;
      p.setX(i, x * f); p.setZ(i, z * f); }
    o.geometry.computeVertexNormals(); });
  v.scale.setScalar(VS); scene.add(v);
  lavaLight.position.copy(CRATER).add(new THREE.Vector3(0, 4, 8));
  const craterGlow = new THREE.Mesh(new THREE.IcosahedronGeometry(3.2, 0), glow('#ffcf60', 4)); craterGlow.position.copy(CRATER).add(new THREE.Vector3(0, .6, 0)); scene.add(craterGlow);
  lavaRivers(); plume(); bombs(M);
  // forest + a little town at the foot of the volcano
  for (let i = 0; i < 260; i++) {
    const a = rnd() * Math.PI * 2, r = 22 + rnd() * 95, pine = rnd() < .6;
    const t = placed(pine ? M.pine : M.oak, (pine ? 3 : 2.6) + rnd() * 2.4); t.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); t.rotation.y = rnd() * 6;
    t.traverse(o => { if (o.isMesh) o.material.color.multiplyScalar(.85); }); scene.add(t);
  }
  const walls = ['#f4e3c4', '#f2d0b8', '#dfe8d0', '#e6d4ea'], roofs = ['#d2564a', '#e08a3c', '#4f7fb0', '#c9a23a'];
  for (let i = 0; i < 14; i++) {
    const a = .2 + (i % 7) * .17, r = 26 + Math.floor(i / 7) * 6 + rnd() * 2, hb = rnd() < .5;
    const h = placed(hb ? M.house_b : M.house_a, 3.2); h.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); h.rotation.y = -a + Math.PI / 2;
    h.traverse(o => { if (!o.isMesh) return; const n = o.material.name;
      if (n === 'wall') o.material.color.set(walls[i % 4]); if (n === 'roof') o.material.color.set(roofs[(i * 3) % 4]);
      if (n === 'glass') { o.material.emissive = new THREE.Color('#ffc46a'); o.material.emissiveIntensity = 1.6; } });
    scene.add(h);
  }
  for (let i = 0; i < 9; i++) { const c = placed(M.cloud, 6 + rnd() * 5); const a = rnd() * Math.PI * 2;
    c.position.set(Math.cos(a) * (60 + rnd() * 50), 34 + rnd() * 18, Math.sin(a) * (60 + rnd() * 50));
    c.traverse(o => { if (o.isMesh) { o.castShadow = false; o.material.color.set('#c98aa0'); o.material.emissive = new THREE.Color('#ff9a70'); o.material.emissiveIntensity = .15; } }); scene.add(c); }

  const cam = new URLSearchParams(location.search).get('cam');  // optional override "x,y,z,lx,ly,lz" for framing tweaks
  const c = cam ? cam.split(',').map(Number) : MODE === 'pfp' ? [6, 12, 72, 0, 21, 0] : [-34, 16, 108, -31, 17, 0];
  camera.position.set(c[0], c[1], c[2]); camera.lookAt(c[3], c[4], c[5]);
  renderer.render(scene, camera);
})();
