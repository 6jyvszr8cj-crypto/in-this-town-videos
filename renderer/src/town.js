// Detaillierte Stadt-Kulissen: Hauptstraße mit Läden und Wohnhäusern auf beiden Seiten, Kreuzung mit
// Verkehr, Passanten, Stadtmobiliar, Skyline in mehreren Tiefenebenen. Dazu Villa (innen/Dach) und Boutique.
// Statische Teile werden pro Material zusammengeführt → wenige Draw-Calls, schnell auch ohne GPU.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { block, cylinder, mat, rng } from './util.js';
import { pattern, patternMat, signTexture } from './textures.js';
import * as P from './props.js';
import { Character } from './character.js';

const D = 10;            // Gebäudetiefe
const FRONT = 10.8;      // Fassadenlinie (x-Abstand zur Straßenmitte)
const CURB = 6.2;        // Bordstein

// ---------------- Statik zusammenführen ----------------
/** Alle statischen Meshes einer Gruppe pro Material + Schattenflags zu je einem Mesh verschmelzen. */
export function mergeStatic(group) {
  group.updateMatrixWorld(true);
  const buckets = new Map();
  const remove = [];
  group.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.userData.keep) return;
    for (let p = o.parent; p && p !== group; p = p.parent) if (p.userData.keep || p.userData.update) return;
    if (Array.isArray(o.material) || o.material.transparent) return;
    const key = `${o.material.uuid}|${o.castShadow}|${o.receiveShadow}`;
    let geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const name of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(name)) geo.deleteAttribute(name);
    if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
    if (!geo.attributes.normal) geo.computeVertexNormals();
    geo.applyMatrix4(o.matrixWorld);
    if (!buckets.has(key)) buckets.set(key, { mat: o.material, cast: o.castShadow, recv: o.receiveShadow, geos: [] });
    buckets.get(key).geos.push(geo);
    remove.push(o);
  });
  for (const o of remove) o.parent.remove(o);
  const inv = new THREE.Matrix4().copy(group.matrixWorld).invert();
  for (const b of buckets.values()) {
    const merged = mergeGeometries(b.geos, false);
    if (!merged) continue;
    merged.applyMatrix4(inv);
    const m = new THREE.Mesh(merged, b.mat);
    m.castShadow = b.cast; m.receiveShadow = b.recv;
    group.add(m);
  }
  // leere Gruppen aufräumen
  const empty = [];
  group.traverse((o) => { if (o.type === 'Group' && o !== group && o.children.length === 0 && !o.userData.update) empty.push(o); });
  for (const o of empty) o.parent && o.parent.remove(o);
}

// ---------------- Bausteine ----------------
function plane(w, h, material, { x = 0, y = 0, z = 0, rx = 0, ry = 0 } = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
  m.position.set(x, y, z); m.rotation.set(rx, ry, 0);
  m.receiveShadow = true;
  return m;
}

function floorPlane(w, d, material, { x = 0, z = 0, y = 0 } = {}) {
  return plane(w, d, material, { x, y, z, rx: -Math.PI / 2 });
}

const glassMat = (night, tint = '#7fb3d5', lit = false) => (night && lit
  ? mat('#ffd98a', { emissive: '#ffc85a', emissiveIntensity: 1.0, roughness: 0.3 })
  : mat(tint, { roughness: 0.05, metalness: 0.65, ...(night ? { emissive: '#0a1430', emissiveIntensity: 0.4 } : {}) }));

const SHOPS = [
  ['BURGER BLOX', '#e63946', '#ffd166', 'stripes', '#e63946/#ffffff'],
  ['PIZZA CUBE', '#2a9d8f', '#ffffff', 'stripes', '#2a9d8f/#f1faee'],
  ['BAKERY', '#bc6c25', '#fefae0', 'stripes', '#bc6c25/#fefae0'],
  ['ARCADE', '#7209b7', '#4cc9f0', 'stripes', '#7209b7/#f72585'],
  ['BANK', '#1d3557', '#ffd166', null, null],
  ['GYM', '#111111', '#f77f00', 'stripes', '#111111/#f77f00'],
  ['JEWELRY', '#000000', '#ffd700', 'stripes', '#1b1b1b/#c9a227'],
  ['CAFE', '#606c38', '#fefae0', 'stripes', '#606c38/#fefae0'],
  ['TOY STORE', '#ff006e', '#ffffff', 'stripes', '#ff006e/#ffbe0b'],
  ['MEGA MART', '#3a86ff', '#ffffff', 'stripes', '#3a86ff/#ffffff'],
  ['ICE CREAM', '#ff8fab', '#ffffff', 'stripes', '#ff8fab/#ffffff'],
  ['BOOKS', '#3d405b', '#f2cc8f', 'stripes', '#3d405b/#f2cc8f'],
  ['TACOS', '#f77f00', '#003049', 'stripes', '#f77f00/#fcbf49'],
  ['PET SHOP', '#2a9d8f', '#ffffff', 'stripes', '#e9c46a/#2a9d8f'],
];
const WALLS = [['brick', '#b5523b'], ['brick', '#9c4a36'], ['brick', '#c77d5b'], ['plaster', '#f2e3c6'], ['plaster', '#e9c9a8'],
  ['plaster', '#d8e2dc'], ['plaster', '#f7d1cd'], ['brick', '#8d6e63'], ['plaster', '#cfe1f2'], ['plaster', '#fff1c1']];

/** Geschäftshaus: Laden unten (Schaufenster, Markise, Schild), Wohnungen oben. Vorderseite → +z. */
export function shopBuilding({ w = 12, floors = 2, seed = 'shop', night = false, shop = null } = {}) {
  const r = rng(seed);
  const g = new THREE.Group();
  const [wallKind, wallColor] = r.pick(WALLS);
  const GH = 5.2, FH = 3.5;
  const H = GH + floors * FH;
  // Rumpf + texturierte Fassade
  g.add(block(w, H, D, shadeOf(wallColor, -0.15), { y: H / 2, z: 0, r: 0.05 }));
  g.add(plane(w, H - GH, patternMat(wallKind, wallColor, [w / 5, (H - GH) / 5]), { y: GH + (H - GH) / 2, z: D / 2 + 0.02 }));
  const sh = shop || r.pick(SHOPS);
  const [name, bg, fg, , stripes] = sh;
  // Erdgeschoss: dunkler Sockel, Schaufenster mit Sprossen, Tür
  const trim = mat(shadeOf(bg, -0.2), { roughness: 0.5 });
  g.add(block(w, GH, 0.3, null, { y: GH / 2, z: D / 2 + 0.05, r: 0.03, material: trim }));
  const gw = w - 3.4;
  g.add(block(gw, 3.1, 0.12, null, { x: 0.9, y: 2.0, z: D / 2 + 0.24, r: 0.01, material: glassMat(night, '#a9d6e5', true) }));
  for (let k = 0; k <= 3; k++) g.add(block(0.14, 3.2, 0.2, null, { x: 0.9 - gw / 2 + (k * gw) / 3, y: 2.0, z: D / 2 + 0.3, r: 0.02, material: mat('#2b2d42') }));
  // Auslage hinter dem Glas (bunte Kästchen = Waren)
  for (let k = 0; k < 6; k++) g.add(block(0.7, r.range(0.5, 1.2), 0.5, r.pick(['#ffbe0b', '#fb5607', '#ff006e', '#8338ec', '#3a86ff', '#06d6a0']), { x: 0.9 - gw / 2 + 0.8 + k * (gw - 1.6) / 5, y: 0.9, z: D / 2 + 0.0, r: 0.08 }));
  g.add(block(1.5, 3.0, 0.15, '#3b2a20', { x: -w / 2 + 1.1, y: 1.6, z: D / 2 + 0.25, r: 0.03 }));
  g.add(block(1.1, 1.2, 0.16, null, { x: -w / 2 + 1.1, y: 2.2, z: D / 2 + 0.26, r: 0.02, material: glassMat(night, '#a9d6e5', true) }));
  g.add(block(w + 0.2, 0.35, 0.5, '#d9d4c7', { y: 0.17, z: D / 2 + 0.2, r: 0.04 })); // Sockelstein
  // Markise
  if (stripes) {
    const aw = new THREE.Mesh(new THREE.BoxGeometry(gw + 0.6, 0.08, 1.9), patternMat('stripes', stripes, [1, 1], { bumpScale: 0.2, roughness: 0.9 }));
    aw.position.set(0.9, 3.95, D / 2 + 1.05); aw.rotation.x = 0.42; aw.castShadow = true; aw.receiveShadow = true;
    g.add(aw);
    g.add(block(gw + 0.6, 0.35, 0.06, null, { x: 0.9, y: 3.55, z: D / 2 + 1.92, r: 0, material: patternMat('stripes', stripes, [1, 1], { bumpScale: 0.2 }) }));
  }
  // Schild
  const sm = new THREE.MeshStandardMaterial({ map: signTexture(name, { bg, fg, border: fg }), roughness: 0.4, emissive: '#ffffff', emissiveMap: signTexture(name, { bg, fg, border: fg }), emissiveIntensity: night ? 0.9 : 0.12 });
  const sw = Math.min(w - 1.5, 8.5);
  g.add(block(sw + 0.3, 1.25, 0.3, '#222222', { y: GH - 0.65, z: D / 2 + 0.3, r: 0.05 }));
  g.add(plane(sw, 1.05, sm, { y: GH - 0.65, z: D / 2 + 0.47 }));
  // Gesims
  g.add(block(w + 0.4, 0.35, 0.7, '#e8e2d4', { y: GH, z: D / 2 + 0.1, r: 0.04 }));
  // Obergeschosse: Fenster mit Rahmen, Fensterbank, Blumenkästen, Balkone, Klimageräte
  const nwin = Math.max(2, Math.floor((w - 1) / 2.8));
  const frame = mat('#f4f1ea', { roughness: 0.55 });
  for (let f = 0; f < floors; f++) {
    const y = GH + FH * f + 1.85;
    const balcony = r.chance(0.3);
    for (let k = 0; k < nwin; k++) {
      const x = -w / 2 + (w / nwin) * (k + 0.5);
      g.add(block(1.7, 2.1, 0.22, null, { x, y, z: D / 2 + 0.1, r: 0.03, material: frame }));
      g.add(block(1.36, 1.76, 0.1, null, { x, y, z: D / 2 + 0.2, r: 0.01, material: glassMat(night, '#8ecae6', r.chance(0.5)) }));
      g.add(block(0.08, 1.76, 0.14, null, { x, y, z: D / 2 + 0.25, r: 0, material: frame }));
      g.add(block(1.36, 0.08, 0.14, null, { x, y: y + 0.2, z: D / 2 + 0.25, r: 0, material: frame }));
      g.add(block(1.95, 0.16, 0.45, '#ddd6c6', { x, y: y - 1.12, z: D / 2 + 0.28, r: 0.03 }));
      if (!balcony && r.chance(0.3)) { // Blumenkasten
        g.add(block(1.6, 0.35, 0.4, '#7f5539', { x, y: y - 0.88, z: D / 2 + 0.45, r: 0.04 }));
        for (let q = 0; q < 4; q++) g.add(block(0.32, 0.3, 0.3, r.pick(['#e63946', '#ffbe0b', '#ff8fab', '#ffffff', '#9b5de5']), { x: x - 0.55 + q * 0.37, y: y - 0.58, z: D / 2 + 0.45, r: 0.1 }));
      }
      if (r.chance(0.12)) g.add(block(0.9, 0.7, 0.6, '#c9ced6', { x: x + 0.3, y: y - 0.75, z: D / 2 + 0.55, r: 0.05 })); // Klima
    }
    if (balcony) {
      g.add(block(w * 0.7, 0.2, 1.4, '#e8e2d4', { y: y - 1.15, z: D / 2 + 0.7, r: 0.03 }));
      for (let x = -w * 0.35; x <= w * 0.35 + 0.01; x += 0.5) g.add(block(0.08, 1.0, 0.08, null, { x, y: y - 0.55, z: D / 2 + 1.35, r: 0, material: mat('#2b2d42', { metalness: 0.5, roughness: 0.4 }) }));
      g.add(block(w * 0.7, 0.1, 0.12, null, { y: y - 0.05, z: D / 2 + 1.35, r: 0, material: mat('#2b2d42', { metalness: 0.5, roughness: 0.4 }) }));
    }
  }
  // Dachgesims + Dachaufbauten
  g.add(block(w + 0.5, 0.6, D + 0.4, '#ece6d8', { y: H + 0.3, r: 0.05 }));
  g.add(block(w, 0.8, 0.3, shadeOf(wallColor, -0.1), { y: H + 1.0, z: D / 2 - 0.1, r: 0.03 }));
  if (r.chance(0.4)) { // Wassertank
    const tx = r.range(-w / 4, w / 4);
    g.add(cylinder(1.2, 1.2, 2.2, null, { x: tx, y: H + 2.4, z: -1, seg: 14, material: patternMat('wood', '#8d6e63', [2, 1]) }));
    g.add(cylinder(1.3, 0.1, 0.8, '#5c4033', { x: tx, y: H + 3.9, z: -1, seg: 14 }));
    for (const [dx, dz] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) g.add(block(0.15, 1.2, 0.15, '#3d3d3d', { x: tx + dx, y: H + 0.9, z: -1 + dz, r: 0 }));
  }
  if (r.chance(0.5)) g.add(block(1.6, 1.0, 1.4, '#c9ced6', { x: r.range(-w / 3, w / 3), y: H + 1.1, z: -2.5, r: 0.06 }));
  if (r.chance(0.25)) g.add(cylinder(0.05, 0.05, 3.5, '#555', { x: w / 3, y: H + 2.3, z: -3 }));
  return g;
}

/** Wohnhaus mit Vorgarten, Satteldach (Ziegel) und Holzverkleidung. Vorderseite → +z. */
export function townHouse({ w = 11, seed = 'th', night = false } = {}) {
  const r = rng(seed);
  const g = new THREE.Group();
  const wall = r.pick(['#f4d6a0', '#a7d3f2', '#c3e6b5', '#f7f0d7', '#e8c1f0', '#ffd6a5', '#f2a7a7', '#d4e09b']);
  const roof = r.pick(['#8c2f39', '#5c4033', '#3d405b', '#2a6f97', '#6a4c93']);
  const h = r.pick([6.5, 7.5, 9.5]);
  g.add(block(w - 1, h, D - 2, shadeOf(wall, -0.1), { y: h / 2, z: -1, r: 0.05 }));
  g.add(plane(w - 1, h, patternMat('siding', wall, [1, h / 3.5]), { y: h / 2, z: D / 2 - 1 + 0.02 }));
  // Satteldach aus zwei geneigten Platten
  const rm = patternMat('roof', roof, [w / 4, 1.6]);
  for (const s of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.3, (D - 1) * 0.62), rm);
    p.position.set(0, h + 1.55, -1 + s * (D - 1) * 0.26);
    p.rotation.x = s * 0.62;
    p.castShadow = true; p.receiveShadow = true;
    g.add(p);
  }
  const gable = new THREE.Shape([new THREE.Vector2(-(w - 1) / 2, 0), new THREE.Vector2((w - 1) / 2, 0), new THREE.Vector2(0, 3.0)]);
  const gm = new THREE.Mesh(new THREE.ExtrudeGeometry(gable, { depth: D - 2.2, bevelEnabled: false }), mat(wall));
  gm.position.set(0, h, -1 - (D - 2.2) / 2); gm.castShadow = true;
  g.add(gm);
  // Tür, Vordach, Fenster
  g.add(block(1.6, 2.9, 0.2, r.pick(['#6b3e26', '#264653', '#9d0208', '#283618']), { x: -w * 0.22, y: 1.45, z: D / 2 - 0.9, r: 0.03 }));
  g.add(block(2.6, 0.2, 1.4, '#f4f1ea', { x: -w * 0.22, y: 3.2, z: D / 2 - 0.4, r: 0.04 }));
  g.add(block(2.2, 0.3, 1.2, '#cfc6b4', { x: -w * 0.22, y: 0.15, z: D / 2 - 0.3, r: 0.04 }));
  const frame = mat('#ffffff', { roughness: 0.5 });
  const rows = h > 8 ? 2 : 1;
  for (let f = 0; f < rows; f++) for (const fx of [w * 0.2, ...(f > 0 ? [-w * 0.22] : [])]) {
    const y = 2.6 + f * 3.6;
    g.add(block(2.3, 2.0, 0.2, null, { x: fx, y, z: D / 2 - 0.92, r: 0.03, material: frame }));
    g.add(block(1.9, 1.6, 0.1, null, { x: fx, y, z: D / 2 - 0.82, r: 0.01, material: glassMat(night, '#9fd3f5', r.chance(0.6)) }));
    g.add(block(0.08, 1.6, 0.14, null, { x: fx, y, z: D / 2 - 0.76, r: 0, material: frame }));
    for (const s of [-1, 1]) g.add(block(0.5, 2.0, 0.1, roof, { x: fx + s * 1.45, y, z: D / 2 - 0.85, r: 0.02 })); // Fensterläden
  }
  if (r.chance(0.6)) g.add(block(1.2, 2.4, 1.2, '#8d5a3b', { x: w * 0.25, y: h + 2.4, z: -2.5, r: 0.06 })); // Kamin
  // Vorgarten: Zaun + Büsche
  for (let x = -w / 2 + 0.3; x <= w / 2 - 0.3; x += 0.7) if (Math.abs(x + w * 0.22) > 0.9) g.add(block(0.18, 0.9, 0.12, '#ffffff', { x, y: 0.45, z: D / 2 + 0.6, r: 0.03 }));
  g.add(block(w - 0.4, 0.12, 0.1, '#ffffff', { y: 0.7, z: D / 2 + 0.6, r: 0 }));
  for (let k = 0; k < 3; k++) g.add(block(1.1, 0.9, 0.9, r.pick(['#3a7d44', '#4c956c', '#2d6a4f']), { x: w * 0.05 + k * 1.3, y: 0.45, z: D / 2 - 0.1, r: 0.3 }));
  return g;
}

function shadeOf(hex, f) {
  const c = new THREE.Color(hex);
  c.lerp(new THREE.Color(f < 0 ? '#000000' : '#ffffff'), Math.abs(f));
  return `#${c.getHexString()}`;
}

// ---------------- Stadtmobiliar ----------------
function hydrant() {
  const g = new THREE.Group();
  const red = mat('#d62828', { roughness: 0.4, metalness: 0.2 });
  g.add(cylinder(0.3, 0.35, 1.0, null, { y: 0.5, material: red }));
  g.add(cylinder(0.36, 0.3, 0.25, null, { y: 1.1, material: red }));
  g.add(block(0.9, 0.2, 0.2, null, { y: 0.7, r: 0.05, material: red }));
  return g;
}
function mailbox() {
  const g = new THREE.Group();
  g.add(block(0.9, 1.3, 0.8, '#1d4ed8', { y: 0.95, r: 0.2 }));
  for (const x of [-0.35, 0.35]) g.add(block(0.12, 0.3, 0.12, '#1e293b', { x, y: 0.15, r: 0 }));
  return g;
}
function planterTree(seed) {
  const g = new THREE.Group();
  g.add(block(1.8, 0.5, 1.8, '#a8a29e', { y: 0.25, r: 0.05 }));
  g.add(block(1.5, 0.1, 1.5, '#5c4033', { y: 0.5, r: 0 }));
  const t = P.tree({ seed });
  t.scale.setScalar(0.85);
  t.position.y = 0.45;
  g.add(t);
  return g;
}
function busStop(night) {
  const g = new THREE.Group();
  const metal = mat('#334155', { metalness: 0.6, roughness: 0.35 });
  for (const x of [-2.4, 2.4]) g.add(block(0.15, 3.2, 0.15, null, { x, y: 1.6, z: -0.8, r: 0, material: metal }));
  g.add(block(5.2, 0.15, 2.0, null, { y: 3.25, r: 0.04, material: metal }));
  const ad = new THREE.MeshStandardMaterial({ map: signTexture('67 COLA', { bg: '#e63946', fg: '#ffffff', border: '#ffffff', w: 512, h: 512 }), emissive: '#ffffff', emissiveMap: signTexture('67 COLA', { bg: '#e63946', fg: '#ffffff', border: '#ffffff', w: 512, h: 512 }), emissiveIntensity: night ? 0.8 : 0.15 });
  g.add(plane(1.8, 2.4, ad, { x: 1.4, y: 1.7, z: -0.72 }));
  g.add(block(4.6, 2.6, 0.06, null, { y: 1.75, z: -0.85, r: 0, material: mat('#bcd9ea', { roughness: 0.05, metalness: 0.4 }) }));
  g.add(block(3.0, 0.15, 0.7, '#8d5a3b', { x: -0.8, y: 0.85, z: -0.4, r: 0.04 }));
  return g;
}
function trafficLight() {
  const g = new THREE.Group();
  const metal = mat('#1f2937', { metalness: 0.5, roughness: 0.4 });
  g.add(cylinder(0.14, 0.16, 5.5, null, { y: 2.75, material: metal }));
  g.add(block(0.7, 1.9, 0.6, null, { y: 5.4, r: 0.1, material: metal }));
  [['#ff3b30', 6.0], ['#ffcc00', 5.4], ['#34c759', 4.8]].forEach(([c, y], i) => {
    g.add(cylinder(0.22, 0.22, 0.1, null, { y, z: 0.32, seg: 12, material: mat(c, { emissive: c, emissiveIntensity: i === 2 ? 1.6 : 0.15 }) }).rotateX(Math.PI / 2));
  });
  return g;
}
function cafeSet(seed) {
  const g = new THREE.Group();
  const r = rng(seed);
  for (let k = 0; k < 2; k++) {
    const t = new THREE.Group();
    t.add(cylinder(0.7, 0.7, 0.1, '#f4f1ea', { y: 1.4, seg: 16 }));
    t.add(cylinder(0.08, 0.08, 1.4, '#334155', { y: 0.7 }));
    t.add(cylinder(0.08, 0.08, 3.4, '#cbd5e1', { y: 1.7 }));
    const umb = new THREE.Mesh(new THREE.ConeGeometry(1.8, 0.8, 8), patternMat('stripes', r.pick(['#e63946/#ffffff', '#2a9d8f/#ffffff', '#f77f00/#ffffff']), [2, 1], { bumpScale: 0.1 }));
    umb.position.y = 3.5; umb.castShadow = true; t.add(umb);
    for (const s of [-1, 1]) { const c = P.chair({ color: '#334155' }); c.scale.setScalar(0.6); c.position.set(s * 1.1, 0, 0); c.rotation.y = -s * Math.PI / 2; t.add(c); }
    t.position.set(0, 0, k * 3.5);
    g.add(t);
  }
  return g;
}

// ---------------- Leben auf der Straße ----------------
const PED_COLORS = { shirt: ['#e63946', '#457b9d', '#2a9d8f', '#f4a261', '#9b5de5', '#00bbf9', '#f15bb5', '#43aa8b', '#ffbe0b', '#fb5607'] };

/**
 * Passanten: kommen aus einer Ladentür, laufen den Gehweg entlang und verschwinden in einer anderen Tür.
 * So taucht nie jemand aus dem Nichts auf. Sie bleiben hinter der Spielfläche (z < zNear).
 */
function pedestrians(g, { seed, count = 14, zFar = -150, zNear = -13, lanes = [7.6, 8.6] }) {
  const r = rng(seed);
  const peds = [];
  for (let i = 0; i < count; i++) {
    const side = i % 2 ? 1 : -1;
    const lane = side * (lanes[i % lanes.length] + r.range(-0.4, 0.4));
    const kid = r.chance(0.25);
    const c = new Character(`ped-${seed}-${i}`, { role: kid ? 'kid' : 'adult', look: { shirt: r.pick(PED_COLORS.shirt), accessory: r.pick([null, null, 'cap', 'glasses', 'sunglasses', 'bow']) } });
    const pick = () => { let z; do z = r.range(zFar + 10, zNear); while (z > -40 && z < -22); return z; }; // nicht auf der Querstraße
    const za = pick(), zb = pick();
    const door = side * (FRONT + 1.2);
    const pts = [new THREE.Vector3(door, 0, za), new THREE.Vector3(lane, 0, za - 1.2), new THREE.Vector3(lane, 0, zb + 1.2), new THREE.Vector3(door, 0, zb)];
    const seg = pts.slice(1).map((p, k) => p.distanceTo(pts[k]));
    const total = seg.reduce((x, y) => x + y, 0);
    peds.push({ c, pts, seg, total, speed: r.range(1.5, 2.1) * (kid ? 1.15 : 1), off: r() * (total + 6), run: r.chance(0.1) });
    g.add(c.root);
  }
  return (t) => {
    for (const p of peds) {
      const sp = p.run ? p.speed * 2 : p.speed;
      let d = (p.off + sp * t) % (p.total + 6); // 6 = kurze Zeit im Laden
      const inside = d > p.total;
      p.c.root.visible = !inside;
      if (inside) continue;
      let k = 0;
      while (k < p.seg.length - 1 && d > p.seg[k]) { d -= p.seg[k]; k++; }
      const a = p.pts[k], b = p.pts[k + 1];
      p.c.root.position.lerpVectors(a, b, Math.min(1, d / p.seg[k]));
      p.c.root.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
      p.c.walkDistance = p.off + sp * t;
      p.c.pose(p.run ? 'run' : 'walk', t);
    }
  };
}

/** Querverkehr: Autos fahren auf der Kreuzung von links nach rechts und zurück. */
function crossTraffic(g, { seed, z, count = 6, night }) {
  const r = rng(seed);
  const cars = [];
  for (let i = 0; i < count; i++) {
    const dir = i % 2 ? 1 : -1;
    const c = r.chance(0.2) ? P.sportsCar({ color: r.pick(['#e63946', '#ffbe0b', '#3a86ff', '#111111']), night }) : P.car({ color: 'random', seed: `${seed}${i}` });
    cars.push({ c, dir, lane: z + (dir > 0 ? 2.6 : -2.6), x0: r.range(-110, 110), speed: r.range(9, 14) });
    g.add(c);
  }
  return (t) => {
    for (const k of cars) {
      let x = k.x0 + k.dir * k.speed * t;
      x = -110 + ((((x + 110) % 220) + 220) % 220);
      k.c.position.set(x, 0, k.lane);
      k.c.rotation.y = k.dir > 0 ? 0 : Math.PI;
    }
  };
}

function birds(g, seed) {
  const r = rng(seed);
  const list = [];
  const m = mat('#2b2d42');
  for (let i = 0; i < 7; i++) {
    const b = new THREE.Group();
    const wl = block(0.9, 0.08, 0.4, null, { x: -0.45, material: m, r: 0 });
    const wr = block(0.9, 0.08, 0.4, null, { x: 0.45, material: m, r: 0 });
    const pl = new THREE.Group(); pl.add(wl); const pr = new THREE.Group(); pr.add(wr);
    b.add(pl, pr, block(0.35, 0.3, 0.7, null, { material: m, r: 0.1 }));
    b.userData = { pl, pr, x0: r.range(-60, 60), y: r.range(26, 36), z: r.range(-90, -40), s: r.range(4, 7), ph: r() * 6 };
    list.push(b); g.add(b);
  }
  return (t) => {
    for (const b of list) {
      const u = b.userData;
      b.position.set(-80 + (((u.x0 + u.s * t + 80) % 160) + 160) % 160, u.y + Math.sin(t * 1.3 + u.ph) * 0.8, u.z);
      b.rotation.y = Math.PI / 2;
      const f = Math.sin(t * 9 + u.ph) * 0.6;
      u.pl.rotation.z = f; u.pr.rotation.z = -f;
    }
  };
}

// ---------------- Skyline (Hintergrund-Ebenen) ----------------
function skyline(g, { seed, night, zFrom = -60, zTo = -320, xMin = 34, xMax = 150 }) {
  const r = rng(seed);
  const colors = ['#c9d6df', '#a3b5c4', '#d8c8b8', '#b8c4d6', '#e1d5c9', '#9fb0c0'];
  for (let i = 0; i < 46; i++) {
    const side = i % 2 ? 1 : -1;
    const x = side * r.range(xMin, xMax);
    const z = r.range(zTo, zFrom);
    const w = r.range(10, 22), d = r.range(10, 22), h = r.range(24, 70);
    const col = r.pick(colors);
    const t = new THREE.Group();
    t.add(block(w, h, d, null, { y: h / 2, r: 0.1, material: patternMat('plaster', col, [w / 8, h / 8]) }));
    // Fensterbänder
    const band = night ? mat('#ffd98a', { emissive: '#ffc85a', emissiveIntensity: 0.7 }) : mat('#6c8eaa', { roughness: 0.1, metalness: 0.6 });
    for (let y = 4; y < h - 2; y += 3.2) {
      t.add(block(w + 0.06, 1.3, d * 0.7, null, { y, r: 0, material: band, shadow: false }));
      t.add(block(w * 0.7, 1.3, d + 0.06, null, { y, r: 0, material: band, shadow: false }));
    }
    t.add(block(w * 0.6, 2, d * 0.6, '#8d99ae', { y: h + 1, r: 0.05 }));
    t.position.set(x, 0, z);
    g.add(t);
  }
  // Hügel ganz hinten
  for (let i = 0; i < 9; i++) {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(r.range(50, 90), 20, 10), patternMat('grass', '#6fae5f', [6, 6]));
    hill.position.set(-200 + i * 50, -20, -420 + r.range(-30, 30));
    hill.scale.y = r.range(0.5, 0.8);
    hill.receiveShadow = false;
    g.add(hill);
  }
}

// ---------------- Hauptstraße ----------------
/**
 * Hauptstraße: Straße entlang z, Läden/Wohnhäuser links und rechts, Querstraße bei z=-31.
 * Spielfläche um (0,0,0) auf der Fahrbahn (Fußgängerzone), Kamera blickt die Straße hinunter.
 */
export function mainStreet({ night = false, seed = 'main', island = false } = {}) {
  const g = new THREE.Group();
  const live = new THREE.Group();
  const r = rng(seed);
  const L0 = 70, L1 = -340; // Straßenlänge
  const len = L0 - L1, mid = (L0 + L1) / 2;
  if (island) g.add(floorPlane(400, 560, patternMat('grass', '#6dbb5a', [40, 56]), { z: -135 })); // nur so groß wie die Stadt
  else g.add(floorPlane(900, 900, patternMat('grass', '#6dbb5a', [90, 90])));
  // Fahrbahn + Markierungen
  g.add(floorPlane(CURB * 2, len, patternMat('asphalt', '#4a4d55', [2, len / 6], { roughness: 0.92, bumpScale: 0.8 }), { z: mid, y: 0.02 }));
  const paint = mat('#f5f5f5', { roughness: 0.6 });
  const yellow = mat('#ffcf3a', { roughness: 0.6 });
  for (const x of [-0.18, 0.18]) g.add(floorPlane(0.16, len, yellow, { x, z: mid, y: 0.035 }));
  for (let z = L0; z > L1; z -= 6) if (z < -40 || z > -22) for (const x of [-3.1, 3.1]) g.add(floorPlane(0.16, 2.6, paint, { x, z, y: 0.035 }));
  // Querstraße
  const CZ = -31;
  g.add(floorPlane(400, 12, patternMat('asphalt', '#4a4d55', [60, 2], { roughness: 0.92, bumpScale: 0.8 }), { z: CZ, y: 0.025 }));
  for (const zc of [CZ + 7.6, CZ - 7.6]) for (let x = -5.2; x <= 5.2; x += 1.3) g.add(floorPlane(0.7, 3.0, paint, { x, z: zc, y: 0.04 })); // Zebrastreifen
  for (let x = -200; x < 200; x += 6) if (Math.abs(x) > 12) g.add(floorPlane(2.6, 0.16, paint, { x, z: CZ, y: 0.035 }));
  // Bordsteine + Gehwege (beidseitig, auch an der Querstraße)
  const slab = patternMat('slabs', '#cfcac0', [1.15, len / 4], { bumpScale: 0.9 });
  for (const s of [-1, 1]) {
    for (const [z0, z1] of [[L0, CZ + 6], [CZ - 6, L1]]) {
      const l = z0 - z1, zc = (z0 + z1) / 2;
      g.add(block(0.35, 0.22, l, '#b9b4aa', { x: s * CURB, y: 0.11, z: zc, r: 0.03 }));
      g.add(floorPlane(FRONT - CURB, l, patternMat('slabs', '#cfcac0', [1.15, l / 4], { bumpScale: 0.9 }), { x: s * (CURB + FRONT) / 2, z: zc, y: 0.04 }));
    }
    g.add(floorPlane(400, FRONT - CURB, patternMat('slabs', '#cfcac0', [100, 1.15], { bumpScale: 0.9 }), { z: CZ + s * (6 + (FRONT - CURB) / 2), y: 0.038 }));
  }
  void slab;
  // Gebäudezeilen
  const rows = [[L0 - 4, CZ + 6 + 0.5], [CZ - 6 - 0.5, L1 + 20]];
  let shopIdx = r.int(0, SHOPS.length - 1);
  for (const s of [-1, 1]) {
    for (const [z0, z1] of rows) {
      let z = z0;
      while (z > z1) {
        const w = Math.min(r.range(10, 14), z - z1);
        if (w < 7) break;
        const isShop = z > -140 ? r.chance(0.8) : r.chance(0.35);
        const b = isShop
          ? shopBuilding({ w: w - 0.3, floors: r.int(1, 4), seed: `${seed}${s}${Math.round(z)}`, night, shop: SHOPS[(shopIdx++) % SHOPS.length] })
          : townHouse({ w: w - 0.3, seed: `${seed}h${s}${Math.round(z)}`, night });
        b.position.set(s * (FRONT + D / 2), 0, z - w / 2);
        b.rotation.y = -s * Math.PI / 2;
        g.add(b);
        z -= w;
      }
    }
    // Häuser entlang der Querstraße
    for (let x = 18; x < 120; x += 13) {
      for (const side of [1, -1]) {
        const b = r.chance(0.5) ? townHouse({ w: 12, seed: `${seed}x${s}${x}${side}`, night }) : shopBuilding({ w: 12, floors: r.int(1, 3), seed: `${seed}xs${s}${x}${side}`, night });
        b.position.set(s * (x + 6), 0, CZ + side * (6 + (FRONT - CURB) + D / 2));
        b.rotation.y = side > 0 ? Math.PI : 0;
        g.add(b);
      }
    }
  }
  // Abschluss der Straße: großes Rathaus mit Uhrturm
  const hall = new THREE.Group();
  const stone = patternMat('plaster', '#efe6d2', [6, 3]);
  hall.add(block(40, 16, 14, null, { y: 8, material: stone }));
  hall.add(block(42, 1.4, 16, '#d8ccb0', { y: 16.7 }));
  for (let x = -16; x <= 16; x += 4) hall.add(cylinder(0.8, 0.9, 14, '#ffffff', { x, y: 7, z: 7.6 }));
  hall.add(block(10, 18, 10, null, { y: 26, material: stone }));
  hall.add(cylinder(3, 3, 0.4, '#ffffff', { y: 28, z: 5.2, seg: 32 }).rotateX(Math.PI / 2));
  hall.add(new THREE.Mesh(new THREE.ConeGeometry(7.5, 9, 4), mat('#2a6f97')).translateY(39.5).rotateY(Math.PI / 4));
  hall.position.set(0, 0, L1 + 6);
  g.add(hall);

  // Stadtmobiliar auf den Gehwegen (Spielfläche z ∈ [-12, 14] bleibt frei von großen Objekten)
  const furn = (s, z, obj, rot = 0) => { obj.position.set(s * 7.4, 0.04, z); obj.rotation.y = rot; g.add(obj); };
  for (const s of [-1, 1]) {
    for (let z = 40; z > L1 + 30; z -= 16) {
      if (z < CZ + 8 && z > CZ - 8) continue;
      furn(s, z + (s > 0 ? 8 : 0), P.lampPost({ night }));
      if (Math.abs(z) > 14) furn(s, z - 6 + (s > 0 ? 3 : 0), planterTree(`${seed}pt${s}${z}`));
    }
    furn(s, -16, s < 0 ? hydrant() : mailbox());
    furn(s, 22, P.trashCan());
    furn(s, -46, P.bench(), s * Math.PI / 2);
  }
  const bs = busStop(night); bs.position.set(-8.6, 0.04, 24); bs.rotation.y = Math.PI / 2; g.add(bs);
  const cafe = cafeSet(`${seed}cafe`); cafe.position.set(8.8, 0.04, -52); g.add(cafe);
  for (const [x, z] of [[-6.8, CZ + 6.8], [6.8, CZ - 6.8]]) { const tl = trafficLight(); tl.position.set(x, 0.04, z); tl.rotation.y = x < 0 ? 0 : Math.PI; g.add(tl); }
  // geparkte Autos am Straßenrand (nicht auf der Spielfläche)
  for (const [x, z, col] of [[-4.6, -48, '#457b9d'], [4.6, -62, '#ffbe0b'], [-4.6, -80, '#e63946'], [4.6, 30, '#2a9d8f'], [-4.6, 44, '#f4f1de'], [4.6, -100, '#3a86ff']]) {
    const c = P.car({ color: col });
    c.position.set(x, 0, z); c.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2;
    g.add(c);
  }
  if (!island) skyline(g, { seed: `${seed}sky`, night });
  const clouds = new THREE.Group();
  for (let i = 0; i < 9; i++) { const c = P.cloud(); c.position.set(r.range(-120, 120), r.range(48, 70), r.range(-260, -80)); c.scale.setScalar(r.range(3, 5)); clouds.add(c); }
  g.add(clouds);
  mergeStatic(g);

  g.add(live);
  const pedGroup = new THREE.Group();
  live.add(pedGroup);
  const peds = pedestrians(pedGroup, { seed: `${seed}ped`, count: 18 });
  const traffic = crossTraffic(live, { seed: `${seed}car`, z: CZ, count: 8, night });
  const bird = birds(live, `${seed}birds`);
  // leere Stadt (Effekt "empty_town"): Passanten weg, Verkehr bleibt stehen; Zustand gilt nur für das laufende Bild
  const street = { emptyAt: null };
  const update = (t) => {
    const e = street.emptyAt;
    pedGroup.visible = e == null || t < e;
    if (pedGroup.visible) peds(t);
    traffic(e == null ? t : Math.min(t, e));
    bird(t);
    clouds.position.x = t * 0.6;
    street.emptyAt = null;
  };
  return {
    group: g, size: 46, fogSize: 62, crowdArea: { x: [-9.5, 9.5], z: [-15, -3.5] }, update, street,
    anchors: { sidewalk_left: [-8, 0, 2], sidewalk_right: [8, 0, 2], shop_left: [-9.4, 0, -4], shop_right: [9.4, 0, -4], crossing: [0, 0, -24] },
  };
}

// ---------------- Villa: Innen ----------------
export function mansionInterior({ night = false } = {}) {
  const g = new THREE.Group();
  const W = 44, Dp = 32, H = 20;
  // Boden (Marmor, glänzend), Teppich
  g.add(floorPlane(W, Dp + 20, patternMat('marble', '#f3efe8', [6, 7], { roughness: 0.18, bumpScale: 0.3 }), { z: 4 }));
  g.add(floorPlane(16, 11, patternMat('carpet', '#7b1e2b', [1, 1], { bumpScale: 0.4, roughness: 0.95 }), { z: 1, y: 0.03 }));
  const wall = patternMat('plaster', '#f6efe2', [6, 3]);
  g.add(plane(W, H, wall, { y: H / 2, z: -Dp / 2 }));
  for (const s of [-1, 1]) g.add(plane(Dp + 20, H, wall, { x: s * W / 2, y: H / 2, z: 4, ry: -s * Math.PI / 2 }));
  g.add(floorPlane(W, Dp + 20, mat('#fbf8f1'), { y: H, z: 4 }).rotateX(Math.PI));
  const gold = mat('#ffcc33', { metalness: 0.95, roughness: 0.22 });
  // Wandverkleidung, Sockelleisten, Goldprofile
  g.add(block(W, 0.5, 0.3, null, { y: 0.25, z: -Dp / 2 + 0.15, r: 0, material: mat('#e7dcc6') }));
  g.add(block(W, 0.3, 0.3, null, { y: 7, z: -Dp / 2 + 0.15, r: 0, material: gold }));
  g.add(block(W, 0.6, 0.6, null, { y: H - 0.3, z: -Dp / 2 + 0.3, r: 0, material: gold }));
  // große Fenster mit Gartenblick
  const view = new THREE.MeshBasicMaterial({ color: night ? '#1b2a55' : '#9fd8ff' });
  for (const x of [-15, 15]) {
    g.add(plane(7, 11, view, { x, y: 9, z: -Dp / 2 + 0.05 }));
    for (let k = 0; k < 4; k++) g.add(block(0.2, 11, 0.25, null, { x: x - 3.5 + k * 2.33, y: 9, z: -Dp / 2 + 0.15, r: 0, material: gold }));
    g.add(block(7.6, 0.3, 0.4, null, { x, y: 14.6, z: -Dp / 2 + 0.2, r: 0, material: gold }));
    g.add(block(7.6, 0.3, 0.6, null, { x, y: 3.4, z: -Dp / 2 + 0.3, r: 0, material: mat('#e7dcc6') }));
    // Vorhänge
    for (const s of [-1, 1]) g.add(block(1.6, 12.5, 0.4, '#8b1e2f', { x: x + s * 4.4, y: 9, z: -Dp / 2 + 0.6, r: 0.2 }));
    // Bäume draußen (Andeutung)
    if (!night) for (let k = 0; k < 2; k++) g.add(block(2.5, 3.5, 0.1, '#5fae5a', { x: x - 1.5 + k * 3, y: 5 + k, z: -Dp / 2 + 0.02, r: 0.5, shadow: false }));
  }
  // Freitreppe in der Mitte
  for (let k = 0; k < 12; k++) {
    g.add(block(9 - k * 0.15, 0.55, 1.2, null, { y: 0.275 + k * 0.55, z: -Dp / 2 + 14 - k * 1.1, r: 0.03, material: patternMat('marble', '#f3efe8', [2, 0.3], { roughness: 0.2 }) }));
    g.add(block(9 - k * 0.15 - 0.3, 0.05, 1.0, '#7b1e2b', { y: 0.56 + k * 0.55, z: -Dp / 2 + 14 - k * 1.1, r: 0 }));
  }
  g.add(block(10, 0.6, 3.5, null, { y: 6.6, z: -Dp / 2 + 1.75, r: 0.03, material: patternMat('marble', '#f3efe8', [2, 1], { roughness: 0.2 }) }));
  for (const s of [-1, 1]) {
    for (let k = 0; k < 12; k++) g.add(block(0.12, 1.2, 0.12, null, { x: s * 4.6, y: 1.1 + k * 0.55, z: -Dp / 2 + 14 - k * 1.1, r: 0, material: gold }));
    const rail = block(0.25, 0.2, 14, null, { x: s * 4.6, y: 4.2, z: -Dp / 2 + 7.9, r: 0.05, material: gold });
    rail.rotation.x = Math.atan2(6.6, 13.2);
    g.add(rail);
  }
  // Säulen
  for (const x of [-19, -8.5, 8.5, 19]) {
    g.add(cylinder(0.95, 1.05, H - 1.6, '#fbf8f1', { x, y: (H - 1.6) / 2 + 0.8, z: -Dp / 2 + 3 }));
    g.add(block(2.6, 0.8, 2.6, null, { x, y: 0.4, z: -Dp / 2 + 3, r: 0.05, material: gold }));
    g.add(block(2.6, 0.8, 2.6, null, { x, y: H - 1.2, z: -Dp / 2 + 3, r: 0.05, material: gold }));
  }
  // Kronleuchter
  const ch = new THREE.Group();
  ch.add(cylinder(0.08, 0.08, 4, null, { y: 2, material: gold }));
  for (let ring = 0; ring < 2; ring++) {
    const R = 2.6 - ring;
    for (let k = 0; k < 10 - ring * 4; k++) {
      const a = (k / (10 - ring * 4)) * Math.PI * 2;
      ch.add(block(0.25, 0.6, 0.25, null, { x: Math.cos(a) * R, y: -ring * 0.9, z: Math.sin(a) * R, r: 0.1, material: mat('#fff7d6', { emissive: '#ffe9a8', emissiveIntensity: 1.8 }), shadow: false }));
    }
    const tor = new THREE.Mesh(new THREE.TorusGeometry(R, 0.12, 8, 32), gold);
    tor.rotation.x = Math.PI / 2; tor.position.y = -ring * 0.9 - 0.4;
    ch.add(tor);
  }
  ch.position.set(0, H - 4.5, -2);
  g.add(ch);
  const cl = new THREE.PointLight('#ffe2a8', 90, 40, 1.4);
  cl.position.set(0, H - 6, -2);
  g.add(cl);
  // Sitzgruppe, Kamin, Bilder, Pflanzen, Goldstatue
  const sofaL = P.sofa({ color: '#f4f1ea' }); sofaL.position.set(-14, 0, 2); sofaL.rotation.y = Math.PI / 2; g.add(sofaL);
  const sofaR = P.sofa({ color: '#f4f1ea' }); sofaR.position.set(14, 0, 2); sofaR.rotation.y = -Math.PI / 2; g.add(sofaR);
  for (const s of [-1, 1]) {
    g.add(block(3, 0.5, 5, null, { x: s * 9.5, y: 1.1, z: 2, r: 0.1, material: patternMat('marble', '#1d1d24', [1, 1], { roughness: 0.15 }) }));
    for (const [dx, dz] of [[-1.2, -2], [1.2, -2], [-1.2, 2], [1.2, 2]]) g.add(block(0.25, 0.9, 0.25, null, { x: s * 9.5 + dx, y: 0.45, z: 2 + dz, r: 0.02, material: gold }));
  }
  for (const [s, txt, bg] of [[-1, 'MAX', '#264653'], [1, '$$$', '#7b1e2b']]) {
    const pic = new THREE.MeshStandardMaterial({ map: signTexture(txt, { bg, fg: '#ffd166', border: '#ffd166', w: 512, h: 384 }) });
    g.add(block(0.2, 3.6, 4.6, null, { x: s * (W / 2 - 0.15), y: 9.5, z: -4, r: 0.03, material: gold }));
    g.add(plane(4.2, 3.2, pic, { x: s * (W / 2 - 0.3), y: 9.5, z: -4, ry: -s * Math.PI / 2 }));
  }
  for (const [x, z] of [[-20, -12], [20, -12], [-20, 12], [20, 12]]) { const p = P.plant(); p.position.set(x, 0, z); p.scale.setScalar(1.4); g.add(p); }
  const st = P.statue(); st.position.set(-11, 0, -10); g.add(st);
  const gb = P.goldBars(); gb.position.set(11, 0, -9); g.add(gb);
  const ms = P.moneyStack({ seed: 'mi' }); ms.position.set(13.5, 0, -6); g.add(ms);
  mergeStatic(g);
  return { group: g, size: 30, interior: true };
}

// ---------------- Boutique (Ketten, Outfits, Sportwagen) ----------------
export function boutique({ night = false } = {}) {
  const g = new THREE.Group();
  const W = 40, Dp = 30, H = 16;
  g.add(floorPlane(W, Dp + 20, patternMat('marble', '#2a2a30', [6, 7], { roughness: 0.12, bumpScale: 0.2 }), { z: 4 }));
  const wall = patternMat('plaster', '#f4efe6', [6, 3]);
  g.add(plane(W, H, wall, { y: H / 2, z: -Dp / 2 }));
  for (const s of [-1, 1]) g.add(plane(Dp + 20, H, wall, { x: s * W / 2, y: H / 2, z: 4, ry: -s * Math.PI / 2 }));
  const gold = mat('#ffcc33', { metalness: 0.95, roughness: 0.2 });
  const glass = new THREE.MeshPhysicalMaterial({ color: '#dff6ff', transparent: true, opacity: 0.25, roughness: 0.02, metalness: 0.1 });
  // Großes Schild hinten
  const sign = new THREE.MeshStandardMaterial({ map: signTexture('DRIP & GOLD', { bg: '#111111', fg: '#ffd166', border: '#ffd166' }), emissive: '#ffffff', emissiveMap: signTexture('DRIP & GOLD', { bg: '#111111', fg: '#ffd166', border: '#ffd166' }), emissiveIntensity: 0.5 });
  g.add(plane(14, 3.5, sign, { y: 12, z: -Dp / 2 + 0.05 }));
  // Vitrinen mit Goldketten
  for (const x of [-12, -4, 4, 12]) {
    g.add(block(5, 3.2, 2.2, '#151518', { x, y: 1.6, z: -9, r: 0.05 }));
    g.add(block(5.04, 0.12, 2.24, null, { x, y: 3.2, z: -9, r: 0, material: gold }));
    const case_ = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.6, 2.0), glass);
    case_.position.set(x, 4.05, -9);
    case_.userData.keep = true;
    g.add(case_);
    for (let k = 0; k < 3; k++) {
      const tor = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.1, 8, 20), gold);
      tor.position.set(x - 1.4 + k * 1.4, 3.5, -9); tor.rotation.x = -1.1; tor.castShadow = true;
      g.add(tor);
    }
    const spot = new THREE.PointLight('#fff1c4', 12, 8, 1.6); spot.position.set(x, 7, -8); g.add(spot);
  }
  // Kleiderständer mit Designer-Outfits
  for (const s of [-1, 1]) {
    const rack = new THREE.Group();
    rack.add(block(0.15, 5.5, 0.15, null, { x: -3.5, y: 2.75, r: 0, material: gold }));
    rack.add(block(0.15, 5.5, 0.15, null, { x: 3.5, y: 2.75, r: 0, material: gold }));
    rack.add(block(7.2, 0.15, 0.15, null, { y: 5.4, r: 0, material: gold }));
    ['#111111', '#c9a227', '#7b1e2b', '#ffffff', '#3a0ca3', '#ff006e'].forEach((c, k) => rack.add(block(0.9, 2.6, 0.5, c, { x: -2.8 + k * 1.1, y: 3.9, r: 0.1 })));
    rack.position.set(s * 18, 0, 6); rack.rotation.y = -s * Math.PI / 2;
    g.add(rack);
    // Spiegel
    g.add(block(0.2, 9, 5, null, { x: s * 19.7, y: 5, z: -3, r: 0, material: mat('#dfe7ef', { metalness: 1, roughness: 0.03 }) }));
  }
  // Sportwagen auf Drehbühne
  g.add(cylinder(4.6, 4.8, 0.4, '#111111', { y: 0.2, z: 1, x: 11, seg: 40 }));
  g.add(cylinder(4.7, 4.7, 0.06, null, { y: 0.42, z: 1, x: 11, seg: 40, material: mat('#c9a227', { metalness: 0.8, roughness: 0.35 }) }));
  // Regal mit Schuhen und Taschen an der Rückwand
  const rs = rng('shelf');
  for (let row = 0; row < 3; row++) for (let k = 0; k < 14; k++) {
    if (Math.abs(-13 + k * 2) < 7.5 && row > 0) continue; // Schild frei lassen
    g.add(block(1.1, 0.6 + rs() * 0.5, 0.8, rs.pick(['#111111', '#ffffff', '#c9a227', '#ff006e', '#3a0ca3', '#7b1e2b']), { x: -13 + k * 2, y: 1.6 + row * 2.4, z: -14.2, r: 0.12 }));
  }
  for (let row = 0; row < 3; row++) g.add(block(32, 0.2, 1.4, '#1b1b1f', { y: 1.2 + row * 2.4, z: -14.2, r: 0.02 }));
  for (let k = 0; k < 6; k++) { const l = new THREE.SpotLight('#ffffff', 60, 30, 0.35, 0.6, 1.2); l.position.set(-15 + k * 6, H - 1, -2); l.target.position.set(-15 + k * 6, 0, -6); g.add(l, l.target); }
  mergeStatic(g);
  return { group: g, size: 28, interior: true, anchors: { car_stage: [11, 0.45, 1] } };
}

// ---------------- Villa: Dach mit Blick über die Stadt ----------------
export function mansionRoof({ night = false } = {}) {
  const g = new THREE.Group();
  // die Stadt liegt 26 Einheiten tiefer
  const town = mainStreet({ night, seed: 'roofview' });
  town.group.position.set(0, -26, -40);
  g.add(town.group);
  const marble = patternMat('marble', '#f3efe8', [5, 4], { roughness: 0.25, bumpScale: 0.3 });
  g.add(block(34, 1, 26, null, { y: -0.5, z: -2, r: 0.05, material: marble }));
  g.add(block(34.6, 26, 26.6, '#fbf8f1', { y: -13.5, z: -2, r: 0.1 }));
  const gold = mat('#ffcc33', { metalness: 0.95, roughness: 0.22 });
  // Goldgeländer
  for (const [x0, z0, x1, z1] of [[-17, 11, 17, 11], [-17, -15, 17, -15], [-17, -15, -17, 11], [17, -15, 17, 11]]) {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const rail = block(len, 0.18, 0.18, null, { x: (x0 + x1) / 2, y: 1.6, z: (z0 + z1) / 2, r: 0, material: gold });
    rail.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
    g.add(rail);
    const n = Math.floor(len / 0.8);
    for (let k = 0; k <= n; k++) g.add(block(0.1, 1.6, 0.1, null, { x: x0 + (x1 - x0) * k / n, y: 0.8, z: z0 + (z1 - z0) * k / n, r: 0, material: gold }));
  }
  // Pool, Liegen, Palmen in Kübeln, Hubschrauberlandeplatz-Kreis
  g.add(block(10, 0.3, 6, '#fbf8f1', { x: -9, y: 0.15, z: -8, r: 0.05 }));
  g.add(block(9, 0.32, 5, null, { x: -9, y: 0.17, z: -8, r: 0.02, material: mat('#38bdf8', { roughness: 0.05, metalness: 0.3, emissive: '#0ea5e9', emissiveIntensity: 0.35 }) }));
  for (const x of [5, 9]) g.add(block(1.6, 0.5, 4, '#ffffff', { x, y: 0.5, z: -9, r: 0.2 }));
  for (const [x, z] of [[-15, 9], [15, 9], [-15, -13], [15, -13]]) { const p = P.palm({ seed: `rf${x}${z}` }); p.scale.setScalar(0.7); p.position.set(x, 0, z); g.add(p); }
  const hp = cylinder(4, 4, 0.06, '#222', { x: 9, y: 0.03, z: 4, seg: 40 }); g.add(hp);
  g.add(block(0.6, 0.02, 3.6, '#ffd166', { x: 7.6, y: 0.08, z: 4, r: 0 }), block(0.6, 0.02, 3.6, '#ffd166', { x: 10.4, y: 0.08, z: 4, r: 0 }), block(2.2, 0.02, 0.6, '#ffd166', { x: 9, y: 0.08, z: 4, r: 0 }));
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(10, 2.4), new THREE.MeshStandardMaterial({ map: signTexture('MAX', { bg: '#fbf8f1', fg: '#c9971a', border: '#c9971a' }) }));
  sign.position.set(0, -4, 11.35);
  g.add(sign);
  const roofUpdate = town.update;
  return { group: g, size: 40, fogSize: 90, update: roofUpdate };
}
