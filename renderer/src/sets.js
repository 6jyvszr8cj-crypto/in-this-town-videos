// Umgebungen. Jede Umgebung hat eine freie Spielfläche um (0,0,0) – etwa x ∈ [-10,10], z ∈ [-8,8] –
// auf der Figuren und Requisiten stehen. Die Kamera schaut grundsätzlich aus +z.
import * as THREE from 'three';
import { block, cylinder, mat, rng, textTexture } from './util.js';
import * as P from './props.js';

const STAGE_ANCHORS = {
  center: [0, 0, 0], left: [-3.1, 0, 0], right: [3.1, 0, 0],
  front: [0, 0, 3.5], front_left: [-3.2, 0, 3.5], front_right: [3.2, 0, 3.5],
  back: [0, 0, -5], back_left: [-6, 0, -5], back_right: [6, 0, -5],
  far_left: [-8, 0, 1], far_right: [8, 0, 1],
};

function tiledTexture(c1, c2, { repeat = 10, size = 256, grout = null, pattern = 'checker' } = {}) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const h = size / 2;
  g.fillStyle = c1;
  g.fillRect(0, 0, size, size);
  g.fillStyle = c2;
  if (pattern === 'checker') { g.fillRect(0, 0, h, h); g.fillRect(h, h, h, h); }
  if (pattern === 'planks') { for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? c1 : c2; g.fillRect(0, i * size / 4, size, size / 4); } }
  if (grout) {
    g.strokeStyle = grout;
    g.lineWidth = 4;
    if (pattern === 'planks') { for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(0, i * size / 4); g.lineTo(size, i * size / 4); g.stroke(); } g.beginPath(); g.moveTo(h, 0); g.lineTo(h, size / 4); g.moveTo(size / 4, size / 4); g.lineTo(size / 4, size / 2); g.stroke(); }
    else g.strokeRect(0, 0, size, size), g.strokeRect(0, 0, h, h), g.strokeRect(h, h, h, h);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function ground(w, d, color, { x = 0, z = 0, y = 0, texture = null } = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ color: texture ? '#ffffff' : color, map: texture, roughness: 0.95 }));
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, y, z);
  m.receiveShadow = true;
  return m;
}

const windowMat = (night) => (night
  ? mat('#ffd88a', { emissive: '#ffcc66', emissiveIntensity: 1.1 })
  : mat('#9fd3f5', { roughness: 0.15, metalness: 0.3 }));

/** Haus mit Stufendach, Tür und Fenstern; Vorderseite zeigt nach +z. */
export function house({ w = 10, d = 8, h = 7, color, roof, seed = 'house', night = false } = {}) {
  const r = rng(seed);
  const g = new THREE.Group();
  color = color || r.pick(['#f4d6a0', '#f2a7a7', '#a7d3f2', '#c3e6b5', '#f7f0d7', '#e8c1f0', '#ffd6a5', '#d4e09b']);
  roof = roof || r.pick(['#b23a48', '#7b3f00', '#3d405b', '#2a6f97', '#6a4c93']);
  g.add(block(w, h, d, color, { y: h / 2, r: 0.1 }));
  // Stufendach im Klötzchen-Stil
  const steps = 4;
  for (let i = 0; i < steps; i++) {
    const sw = w + 0.8 - i * (w / steps) * 0.9;
    g.add(block(sw, 0.9, d + 0.8, roof, { y: h + 0.45 + i * 0.9, r: 0.08 }));
  }
  if (r.chance(0.5)) g.add(block(1.2, 2.5, 1.2, '#8d5a3b', { x: w * 0.25, y: h + 2.6, z: -d * 0.15 }));
  // Tür
  g.add(block(1.8, 3.2, 0.3, '#6b3e26', { x: -w * 0.2, y: 1.6, z: d / 2 + 0.05 }));
  g.add(block(0.25, 0.25, 0.2, '#f5c518', { x: -w * 0.2 + 0.55, y: 1.6, z: d / 2 + 0.25 }));
  // Fenster
  const wm = windowMat(night);
  const floors = h > 8 ? 2 : 1;
  for (let f = 0; f < floors; f++) {
    for (const fx of floors === 1 ? [w * 0.22] : [-w * 0.22, w * 0.22]) {
      if (f === 0 && fx < 0) continue;
      const y = 3.2 + f * 3.8;
      g.add(block(2.2, 2.0, 0.35, '#ffffff', { x: fx, y, z: d / 2 + 0.05, r: 0.05 }));
      g.add(block(1.8, 1.6, 0.36, null, { x: fx, y, z: d / 2 + 0.08, r: 0.02, material: wm }));
    }
  }
  return g;
}

function addClouds(group, seed, count = 6) {
  const r = rng(seed);
  for (let i = 0; i < count; i++) {
    const c = P.cloud();
    c.position.set(r.range(-90, 90), r.range(32, 50), r.range(-140, -60));
    c.scale.setScalar(r.range(2, 4));
    group.add(c);
  }
}

function place(group, obj, x, y, z, rotY = 0) {
  obj.position.set(x, y, z);
  obj.rotation.y = rotY;
  group.add(obj);
  return obj;
}

// ---------------- Außen ----------------

function townSquare({ night }) {
  const g = new THREE.Group();
  g.add(ground(400, 400, '#7cc26b'));
  g.add(ground(52, 46, null, { z: -6, y: 0.02, texture: tiledTexture('#d9d2c3', '#cbc2b0', { repeat: 13, grout: '#b8ae9a' }) }));
  place(g, P.fountain(), 0, 0, -14);
  // Rathaus im Hintergrund
  const hall = new THREE.Group();
  hall.add(block(30, 12, 10, '#f1e9da', { y: 6 }));
  hall.add(block(32, 1.2, 12, '#c9b99a', { y: 12.6 }));
  hall.add(block(10, 6, 6, '#f1e9da', { y: 16 }));
  hall.add(block(4, 4, 0.4, '#ffffff', { y: 16.5, z: 3.1 }));
  hall.add(block(3, 3, 0.3, null, { y: 16.5, z: 3.3, material: mat(night ? '#ffe08a' : '#2b2d42', night ? { emissive: '#ffe08a', emissiveIntensity: 0.8 } : {}) }));
  for (let x = -12; x <= 12; x += 4) hall.add(cylinder(0.7, 0.8, 11, '#ffffff', { x, y: 5.5, z: 5.6 }));
  hall.add(block(5, 6, 0.4, '#7b3f00', { y: 3, z: 5.1 }));
  hall.add(block(34, 0.8, 14, '#c9b99a', { y: 0.4, z: 1 }));
  place(g, hall, 0, 0, -36);
  // Häuser rundherum
  const r = rng('square');
  for (let i = 0; i < 4; i++) {
    place(g, house({ seed: `sqL${i}`, night, h: r.range(7, 11), w: 10, d: 9 }), -32, 0, -22 + i * 12, Math.PI / 2);
    place(g, house({ seed: `sqR${i}`, night, h: r.range(7, 11), w: 10, d: 9 }), 32, 0, -22 + i * 12, -Math.PI / 2);
  }
  for (const x of [-21, 21]) for (const z of [-24, -8, 8]) place(g, P.tree({ seed: `sqT${x}${z}` }), x, 0, z);
  for (const [x, z] of [[-14, -2], [14, -2], [-14, 12], [14, 12]]) place(g, P.lampPost({ night }), x, 0, z);
  place(g, P.bench(), -12, 0, -8, Math.PI / 2);
  place(g, P.bench(), 12, 0, -8, -Math.PI / 2);
  place(g, P.flag({ color: '#3a86ff' }), -10, 0, -30);
  place(g, P.flag({ color: '#d62828' }), 10, 0, -30);
  addClouds(g, 'square');
  return { group: g, size: 42 };
}

function street({ night }) {
  const g = new THREE.Group();
  g.add(ground(400, 400, '#7cc26b'));
  const walk = tiledTexture('#d2d2d2', '#c8c8c8', { repeat: 1, grout: '#b0b0b0' });
  walk.repeat.set(100, 2.25);
  g.add(ground(400, 9, null, { z: 1, y: 0.03, texture: walk }));
  g.add(block(400, 0.3, 0.5, '#9a9a9a', { y: 0.15, z: -3.3, r: 0 }));
  g.add(ground(400, 10, '#3d3d45', { z: -8.5, y: 0.02 }));
  for (let x = -120; x <= 120; x += 6) g.add(block(3, 0.04, 0.4, '#f5f5f5', { x, y: 0.05, z: -8.5, r: 0, shadow: false }));
  g.add(ground(400, 5, '#cdcdcd', { z: -16, y: 0.03 }));
  for (let i = -6; i <= 6; i++) place(g, house({ seed: `st${i}`, night, h: rng(`sth${i}`).range(7, 12), w: 11, d: 9 }), i * 13, 0, -24);
  for (let x = -60; x <= 60; x += 12) {
    if (Math.abs(x) < 6) continue;
    place(g, (x / 12) % 2 ? P.lampPost({ night }) : P.tree({ seed: `stT${x}` }), x, 0, -2.2);
  }
  place(g, P.car({ color: '#e63946' }), -16, 0, -10.5);
  place(g, P.car({ color: '#3a86ff' }), 22, 0, -6.5, Math.PI);
  place(g, P.trashCan(), 9, 0, -2.4);
  addClouds(g, 'street');
  return { group: g, size: 40 };
}

function park({ night }) {
  const g = new THREE.Group();
  g.add(ground(400, 400, '#6dbb5a'));
  g.add(ground(8, 120, '#e3c99a', { z: -20, y: 0.02 }));
  const pond = cylinder(9, 9, 0.1, '#4fa3d9', { x: 18, y: 0.05, z: -18, seg: 28, material: mat('#4fa3d9', { roughness: 0.1, metalness: 0.2 }) });
  g.add(pond);
  const r = rng('park');
  for (let i = 0; i < 22; i++) {
    const x = r.range(-45, 45), z = r.range(-50, -10);
    if (Math.abs(x) < 6 || (Math.hypot(x - 18, z + 18) < 11)) continue;
    place(g, P.tree({ seed: `pk${i}`, scale: r.range(0.9, 1.3) }), x, 0, z);
  }
  for (let i = 0; i < 40; i++) {
    const x = r.range(-30, 30), z = r.range(-14, 10);
    if (Math.abs(x) < 11 && z > -9) continue;
    g.add(block(0.5, 0.5, 0.5, r.pick(['#ff595e', '#ffca3a', '#ff99c8', '#ffffff', '#c77dff']), { x, y: 0.25, z, r: 0.1 }));
  }
  place(g, P.bench(), -9, 0, -7);
  place(g, P.bench(), 9, 0, -7);
  place(g, P.lampPost({ night }), -6, 0, -9);
  place(g, P.fence({ length: 30 }), -22, 0, -30);
  addClouds(g, 'park');
  return { group: g, size: 40 };
}

// ---------------- Wikinger ----------------

/** Langhaus: Holzwände, steiles Stufendach mit Grassoden, geschnitzte Giebel. */
function longhouse({ w = 16, d = 9, seed = 'lh', night = false } = {}) {
  const r = rng(seed);
  const g = new THREE.Group();
  const wood = mat(r.pick(['#7a4f2a', '#6b4423', '#8d5a3b']), { roughness: 0.9 });
  g.add(block(w, 4.5, d, null, { y: 2.25, r: 0.1, material: wood }));
  for (let x = -w / 2 + 0.6; x < w / 2; x += 1.6) g.add(block(0.35, 4.5, 0.2, '#4a2c17', { x, y: 2.25, z: d / 2 + 0.05, r: 0.03 }));
  const roof = mat(r.pick(['#5e7d3a', '#6b8f3f', '#7a6a4f']), { roughness: 1 });
  for (let i = 0; i < 5; i++) g.add(block(w + 1.2, 1.0, d + 1.4 - i * 2.1, null, { y: 5 + i * 1.0, r: 0.15, material: roof }));
  for (const s of [-1, 1]) {
    const beam = block(0.4, 3.2, 0.4, '#4a2c17', { x: s * (w / 2 + 0.3), y: 9.2, z: 0, r: 0.08 });
    beam.rotation.z = s * 0.35;
    g.add(beam);
  }
  g.add(block(2.2, 3.4, 0.3, '#3b2414', { y: 1.7, z: d / 2 + 0.12 }));
  const win = night ? mat('#ffb35c', { emissive: '#ff9b3d', emissiveIntensity: 1.2 }) : mat('#2b1a0e');
  for (const x of [-w * 0.3, w * 0.3]) g.add(block(1.2, 0.9, 0.3, null, { x, y: 3.0, z: d / 2 + 0.1, material: win }));
  return g;
}

function mountains(group, seed, z = -150) {
  const r = rng(seed);
  for (let i = 0; i < 9; i++) {
    const h = r.range(30, 60);
    const m = new THREE.Mesh(new THREE.ConeGeometry(r.range(25, 40), h, 5), mat(r.pick(['#6c7a89', '#7d8b99', '#5f6f7f']), { roughness: 1 }));
    m.position.set(-160 + i * 40 + r.range(-10, 10), h / 2 - 2, z + r.range(-20, 10));
    group.add(m);
    const snow = new THREE.Mesh(new THREE.ConeGeometry(m.geometry.parameters.radius * 0.35, h * 0.35, 5), mat('#f4f7fa', { roughness: 1 }));
    snow.position.set(m.position.x, h - 2 - h * 0.175, m.position.z);
    group.add(snow);
  }
}

function sea(group, z, { night = false } = {}) {
  const water = new THREE.Mesh(new THREE.PlaneGeometry(800, 400), new THREE.MeshStandardMaterial({ color: night ? '#1b3a5c' : '#2f7fb8', roughness: 0.25, metalness: 0.15 }));
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -0.2, z - 200);
  water.receiveShadow = true;
  group.add(water);
}

function vikingVillage({ night }) {
  const g = new THREE.Group();
  g.add(ground(400, 400, '#79a85a'));
  g.add(ground(40, 34, '#a88a63', { z: -4, y: 0.02 })); // Dorfplatz aus Erde
  place(g, longhouse({ seed: 'vv1', night }), -2, 0, -22);
  place(g, longhouse({ seed: 'vv2', night, w: 12 }), -22, 0, -6, Math.PI / 2);
  place(g, longhouse({ seed: 'vv3', night, w: 12 }), 22, 0, -8, -Math.PI / 2);
  place(g, longhouse({ seed: 'vv4', night, w: 14 }), 24, 0, -32, -0.4);
  // Palisade
  for (let x = -40; x <= 40; x += 1.3) {
    const h = 5 + (Math.abs(x * 7) % 3) * 0.5;
    g.add(block(1.1, h, 1.1, '#6b4423', { x, y: h / 2, z: -40, r: 0.2 }));
  }
  place(g, P.campfire({ night }), 0, 0, -9);
  for (const [x, z] of [[-11, -14], [12, -15]]) place(g, P.barrel(), x, 0, z);
  place(g, P.haystack(), -14, 0, 6);
  for (const x of [-30, 30]) for (const z of [-30, 4]) place(g, P.tree({ seed: `vvT${x}${z}`, scale: 1.2 }), x, 0, z);
  mountains(g, 'vv');
  addClouds(g, 'vv');
  return { group: g, size: 42 };
}

function shore({ night }) {
  const g = new THREE.Group();
  g.add(ground(400, 60, '#e6d3a3', { z: 10 })); // Sand
  g.add(ground(400, 3, '#d8c08a', { z: -19, y: 0.01 }));
  sea(g, -20, { night });
  // Langschiffe auf dem Wasser
  place(g, P.longship({ sail: '#b23a48' }), -8, -0.6, -34, 0.15);
  place(g, P.longship({ sail: '#2a6f97' }), 22, -0.6, -48, -0.2);
  place(g, P.longship({ sail: '#3d405b' }), -38, -0.6, -60, 0.3);
  const r = rng('shore');
  for (let i = 0; i < 14; i++) {
    const x = r.range(-40, 40), z = r.range(-16, 12);
    if (Math.abs(x) < 12) continue;
    g.add(block(r.range(1, 2.5), r.range(0.6, 1.4), r.range(1, 2), '#8e8e8e', { x, y: 0.4, z, r: 0.3 }));
  }
  mountains(g, 'shore', -220);
  addClouds(g, 'shore');
  return { group: g, size: 40 };
}

function farm({ night }) {
  const g = new THREE.Group();
  g.add(ground(400, 400, '#7fb35a'));
  place(g, P.wheatField({ w: 30, d: 14, seed: 'f1' }), -2, 0, -16);
  place(g, P.wheatField({ w: 14, d: 10, seed: 'f2' }), -24, 0, 2);
  place(g, P.wheatField({ w: 14, d: 10, seed: 'f3' }), 24, 0, 2);
  place(g, longhouse({ seed: 'farm', night, w: 13 }), 10, 0, -36);
  for (const [x, z] of [[-12, -4], [14, -6]]) place(g, P.haystack(), x, 0, z);
  place(g, P.fence({ length: 24 }), 0, 0, -7.5);
  for (let i = 0; i < 6; i++) place(g, P.tree({ seed: `fT${i}`, scale: 1.1 }), -40 + i * 16, 0, -48);
  mountains(g, 'farm');
  addClouds(g, 'farm');
  return { group: g, size: 40 };
}

// ---------------- Innen ----------------

function room(g, { w = 30, d = 24, h = 22, floorTex, wall = '#f3e9d2', trim = '#ffffff' }) {
  g.add(ground(w, d + 30, null, { z: -d / 2 + (d + 30) / 2 - 0.0, texture: floorTex }));
  g.add(block(w, h, 1, wall, { y: h / 2, z: -d / 2 - 0.5, r: 0 }));
  for (const s of [-1, 1]) g.add(block(1, h, d + 30, wall, { x: s * (w / 2 + 0.5), y: h / 2, z: 15, r: 0 }));
  g.add(block(w, 0.8, 0.3, trim, { y: 0.4, z: -d / 2 + 0.1, r: 0 }));
}

function wallWindow(g, x, y, z, w, h, night) {
  g.add(block(w + 0.6, h + 0.6, 0.4, '#ffffff', { x, y, z, r: 0.03 }));
  g.add(block(w, h, 0.42, null, { x, y, z, r: 0, material: night ? mat('#1d2b5a', { emissive: '#1d2b5a', emissiveIntensity: 0.6 }) : mat('#bfe6ff', { emissive: '#bfe6ff', emissiveIntensity: 0.9 }) }));
  g.add(block(0.2, h, 0.45, '#ffffff', { x, y, z, r: 0 }));
  g.add(block(w, 0.2, 0.45, '#ffffff', { x, y, z, r: 0 }));
}

function wallPicture(g, text, x, y, z, { w = 4, h = 3, bg = '#ffffff', fg = '#333' } = {}) {
  g.add(block(w + 0.4, h + 0.4, 0.3, '#6b3e26', { x, y, z, r: 0.03 }));
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: textTexture(text, { w: 512, h: Math.round(512 * h / w), bg, fg, font: 'bold 64px sans-serif' }) }));
  m.position.set(x, y, z + 0.17);
  g.add(m);
}

function townHall({ night }) {
  const g = new THREE.Group();
  room(g, { w: 44, d: 30, h: 24, wall: '#efe3c8', floorTex: tiledTexture('#f2efe8', '#2f2f2f', { repeat: 12 }) });
  g.add(ground(5, 50, '#b3202e', { z: 4, y: 0.03 }));
  for (const x of [-17, -9, 9, 17]) {
    g.add(cylinder(1.1, 1.2, 17, '#ffffff', { x, y: 8.5, z: -13 }));
    g.add(block(3, 0.8, 3, '#e8e0cc', { x, y: 0.4, z: -13 }));
  }
  for (const x of [-13, 13]) wallWindow(g, x, 9, -14.8, 4, 9, night);
  wallPicture(g, 'TOWN\nHALL', 0, 12, -14.8, { w: 6, h: 4, bg: '#f2d16b', fg: '#4a2a12' });
  place(g, P.flag({ color: '#3a86ff' }), -5.5, 0, -12.5);
  place(g, P.flag({ color: '#d62828' }), 5.5, 0, -12.5);
  place(g, P.plant(), -20, 0, -12);
  place(g, P.plant(), 20, 0, -12);
  // Kronleuchter-Licht
  const l = new THREE.PointLight('#ffe2b0', 60, 40, 1.5);
  l.position.set(0, 15, 0);
  g.add(l);
  return { group: g, size: 30, interior: true };
}

function houseInterior({ night }) {
  const g = new THREE.Group();
  room(g, { w: 32, d: 22, h: 22, wall: '#cfe3d6', floorTex: tiledTexture('#c8945f', '#b8834f', { repeat: 8, pattern: 'planks', grout: '#8d5f36' }) });
  g.add(block(14, 0.08, 9, '#e9c46a', { y: 0.04, z: -1, r: 0, shadow: false }));
  wallWindow(g, -7, 7, -10.8, 6, 5, night);
  wallPicture(g, 'HOME\nSWEET\nHOME', 7, 8, -10.8, { w: 4, h: 4, bg: '#fff8e7', fg: '#b23a48' });
  place(g, P.sofa(), -8, 0, -7.5);
  place(g, P.tv({ night }), 9, 0, -9);
  place(g, P.plant(), -14, 0, -9);
  place(g, P.table({ w: 4, d: 2.4 }), -8, 0, -3.2).scale.set(1, 0.55, 1);
  place(g, P.counter({ w: 7 }), 12.5, 0, -2, -Math.PI / 2);
  const lamp = new THREE.PointLight('#ffe2b0', night ? 45 : 25, 30, 1.5);
  lamp.position.set(0, 11, 0);
  g.add(lamp);
  return { group: g, size: 26, interior: true };
}

function school({ night }) {
  const g = new THREE.Group();
  room(g, { w: 34, d: 22, h: 22, wall: '#f7e7b4', floorTex: tiledTexture('#d9d2c3', '#c9c1b0', { repeat: 10, grout: '#b8ae9a' }) });
  g.add(block(16, 6.5, 0.3, '#6b3e26', { y: 6.5, z: -10.8 }));
  const board = new THREE.Mesh(new THREE.PlaneGeometry(15, 5.6), new THREE.MeshStandardMaterial({ map: textTexture('2 + 2 = 4', { w: 1024, h: 384, bg: '#2f5d50', fg: '#f1f1f1', font: 'bold 110px sans-serif' }) }));
  board.position.set(0, 6.5, -10.6);
  g.add(board);
  wallWindow(g, -13, 7, -10.8, 4, 5, night);
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) {
    place(g, P.desk(), s * 9.5, 0, -4 + i * 5, 0);
    place(g, P.chair({ color: '#3a86ff' }), s * 9.5, 0, -2.4 + i * 5, Math.PI);
  }
  place(g, P.desk(), -6, 0, -8.5);
  place(g, P.books(), -6, 2.35, -8.5);
  return { group: g, size: 26, interior: true };
}

function shop({ night }) {
  const g = new THREE.Group();
  room(g, { w: 34, d: 22, h: 22, wall: '#fde2e4', floorTex: tiledTexture('#ffffff', '#e0e0e0', { repeat: 10 }) });
  for (const x of [-11, -4, 4, 11]) place(g, P.shelf({ seed: `sh${x}` }), x, 0, -9.4);
  wallPicture(g, 'SHOP', 0, 10.5, -10.8, { w: 8, h: 2, bg: '#e63946', fg: '#ffffff' });
  place(g, P.counter({ w: 8 }), 12, 0, 0, -Math.PI / 2);
  return { group: g, size: 26, interior: true };
}

// ---------------- Luxus ----------------
const goldMat = () => mat('#ffcc33', { metalness: 0.9, roughness: 0.22, emissive: '#5a3c00', emissiveIntensity: 0.25 });

/** Weiße Villa mit Goldkanten, Pool, Palmen und goldenem Tor. */
function mansion({ night }) {
  const g = new THREE.Group();
  g.add(ground(400, 400, '#5fbf5a'));
  g.add(ground(60, 46, null, { z: -4, y: 0.02, texture: tiledTexture('#f5f1e8', '#e7dfcf', { repeat: 14, grout: '#d6ccb8' }) }));
  const gold = goldMat();
  const white = mat('#fbf8f1');
  const glass = night ? mat('#ffd88a', { emissive: '#ffcc66', emissiveIntensity: 1.2 }) : mat('#7cc4ef', { roughness: 0.08, metalness: 0.4 });
  const villa = new THREE.Group();
  // drei Stockwerke, nach oben zurückversetzt
  const floors = [[46, 7, 14, 0], [36, 6, 12, -1.5], [24, 5, 10, -3]];
  let y = 0;
  for (const [w, h, d, z] of floors) {
    villa.add(block(w, h, d, null, { y: y + h / 2, z, r: 0.15, material: white }));
    villa.add(block(w + 0.6, 0.5, d + 0.6, null, { y: y + h, z, r: 0.08, material: gold })); // Goldkante
    for (let x = -w / 2 + 3; x <= w / 2 - 3; x += 4.2) villa.add(block(2.8, h * 0.6, 0.3, null, { x, y: y + h * 0.5, z: z + d / 2 + 0.05, r: 0.05, material: glass }));
    y += h + 0.5;
  }
  for (let x = -14; x <= 14; x += 7) villa.add(cylinder(0.75, 0.85, 7, null, { x, y: 3.5, z: 7.6, material: white }));
  villa.add(block(8, 6, 0.4, null, { y: 3, z: 7.1, r: 0.05, material: mat('#3b2412') }));
  villa.add(block(8.6, 0.5, 0.6, null, { y: 6.2, z: 7.2, r: 0.05, material: gold }));
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(10, 2), new THREE.MeshStandardMaterial({ map: textTexture('MAX', { w: 1024, h: 204, bg: '#fbf8f1', fg: '#c9971a', font: 'bold 170px sans-serif' }) }));
  sign.position.set(0, 16.5, 4.2);
  villa.add(sign);
  place(g, villa, 0, 0, -30);
  // Pool links
  g.add(block(14, 0.3, 8, null, { x: -16, y: 0.15, z: -8, r: 0.1, material: white }));
  g.add(block(12.5, 0.32, 6.5, null, { x: -16, y: 0.17, z: -8, r: 0.05, material: mat('#38bdf8', { roughness: 0.05, metalness: 0.3, emissive: '#0ea5e9', emissiveIntensity: 0.35 }) }));
  // Palmen
  for (const [x, z] of [[-24, -16], [-9, -16], [9, -16], [24, -16], [-26, 2], [26, 2]]) place(g, P.palm({ seed: `mp${x}${z}` }), x, 0, z);
  // goldenes Tor hinten rechts
  for (const x of [17, 27]) g.add(block(1.2, 7, 1.2, null, { x, y: 3.5, z: -10, r: 0.1, material: gold }));
  for (let x = 18; x <= 26; x += 1.2) g.add(block(0.2, 5.5, 0.2, null, { x, y: 2.75, z: -10, r: 0, material: gold }));
  g.add(block(10, 0.5, 0.5, null, { x: 22, y: 5.5, z: -10, r: 0.05, material: gold }));
  place(g, P.statue(), 14, 0, -18);
  for (const [x, z] of [[-12, 4], [12, 4]]) place(g, P.lampPost({ night }), x, 0, z);
  addClouds(g, 'mansion');
  return { group: g, size: 44 };
}

/** Dunkles Penthouse: Marmor, Skyline-Fenster, Goldsäulen, roter Teppich. */
function penthouse({ night }) {
  const g = new THREE.Group();
  const marble = tiledTexture('#1a1a22', '#24242e', { repeat: 10, grout: '#3a3220' });
  room(g, { w: 40, d: 26, h: 24, wall: '#121018', trim: '#c9971a', floorTex: marble });
  // Skyline-Fensterfront
  g.add(block(34, 15, 0.3, null, { y: 9.5, z: -13.2, r: 0, material: mat('#0b1030', { emissive: '#101a50', emissiveIntensity: 0.6 }) }));
  const r = rng('skyline');
  for (let i = 0; i < 22; i++) {
    const w = r.range(1.2, 2.6), h = r.range(3, 12);
    const x = -16 + i * 1.5 + r.range(-0.3, 0.3);
    g.add(block(w, h, 0.2, null, { x, y: 2 + h / 2, z: -13.0, r: 0, material: mat('#05060f') }));
    for (let k = 0; k < Math.floor(h / 1.2); k++) if (r.chance(0.55)) {
      g.add(block(0.3, 0.3, 0.05, null, { x: x + r.range(-w / 3, w / 3), y: 2.6 + k * 1.2, z: -12.88, r: 0, shadow: false, material: mat('#ffd27a', { emissive: '#ffc44d', emissiveIntensity: 1.6 }) }));
    }
  }
  for (let x = -17; x <= 17; x += 5.6) g.add(block(0.35, 15, 0.4, null, { x, y: 9.5, z: -12.9, r: 0, material: mat('#c9971a', { metalness: 0.8, roughness: 0.3 }) }));
  // Mond
  const moon = cylinder(1.6, 1.6, 0.1, null, { x: 11, y: 14, z: -13.05, seg: 24, material: mat('#fff4d6', { emissive: '#fff4d6', emissiveIntensity: 1.5 }) });
  moon.rotation.x = Math.PI / 2;
  g.add(moon);
  // Goldsäulen
  const gold = goldMat();
  for (const x of [-15, -9, 9, 15]) {
    g.add(cylinder(0.9, 1.0, 20, null, { x, y: 10, z: -9, material: gold }));
    const lamp = new THREE.PointLight('#ffb347', 22, 14, 1.6);
    lamp.position.set(x, 5, -7.5);
    g.add(lamp);
  }
  // roter Teppich zur Mitte hinten
  g.add(ground(5, 40, '#9b1020', { z: 4, y: 0.03 }));
  g.add(ground(5.6, 40, '#c9971a', { z: 4, y: 0.025 }));
  // Spotlicht von oben auf die Spielfläche
  const spot = new THREE.SpotLight('#ffe3a8', 260, 60, 0.6, 0.5, 1.3);
  spot.position.set(0, 22, 6);
  spot.target.position.set(0, 0, -3);
  g.add(spot, spot.target);
  place(g, P.plant(), -18, 0, -11);
  place(g, P.plant(), 18, 0, -11);
  place(g, P.goldBars(), -12.5, 0, -4);
  place(g, P.moneyStack({ seed: 'ph' }), 12.5, 0, -4);
  return { group: g, size: 30, interior: true, mood: 'dark' };
}

const SETS = {
  mansion, penthouse,
  town_square: townSquare, street, park,
  town_hall: townHall, house_interior: houseInterior, school, classroom: school, shop, store: shop,
  viking_village: vikingVillage, shore, beach: shore, farm,
};

export const SET_NAMES = Object.keys(SETS);

export function buildSet(name, { night = false } = {}) {
  const fn = SETS[name] || townSquare;
  const s = fn({ night });
  s.name = SETS[name] ? name : 'town_square';
  s.interior = !!s.interior;
  s.anchors = Object.fromEntries(Object.entries({ ...STAGE_ANCHORS, ...(s.anchors || {}) }).map(([k, v]) => [k, new THREE.Vector3(...v)]));
  return s;
}
