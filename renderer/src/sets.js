// Umgebungen. Jede Umgebung hat eine freie Spielfläche um (0,0,0) – etwa x ∈ [-10,10], z ∈ [-8,8] –
// auf der Figuren und Requisiten stehen. Die Kamera schaut grundsätzlich aus +z.
import * as THREE from 'three';
import { block, cylinder, mat, rng, textTexture } from './util.js';
import * as P from './props.js';
import { mainStreet, mansionInterior, boutique, mansionRoof } from './town.js';
import { nightField } from './silbon.js';
import { monsterHead } from './blink.js';
import { bedroom, townHallPlaza, mayorOffice, secretLab } from './midnight.js';
import { fleaMarket } from './toys.js';
import { hotelExterior, hotelLobby, room100, hotelHallway, hotelRoom } from './hotel.js';
import { modernBathroom, goldenBathroom, restaurant } from './shower.js';

const STAGE_ANCHORS = {
  center: [0, 0, 0], left: [-3.1, 0, 0], right: [3.1, 0, 0],
  front: [0, 0, 3.5], front_left: [-3.2, 0, 3.5], front_right: [3.2, 0, 3.5],
  back: [0, 0, -5], back_left: [-6, 0, -5], back_right: [6, 0, -5],
  far_left: [-8, 0, 1], far_right: [8, 0, 1],
  near_left: [-1.7, 0, 0.5], near_right: [1.7, 0, 0.5],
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
  place(g, P.bookStack(), -6, 2.35, -8.5);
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
  villaNeighborhood(g, { night });
  addClouds(g, 'mansion');
  villa.userData.keep = true;
  return { group: g, size: 44, villa };
}

/** Moderne Nachbar-Villa: versetzte Kuben, Glasbänder, Holzakzent, Flachdach. */
function modernVilla({ seed = 'mv', night = false } = {}) {
  const r = rng(seed);
  const g = new THREE.Group();
  const wall = mat(r.pick(['#f7f5f0', '#ecebe6', '#f3eadb', '#e6edf1']));
  const dark = mat(r.pick(['#3d405b', '#4a4e57', '#5c4b3b']));
  const wood = mat(r.pick(['#a9744f', '#c08b5c', '#8d5a3b']));
  const glass = night ? mat('#ffd88a', { emissive: '#ffcc66', emissiveIntensity: 1.1 }) : mat('#86c5ea', { roughness: 0.06, metalness: 0.45 });
  const w = r.range(16, 22), d = r.range(10, 13), h1 = 5.5, h2 = 5;
  g.add(block(w, h1, d, null, { y: h1 / 2, r: 0.1, material: wall }));
  const w2 = w * r.range(0.55, 0.7), sx = r.pick([-1, 1]) * (w - w2) * 0.35;
  g.add(block(w2, h2, d * 0.85, null, { x: sx, y: h1 + h2 / 2, z: -0.4, r: 0.1, material: r.chance(0.5) ? wall : dark }));
  g.add(block(w + 0.6, 0.35, d + 0.6, null, { y: h1 + 0.17, r: 0.05, material: dark }));
  g.add(block(w2 + 0.6, 0.35, d * 0.85 + 0.6, null, { x: sx, y: h1 + h2 + 0.17, z: -0.4, r: 0.05, material: dark }));
  g.add(block(w * 0.55, h1 * 0.6, 0.25, null, { x: -sx * 0.6, y: h1 * 0.42, z: d / 2 + 0.05, r: 0.03, material: glass }));
  g.add(block(w2 * 0.7, h2 * 0.55, 0.25, null, { x: sx, y: h1 + h2 * 0.5, z: d * 0.425 - 0.35, r: 0.03, material: glass }));
  g.add(block(3.2, h1 * 0.9, 0.3, null, { x: sx * 0.6 + w * 0.3 * Math.sign(sx || 1), y: h1 * 0.45, z: d / 2 + 0.08, r: 0.03, material: wood }));
  g.add(block(2, 3.4, 0.3, '#2b2d42', { x: w * 0.38 * -Math.sign(sx || 1), y: 1.7, z: d / 2 + 0.1 }));
  return g;
}

/** Nachbarschaft um die Villa: Hecke, Straße mit parkenden Autos, Häuser gegenüber, Nachbar-Villen, Bäume, Hügel. */
function villaNeighborhood(g, { night, seed = 'nb' }) {
  const r = rng(seed);
  const hedge = mat('#3f8f3a', { roughness: 0.95 });
  // Hecke um das Grundstück (vorne mit Einfahrt)
  g.add(block(1.6, 2.2, 60, null, { x: -31.5, y: 1.1, z: -11, r: 0.4, material: hedge }));
  g.add(block(1.6, 2.2, 60, null, { x: 31.5, y: 1.1, z: -11, r: 0.4, material: hedge }));
  for (const x of [-19, 19]) g.add(block(25, 2.2, 1.6, null, { x, y: 1.1, z: 19, r: 0.4, material: hedge }));
  for (const x of [-6.6, 6.6]) g.add(block(1.3, 3.2, 1.3, null, { x, y: 1.6, z: 19, r: 0.1, material: goldMat() }));
  // Gehweg + Straße
  const walk = tiledTexture('#d9d4c8', '#cdc6b6', { repeat: 60, grout: '#bdb4a2' });
  g.add(ground(400, 3.2, null, { z: 21.6, y: 0.04, texture: walk }));
  g.add(ground(400, 12, '#3c3f45', { z: 29.2, y: 0.03 }));
  for (let x = -190; x <= 190; x += 8) g.add(block(4, 0.05, 0.35, '#f5f1e3', { x, y: 0.06, z: 29.2 }));
  g.add(ground(400, 3.2, null, { z: 36.8, y: 0.04, texture: walk }));
  for (let x = -60; x <= 60; x += 20) {
    place(g, P.lampPost({ night }), x + 4, 0, 20.6);
    place(g, P.tree({ seed: `nbt${x}`, scale: r.range(0.9, 1.2) }), x - 4, 0, 38.2);
  }
  const carCols = ['#e63946', '#457b9d', '#f1faee', '#2a9d8f', '#ffb703', '#6d6875', '#1d3557'];
  for (const [x, z, ry] of [[-38, 25.2, Math.PI / 2], [-20, 33.2, -Math.PI / 2], [26, 25.2, Math.PI / 2], [44, 33.2, -Math.PI / 2], [-62, 33.2, -Math.PI / 2]]) {
    place(g, P.car({ color: r.pick(carCols), seed: `nbc${x}` }), x, 0, z, ry);
  }
  // Häuser gegenüber (Blick zurück)
  for (let x = -84; x <= 84; x += 16) {
    if (r.chance(0.5)) place(g, modernVilla({ seed: `nbo${x}`, night }), x, 0, 46, Math.PI);
    else place(g, house({ w: r.range(10, 13), d: 8, h: r.range(6.5, 9), seed: `nbh${x}`, night }), x, 0, 44, Math.PI);
    place(g, P.tree({ seed: `nbo2${x}`, scale: 1.1 }), x + 8, 0, 41);
  }
  // Nachbar-Villen links/rechts
  for (const [x, z, k] of [[-44, -24, 'a'], [44, -26, 'b'], [-70, -14, 'c'], [70, -12, 'd'], [-96, -20, 'e'], [96, -18, 'f']]) {
    place(g, modernVilla({ seed: `nbv${k}`, night }), x, 0, z);
    place(g, P.tree({ seed: `nbvt${k}`, scale: 1.2 }), x + r.range(-11, 11), 0, z + 11);
    g.add(block(22, 1.6, 1.2, null, { x, y: 0.8, z: z + 13, r: 0.3, material: hedge }));
  }
  // zweite Reihe Häuser dahinter + Bäume
  for (let x = -110; x <= 110; x += 15) {
    place(g, house({ w: r.range(10, 14), d: 9, h: r.range(7, 10), seed: `nbr${x}`, night }), x + r.range(-3, 3), 0, -66 + r.range(-4, 4));
    place(g, P.tree({ seed: `nbrt${x}`, scale: r.range(1.1, 1.6) }), x + 7, 0, -56);
  }
  for (let i = 0; i < 16; i++) place(g, P.tree({ seed: `nbf${i}`, scale: r.range(1.2, 1.8) }), r.range(-130, 130), 0, r.range(-48, -40));
  // hohe Bäume direkt hinter der Villa
  for (let i = 0; i < 10; i++) place(g, P.tree({ seed: `nbb${i}`, scale: r.range(2.0, 2.8) }), -34 + i * 7.5 + r.range(-2, 2), 0, -44 + r.range(-3, 3));
  // Skyline der Stadt in der Ferne (über der Villa sichtbar)
  const towerCols = ['#cfd8e3', '#b9c6d6', '#dfe4ea', '#c4cdd8', '#aebdcc'];
  const tGlass = night ? mat('#ffe2a0', { emissive: '#ffcc66', emissiveIntensity: 0.8 }) : mat('#9fc3df', { roughness: 0.1, metalness: 0.5 });
  for (let i = 0; i < 22; i++) {
    const x = -150 + i * 14 + r.range(-4, 4), z = r.range(-170, -140), h = r.range(28, 75), w = r.range(9, 15);
    g.add(block(w, h, w, null, { x, y: h / 2, z, r: 0.2, material: mat(r.pick(towerCols), { roughness: 0.6 }) }));
    for (let yy = 4; yy < h - 2; yy += 4.5) g.add(block(w * 0.8, 1.6, 0.2, null, { x, y: yy, z: z + w / 2 + 0.05, r: 0, material: tGlass }));
  }
  // sanfte Hügel am Horizont
  const hill = mat('#5aa864', { roughness: 1 });
  for (let i = 0; i < 9; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), hill);
    m.scale.set(r.range(40, 70), r.range(14, 26), 20);
    m.position.set(-200 + i * 50 + r.range(-10, 10), -2, -170 + r.range(-15, 15));
    g.add(m);
  }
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

// ---------------- Zukunftsstadt ----------------
function neonGridTexture(bg, line, { repeat = 20, size = 256, width = 4 } = {}) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, size, size);
  g.strokeStyle = line; g.lineWidth = width;
  g.strokeRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Leuchtender Boden: Rasterlinien glühen (emissiveMap). */
function glowGround(w, d, bg, line, { repeat = 20, z = 0, y = 0, intensity = 1.2 } = {}) {
  const tex = neonGridTexture(bg, line, { repeat });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({
    map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: intensity * 0.35, roughness: 0.35, metalness: 0.4,
  }));
  m.rotation.x = -Math.PI / 2;
  m.position.set(0, y, z);
  m.receiveShadow = true;
  return m;
}

/** Hologramm-Tafel: halbtransparent, leuchtend, mit Rahmen und Scanlines. */
function holoPanel({ title = '', lines = [], color = '#38f6ff', w = 8, h = 5, font = 64 } = {}) {
  const cw = 1024, ch = Math.round(1024 * h / w);
  const c = document.createElement('canvas');
  c.width = cw; c.height = ch;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(10,30,60,0.35)'; g.fillRect(0, 0, cw, ch);
  g.fillStyle = 'rgba(255,255,255,0.06)';
  for (let y = 0; y < ch; y += 10) g.fillRect(0, y, cw, 3);
  g.shadowColor = color; g.shadowBlur = 30;
  g.strokeStyle = color; g.lineWidth = 12; g.strokeRect(10, 10, cw - 20, ch - 20);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  let y = 0;
  if (title) {
    g.fillStyle = color; g.font = `900 ${Math.round(font * 1.25)}px sans-serif`;
    y = font * 1.35;
    g.fillText(title, cw / 2, y);
    y += font * 0.6;
  }
  const step = lines.length ? (ch - y - 30) / lines.length : 0;
  lines.forEach(([text, col], i) => {
    g.fillStyle = col || '#ffffff';
    g.font = `800 ${font}px sans-serif`;
    g.fillText(text, cw / 2, y + step * (i + 0.5) + 10);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  m.toneMapped = false;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  mesh.renderOrder = 5;
  return mesh;
}

/** Glasturm mit Neonkanten und leuchtenden Fensterbändern. */
function neoTower({ w = 10, d = 10, h = 40, seed = 'tw', night = false } = {}) {
  const r = rng(seed);
  const g = new THREE.Group();
  const neon = r.pick(['#38f6ff', '#ff2bd6', '#7c5cff', '#38f6ff', '#ffd23f']);
  g.add(block(w, h, d, null, { y: h / 2, r: 0.2, material: mat(night ? '#0d1226' : '#2a3352', { metalness: 0.7, roughness: 0.18 }) }));
  const nm = mat(neon, { emissive: neon, emissiveIntensity: night ? 2.2 : 1.2 });
  for (const sx of [-1, 1]) g.add(block(0.3, h, 0.3, null, { x: sx * w / 2, y: h / 2, z: d / 2, r: 0, material: nm, shadow: false }));
  const wm = mat('#bfe9ff', { emissive: night ? '#7fd8ff' : '#5bb8e8', emissiveIntensity: night ? 1.1 : 0.45, metalness: 0.3, roughness: 0.1 });
  for (let y = 3; y < h - 2; y += r.range(3, 5)) g.add(block(w - 1.2, 0.7, 0.12, null, { y, z: d / 2 + 0.05, r: 0, material: wm, shadow: false }));
  g.add(block(w * 0.6, 3, d * 0.6, null, { y: h + 1.5, r: 0.2, material: mat('#1a2140', { metalness: 0.6, roughness: 0.3 }) }));
  g.add(block(w * 0.62, 0.3, d * 0.62, null, { y: h + 3.1, r: 0, material: nm, shadow: false }));
  return g;
}

function neoLamp(night) {
  const g = new THREE.Group();
  g.add(cylinder(0.15, 0.2, 7, '#3a4466', { y: 3.5, seg: 8 }));
  g.add(block(0.25, 2.6, 0.25, null, { y: 6.2, r: 0.05, material: mat('#38f6ff', { emissive: '#38f6ff', emissiveIntensity: night ? 3 : 1.5 }), shadow: false }));
  return g;
}

function hoverCar(color, seed) {
  const car = P.sportsCar({ color, seed });
  const glow = new THREE.Mesh(new THREE.CircleGeometry(2.8, 24), new THREE.MeshBasicMaterial({ color: '#38f6ff', transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = -0.2;
  car.add(glow);
  return car;
}

const RANK_BOARD = [['DIAMOND · 1%', '#5ff4ff'], ['GOLD · 9%', '#ffcc33'], ['SILVER · 20%', '#d6e2ee'], ['BRONZE · 70%', '#e08a4a'], ['UNRANKED · 1', '#9aa0a6']];

function neoCity({ night }) {
  const g = new THREE.Group();
  g.add(glowGround(400, 400, night ? '#0a0e1f' : '#3a4260', night ? '#1f6f9a' : '#55617f', { repeat: 60, intensity: night ? 1.5 : 0.6 }));
  g.add(glowGround(400, 10, '#202640', '#38f6ff', { repeat: 40, z: -9, y: 0.03, intensity: night ? 2.5 : 1.2 }));
  g.add(ground(400, 8, '#c7cddc', { z: 1, y: 0.02 }));
  g.add(block(400, 0.2, 0.3, null, { y: 0.1, z: -3.2, r: 0, material: mat('#38f6ff', { emissive: '#38f6ff', emissiveIntensity: night ? 2.5 : 1.2 }), shadow: false }));
  const r = rng('neocity');
  for (let i = -6; i <= 6; i++) {
    const tw = neoTower({ seed: `nc${i}`, night, w: r.range(9, 13), d: 10, h: r.range(22, 55) });
    place(g, tw, i * 15, 0, -26 - r.range(0, 10));
  }
  for (let i = -3; i <= 3; i++) place(g, neoTower({ seed: `nb${i}`, night, w: 14, d: 14, h: r.range(60, 90) }), i * 30 + 10, 0, -75);
  // Hologramm-Werbung an den Türmen
  const ads = [
    { title: 'RANK = LIFE', lines: [['CHECK ABOVE YOUR HEAD', '#ffffff']], color: '#ff2bd6' },
    { title: 'DIAMOND', lines: [['MEMBERS ONLY', '#5ff4ff']], color: '#5ff4ff' },
    { title: 'TOP RANKS', lines: RANK_BOARD.slice(0, 4), color: '#ffd23f' },
  ];
  ads.forEach((a, i) => {
    const panel = holoPanel({ ...a, w: 10, h: 6, font: 70 });
    panel.position.set(-18 + i * 18, 14 + (i % 2) * 5, -19);
    g.add(panel);
  });
  for (let x = -40; x <= 40; x += 10) if (Math.abs(x) > 5) place(g, neoLamp(night), x, 0, -2.6);
  place(g, hoverCar('#ff2bd6', 'hc1'), -18, 4.5, -9, 0);
  place(g, hoverCar('#38f6ff', 'hc2'), 14, 7, -14, Math.PI);
  place(g, hoverCar('#ffd23f', 'hc3'), 30, 10, -22, 0);
  if (!night) addClouds(g, 'neocity', 4);
  const glow = new THREE.PointLight('#38f6ff', night ? 60 : 20, 40, 1.5);
  glow.position.set(0, 8, -6);
  g.add(glow);
  return { group: g, size: 44 };
}

function neoPlaza({ night }) {
  const g = new THREE.Group();
  g.add(glowGround(400, 400, night ? '#0a0e1f' : '#3a4260', night ? '#1f6f9a' : '#55617f', { repeat: 60, intensity: night ? 1.5 : 0.6 }));
  g.add(glowGround(56, 46, night ? '#141a33' : '#dfe6f5', night ? '#38f6ff' : '#9fb3d9', { repeat: 14, z: -6, y: 0.02, intensity: night ? 1.6 : 0.4 }));
  // riesige Rangliste in der Mitte hinten
  g.add(block(10, 2, 4, null, { y: 1, z: -18, r: 0.3, material: mat('#1a2140', { metalness: 0.7, roughness: 0.25 }) }));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(5.5, 0.12, 8, 64), new THREE.MeshBasicMaterial({ color: '#38f6ff' }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(0, 2.1, -18);
  g.add(ring);
  const board = holoPanel({ title: 'TOWN RANKS', lines: RANK_BOARD, color: '#38f6ff', w: 13, h: 15, font: 78 });
  board.position.set(0, 10, -18);
  g.add(board);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 5, 18, 32, 1, true), new THREE.MeshBasicMaterial({ color: '#38f6ff', transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  beam.position.set(0, 10, -18);
  g.add(beam);
  const r = rng('plaza');
  for (let i = 0; i < 4; i++) {
    place(g, neoTower({ seed: `pL${i}`, night, h: r.range(25, 50) }), -34, 0, -30 + i * 14, Math.PI / 2);
    place(g, neoTower({ seed: `pR${i}`, night, h: r.range(25, 50) }), 34, 0, -30 + i * 14, -Math.PI / 2);
  }
  for (let i = -3; i <= 3; i++) place(g, neoTower({ seed: `pB${i}`, night, w: 12, h: r.range(35, 70) }), i * 14, 0, -48);
  const side = [
    holoPanel({ title: 'BRONZE?', lines: [['LOL', '#e08a4a']], color: '#e08a4a', w: 7, h: 4.5 }),
    holoPanel({ title: 'RANK UP', lines: [['TODAY ONLY', '#ffffff']], color: '#ff2bd6', w: 7, h: 4.5 }),
  ];
  side[0].position.set(-17, 9, -22); side[0].rotation.y = 0.35;
  side[1].position.set(17, 9, -22); side[1].rotation.y = -0.35;
  g.add(...side);
  for (const [x, z] of [[-14, -2], [14, -2], [-14, 10], [14, 10]]) place(g, neoLamp(night), x, 0, z);
  place(g, hoverCar('#7c5cff', 'hp1'), -22, 8, -30, 0.4);
  if (!night) addClouds(g, 'plaza', 4);
  const glow = new THREE.PointLight('#38f6ff', night ? 70 : 25, 40, 1.4);
  glow.position.set(0, 9, -14);
  g.add(glow);
  return { group: g, size: 44 };
}

/** Das Innere des Systems: schwarzer Raum, Leuchtraster, schwebende Code-Tafeln. */
function systemVoid() {
  const g = new THREE.Group();
  g.add(glowGround(300, 300, '#02030a', '#00c8ff', { repeat: 75, intensity: 2.2 }));
  const r = rng('void');
  const texts = [['ACCESS LEVEL', [['MAX', '#ffffff']]], ['ERROR', [['RANK OVERFLOW', '#ff3355']]], ['ADMIN', [['ONLY', '#ff3355']]], ['01001101', [['01000001', '#38f6ff'], ['01011000', '#38f6ff']]], ['SYSTEM', [['OWNER: ???', '#ffd23f']]]];
  for (let i = 0; i < 14; i++) {
    const [title, lines] = texts[i % texts.length];
    const col = title === 'ERROR' || title === 'ADMIN' ? '#ff3355' : '#38f6ff';
    const p = holoPanel({ title, lines, color: col, w: r.range(5, 8), h: r.range(3.5, 5), font: 64 });
    const a = r.range(-1.2, 1.2);
    const d = r.range(18, 34);
    p.position.set(Math.sin(a) * d, r.range(3, 16), -Math.cos(a) * d + 4);
    p.rotation.y = -a * 0.8;
    g.add(p);
  }
  // schwebende Drahtgitter-Würfel
  for (let i = 0; i < 18; i++) {
    const s2 = r.range(0.8, 2.5);
    const cube = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(s2, s2, s2)), new THREE.LineBasicMaterial({ color: r.chance(0.3) ? '#ff2bd6' : '#38f6ff' }));
    cube.position.set(r.range(-26, 26), r.range(2, 18), r.range(-34, -6));
    cube.rotation.set(r() * 3, r() * 3, 0);
    g.add(cube);
  }
  const big = holoPanel({ title: 'SYSTEM', lines: [['LEVEL 999', '#ff3355']], color: '#ff3355', w: 16, h: 7, font: 90 });
  big.position.set(0, 13, -30);
  g.add(big);
  for (const [x, c] of [[-8, '#38f6ff'], [8, '#ff2bd6']]) {
    const l = new THREE.PointLight(c, 80, 30, 1.4);
    l.position.set(x, 7, 2);
    g.add(l);
  }
  return { group: g, size: 30, interior: true, mood: 'void' };
}

const SETS = {
  neo_city: neoCity, neo_plaza: neoPlaza, system_void: systemVoid, void: systemVoid,
  mansion, penthouse,
  main_street: mainStreet, town: mainStreet, downtown: mainStreet,
  monster_head: monsterHead, under_town: monsterHead,
  hotel_exterior: hotelExterior, hotel_lobby: hotelLobby, room_100: room100, hotel_hallway: () => hotelHallway(), hotel_hallway_dark: () => hotelHallway({ dark: true }), hotel_room: hotelRoom,
  bedroom, bedroom_day: () => bedroom({ night: false }), flea_market: fleaMarket, town_hall_plaza: townHallPlaza, clock_tower: townHallPlaza, mayor_office: mayorOffice, secret_lab: secretLab, underground_lab: secretLab,
  mansion_interior: mansionInterior, boutique, jewelry_store: boutique, mansion_roof: mansionRoof, rooftop: mansionRoof,
  town_square: townSquare, street, park,
  town_hall: townHall, house_interior: houseInterior, school, classroom: school, shop, store: shop,
  viking_village: vikingVillage, shore, beach: shore, farm, night_field: nightField,
  bathroom: modernBathroom, modern_bathroom: modernBathroom, golden_bathroom: goldenBathroom, luxury_bathroom: goldenBathroom, restaurant,
};

export const SET_NAMES = Object.keys(SETS);

// Große, detaillierte Kulissen werden nur einmal gebaut und zwischen Szenen geteilt
// (der Regisseur hängt die Gruppe jeweils in die aktuelle Szene) → viel weniger Speicher.
const SHARED = new Set([nightField, mainStreet, mansionInterior, boutique, mansionRoof, monsterHead, secretLab, townHallPlaza, fleaMarket]);
const shared = new Map();

export function buildSet(name, { night = false } = {}) {
  const fn = SETS[name] || townSquare;
  const key = `${fn.name}|${night}`;
  if (SHARED.has(fn) && shared.has(key)) return { ...shared.get(key), shared: true };
  const s = fn({ night });
  if (SHARED.has(fn)) shared.set(key, s);
  s.name = SETS[name] ? name : 'town_square';
  s.interior = !!s.interior;
  s.anchors = Object.fromEntries(Object.entries({ ...STAGE_ANCHORS, ...(s.anchors || {}) }).map(([k, v]) => [k, new THREE.Vector3(...v)]));
  return s;
}
