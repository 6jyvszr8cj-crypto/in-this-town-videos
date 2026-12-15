// Hotel-Baukasten: Luxushotel bei Nacht (außen), Lobby mit Rezeption und Aufzug, langer Flur mit Zimmertüren,
// Zimmer 23 mit Fernseher, das verdrehte Zimmer 100 (schwebende Möbel, rückwärts laufende Uhren, Fotowände)
// sowie Requisiten (altes Telefon, Namensschild) und die Effekte dazu.
import * as THREE from 'three';
import { block, cylinder, mat, rng, clamp, easeOut, easeInOut, lerp } from './util.js';
import * as P from './props.js';
import { patternMat } from './textures.js';
import { mergeStatic } from './town.js';
import { digitalClock, analogClock } from './midnight.js';
import { drawFace } from './character.js';

const SRGB = THREE.SRGBColorSpace;
const G = () => new THREE.Group();
const keep = (o) => { o.userData.keep = true; return o; };

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = SRGB;
  t.anisotropy = 8;
  return t;
}

const glow = (color, k = 2.4) => { const m = new THREE.MeshBasicMaterial({ color, toneMapped: false }); m.color.multiplyScalar(k); return m; };
const GOLD = () => mat('#d4a93a', { metalness: 0.9, roughness: 0.22 });
const plane = (w, h, material, { x = 0, y = 0, z = 0, ry = 0, rx = 0 } = {}) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
  m.position.set(x, y, z); m.rotation.set(rx, ry, 0); m.receiveShadow = true;
  return m;
};

// ---------------- Max-Porträts (Fotos, Fernseher) ----------------
const HAIR_BY_AGE = ['#2b1b10', '#4a3a30', '#8f8a86', '#e4e2de'];
const portraitCache = new Map();

/** Gemaltes Porträt der Klötzchenfigur Max. age 0..3 (jung → alt), uniform = Manager-Uniform. */
export function maxPortrait({ age = 0, uniform = false, face = 'neutral', bg = 'hotel', seed = 0 } = {}) {
  const key = `${age}|${uniform}|${face}|${bg}|${seed}`;
  if (portraitCache.has(key)) return portraitCache.get(key);
  const tex = canvasTex(256, 320, (g, W, H) => {
    const r = rng(`portrait${seed}`);
    // Hintergrund: Hotel bei Nacht
    const sky = g.createLinearGradient(0, 0, 0, H);
    if (bg === 'tv') { sky.addColorStop(0, '#2a2f4a'); sky.addColorStop(1, '#151826'); }
    else { sky.addColorStop(0, '#0c1236'); sky.addColorStop(1, '#2b2350'); }
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    if (bg !== 'tv') {
      g.fillStyle = '#1a1530'; g.fillRect(40, 30, 176, H);
      for (let y = 42; y < H; y += 18) for (let x = 50; x < 206; x += 16) { g.fillStyle = r() < 0.6 ? '#ffcf6b' : '#2b2546'; g.fillRect(x, y, 9, 11); }
      g.fillStyle = '#d4a93a'; g.font = 'bold 20px Inter, Arial, sans-serif'; g.textAlign = 'center'; g.fillText('GRAND HOTEL', W / 2, 24);
    } else { // Zimmer 23 im Fernseher: Bett und Fenster hinter Max
      g.fillStyle = '#3a2f4f'; g.fillRect(16, 40, 90, 110);
      g.fillStyle = '#f1f1f1'; g.fillRect(150, 200, 106, 60);
      g.fillStyle = '#7a1f2b'; g.fillRect(150, 230, 106, 40);
    }
    // Körper
    const jacket = uniform ? '#7a1f2b' : '#151515';
    g.fillStyle = jacket; g.fillRect(36, 228, 184, 92);
    if (uniform) {
      g.fillStyle = '#ffffff'; g.fillRect(108, 228, 40, 92);
      g.fillStyle = '#3a0d12'; g.fillRect(120, 232, 16, 80);
      g.fillStyle = '#d4a93a'; g.fillRect(160, 252, 44, 16);
      for (const y of [262, 290]) { g.beginPath(); g.arc(100, y, 4, 0, 7); g.fill(); g.beginPath(); g.arc(156, y, 4, 0, 7); g.fill(); }
      g.fillStyle = '#5c1520'; g.fillRect(36, 228, 184, 8);
    } else {
      g.fillStyle = '#f1f1f1'; g.fillRect(98, 228, 60, 92);
      g.strokeStyle = '#dfe5ec'; g.lineWidth = 6;
      g.beginPath(); g.arc(128, 222, 40, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
      g.fillStyle = '#dfe5ec'; g.fillRect(118, 258, 20, 18);
    }
    // Kopf
    const skin = age >= 2 ? '#e3b57c' : '#eac086';
    g.fillStyle = skin; g.fillRect(108, 206, 40, 26);
    const hx = 66, hy = 88, hs = 124;
    g.fillStyle = skin;
    g.beginPath(); g.roundRect ? g.roundRect(hx, hy, hs, hs, 16) : g.rect(hx, hy, hs, hs); g.fill();
    g.drawImage(drawFace(face, false).image, hx + 2, hy + 6, hs - 4, hs - 4);
    // Falten und Bart je nach Alter
    g.strokeStyle = 'rgba(80,45,20,0.45)'; g.lineWidth = 3;
    if (age >= 1) { g.beginPath(); g.moveTo(92, 104); g.lineTo(164, 104); g.stroke(); }
    if (age >= 2) {
      g.beginPath(); g.moveTo(96, 112); g.lineTo(160, 112); g.stroke();
      for (const x of [86, 170]) { g.beginPath(); g.moveTo(x - 12, 160); g.lineTo(x + 6, 166); g.stroke(); }
    }
    if (age >= 3) { g.fillStyle = '#e4e2de'; g.fillRect(100, 186, 56, 12); g.fillRect(96, 196, 64, 18); }
    // Haare: Klötzchen-Strähnen (im Alter lichter)
    g.fillStyle = HAIR_BY_AGE[age];
    const top = age >= 3 ? 10 : 0;
    g.fillRect(hx - 4, hy - 14 + top, hs + 8, 30 - top);
    const tufts = age >= 3 ? 3 : 6;
    for (let i = 0; i < tufts; i++) g.fillRect(hx + 4 + i * (hs - 20) / (tufts - 1) - 6, hy - 26 + top + (i % 2) * 6, 26, 22);
    if (age < 3) { g.fillRect(hx - 6, hy - 4, 14, 40); g.fillRect(hx + hs - 8, hy - 4, 14, 40); }
    // Alterung des Fotos
    if (age >= 2 || bg === 'sepia') { g.fillStyle = `rgba(150,110,40,${0.12 + age * 0.05})`; g.fillRect(0, 0, W, H); }
    if (bg === 'tv') { // Fernseh-Zeilen
      g.fillStyle = 'rgba(0,0,0,0.18)';
      for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 2);
    }
  });
  portraitCache.set(key, tex);
  return tex;
}

/** Bilderrahmen mit Foto (Vorderseite +z). */
function framedPhoto(tex, { w = 2.4, h = 3.0, frame = '#b8892c', depth = 0.18 } = {}) {
  const g = G();
  const fm = mat(frame, { metalness: 0.75, roughness: 0.3 });
  g.add(block(w + 0.36, h + 0.36, depth, null, { r: 0.04, material: fm, shadow: false }));
  const photoMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.12 });
  const p = plane(w, h, photoMat, { z: depth / 2 + 0.01 });
  g.add(p);
  g.userData.photo = p;
  return g;
}

// ---------------- Stadt-Kulisse ----------------
function windowTexture(seed, { cols = 10, rows = 30, lit = 0.55, warm = '#ffcf6b', wall = '#1b1d33' } = {}) {
  return canvasTex(256, 512, (g, W, H) => {
    const r = rng(seed);
    g.fillStyle = wall; g.fillRect(0, 0, W, H);
    const cw = W / cols, rh = H / rows;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const on = r() < lit;
      g.fillStyle = on ? (r() < 0.2 ? '#fff2d0' : warm) : '#0d0f1e';
      g.fillRect(x * cw + cw * 0.18, y * rh + rh * 0.2, cw * 0.64, rh * 0.6);
    }
  });
}

function tower({ w, d, h, seed, lit = 0.5, wall = '#1b1d33' }) {
  const tex = windowTexture(seed, { cols: Math.max(4, Math.round(w / 2.2)), rows: Math.max(8, Math.round(h / 3)), lit, wall });
  const side = new THREE.MeshStandardMaterial({ map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.9, roughness: 0.6 });
  const top = mat('#14152a');
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, top, top, side, side]);
  m.position.y = h / 2;
  m.castShadow = m.receiveShadow = true;
  return m;
}

// ---------------- Hotel außen ----------------
export function hotelExterior() {
  const g = G();
  const r = rng('hotel-ext');
  const slab = patternMat('slabs', '#6d6a75', [30, 30], { roughness: 0.35 });
  const ground = plane(600, 600, slab, { rx: -Math.PI / 2 }); g.add(ground);
  g.add(plane(600, 22, patternMat('asphalt', '#2b2c33', [40, 2], { roughness: 0.5 }), { rx: -Math.PI / 2, y: 0.02, z: 40 }));
  for (let x = -280; x < 280; x += 8) g.add(block(3.5, 0.04, 0.35, '#e8e8e8', { x, y: 0.05, z: 40, r: 0, shadow: false }));

  // Hauptturm + Flügel
  const main = tower({ w: 44, d: 26, h: 96, seed: 'hotel-main', lit: 0.62, wall: '#241a2c' });
  main.position.z = -26; g.add(main);
  for (const s of [-1, 1]) { const wing = tower({ w: 22, d: 22, h: 40, seed: `wing${s}`, lit: 0.6, wall: '#241a2c' }); wing.position.set(s * 33, 20, -22); g.add(wing); }
  // goldene Kanten und Krone
  const gold = GOLD();
  for (const y of [8.5, 40.5, 96.2]) g.add(block(44.6, 0.7, 26.6, null, { y, z: -26, r: 0.05, material: gold }));
  for (const s of [-1, 1]) for (const zz of [-13, 13]) g.add(block(0.8, 96, 0.8, null, { x: s * 22, y: 48, z: -26 + zz, r: 0, material: gold }));
  g.add(block(30, 6, 18, '#241a2c', { y: 99, z: -26, r: 0.2 }));
  g.add(block(20, 4, 12, null, { y: 104, z: -26, r: 0.2, material: glow('#ffd27a', 1.4) }));
  g.add(cylinder(0.4, 0.4, 14, '#c9c9c9', { y: 113, z: -26 }));
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.8, 12, 8), glow('#ff3b3b', 3)); beacon.position.set(0, 120.5, -26); g.add(keep(beacon));
  // Leuchtschild
  const signTex = canvasTex(1024, 200, (c, W, H) => {
    c.fillStyle = '#0b0b12'; c.fillRect(0, 0, W, H);
    c.font = 'bold 140px "Playfair Display", Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.shadowColor = '#ffcf6b'; c.shadowBlur = 30; c.fillStyle = '#ffd27a'; c.fillText('GRAND HOTEL', W / 2, H / 2 + 6);
  });
  const sign = plane(30, 5.8, new THREE.MeshBasicMaterial({ map: signTex, toneMapped: false }), { y: 90, z: -12.9 });
  sign.material.color.setScalar(1.6); g.add(sign);

  // Eingang: Vordach, Säulen, Drehtür, roter Teppich
  g.add(block(20, 0.8, 9, '#1a1420', { y: 8.2, z: -8.6, r: 0.1 }));
  g.add(block(20.4, 0.3, 9.4, null, { y: 8.7, z: -8.6, r: 0.05, material: gold }));
  for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), glow('#fff1c9', 3)); b.position.set(-8 + i * 2, 7.7, -4.6); g.add(b); }
  for (const s of [-1, 1]) g.add(cylinder(0.45, 0.45, 8, null, { x: s * 9, y: 4, z: -4.6, material: gold }));
  const canopyLight = new THREE.PointLight('#ffd9a0', 90, 30, 1.6); canopyLight.position.set(0, 7, -6); g.add(canopyLight);
  const glass = new THREE.MeshStandardMaterial({ color: '#9fc4d8', transparent: true, opacity: 0.35, roughness: 0.05, metalness: 0.6 });
  g.add(block(12, 7.4, 0.3, null, { y: 3.7, z: -12.95, r: 0, material: glass }));
  g.add(block(12.4, 0.4, 0.5, null, { y: 7.5, z: -12.9, r: 0, material: gold }));
  const lobbyGlow = plane(11.6, 7, glow('#ffcf8a', 0.9), { y: 3.6, z: -13.2 }); g.add(lobbyGlow);
  const door = G(); door.position.set(0, 0, -11.4); g.add(keep(door));
  for (let i = 0; i < 4; i++) { const p = block(0.12, 6.6, 3.6, null, { y: 3.4, r: 0, material: glass }); p.rotation.y = (i * Math.PI) / 4; door.add(p); }
  door.add(cylinder(3.7, 3.7, 0.3, null, { y: 6.9, material: gold }));
  g.userData.revolving = door;
  g.add(block(6, 0.06, 26, '#8b1424', { y: 0.06, z: 1, r: 0, shadow: false }));
  for (const s of [-1, 1]) g.add(block(0.25, 0.08, 26, null, { x: s * 3.1, y: 0.07, z: 1, r: 0, material: gold, shadow: false }));
  // Formschnitt-Bäumchen und Laternen
  for (const s of [-1, 1]) for (const z of [-2, 6, 14]) {
    const t = G(); t.position.set(s * 6, 0, z);
    t.add(block(1.6, 1.4, 1.6, '#d9d2c3', { y: 0.7, r: 0.1 }));
    { const ball = new THREE.Mesh(new THREE.SphereGeometry(1.2, 14, 10), mat('#2f6b3a', { roughness: 0.9 })); ball.position.y = 2.6; ball.castShadow = true; t.add(ball); }
    g.add(t);
    const lp = P.lampPost({ night: true }); lp.position.set(s * 11, 0, z + 2); g.add(keep(lp));
  }
  const fountain = P.fountain(); fountain.position.set(0, 0, 24); fountain.scale.setScalar(1.3); g.add(fountain);
  // Autos auf der Straße + Taxi vor dem Eingang
  for (let i = 0; i < 10; i++) { const c = P.car({ color: r.pick(['#111', '#e9c46a', '#e63946', '#f1f1f1', '#264653']) }); c.position.set(-140 + i * 30 + r.range(-6, 6), 0, i % 2 ? 37 : 43); c.rotation.y = i % 2 ? Math.PI : 0; g.add(c); }
  const taxi = P.car({ color: '#ffcc00' }); taxi.position.set(-9, 0, 30); g.add(taxi);
  // Umgebende Stadt
  for (let i = 0; i < 46; i++) {
    const side = i % 2 ? 1 : -1;
    const x = side * r.range(52, 190), z = r.range(-230, 60);
    if (Math.abs(x) < 60 && z > -60) continue;
    const t = tower({ w: r.range(14, 30), d: r.range(14, 30), h: r.range(30, 110), seed: `city${i}`, lit: r.range(0.3, 0.6) });
    t.position.x = x; t.position.z = z; g.add(t);
  }
  for (let i = 0; i < 20; i++) { const t = tower({ w: r.range(16, 30), d: 20, h: r.range(40, 130), seed: `back${i}`, lit: 0.45 }); t.position.set(-200 + i * 21, 0, -120 - r.range(0, 80)); g.add(t); }
  const moon = new THREE.Mesh(new THREE.SphereGeometry(9, 24, 16), glow('#f4f1de', 1.3)); moon.position.set(-120, 170, -330); g.add(moon);
  mergeStatic(g);
  const update = (t) => { door.rotation.y = t * 0.6; beacon.visible = Math.floor(t * 1.2) % 2 === 0; };
  return { group: g, size: 60, fogSize: 120, update, anchors: { entrance: [0, 0, -6], carpet: [0, 0, 6], street: [0, 0, 30] } };
}

// ---------------- Lobby (auch als verdrehtes Zimmer 100) ----------------
function lobbyBase({ room100 = false } = {}) {
  const g = G();
  const r = rng(room100 ? 'room100' : 'lobby');
  const W = 44, BACK = -15, FRONT = 18, H = 16;
  const marble = patternMat('marble', room100 ? '#cfd6d4' : '#efe6d8', [6, 5], { roughness: 0.12 });
  g.add(plane(W, FRONT - BACK, marble, { rx: -Math.PI / 2, z: (FRONT + BACK) / 2 }));
  g.add(plane(16, 22, patternMat('carpet', room100 ? '#3b2a4f' : '#7a1f2b', [3, 4], { roughness: 1 }), { rx: -Math.PI / 2, y: 0.03, z: 5 }));
  const wallM = patternMat('plaster', room100 ? '#2d3340' : '#4a1c26', [6, 2], { roughness: 0.8 });
  const wood = mat('#3b2416', { roughness: 0.45 });
  const gold = GOLD();
  // Rückwand mit Aufzugsöffnung (x 8..12, Höhe 9)
  const EX = 10, EW = 5, EH = 9;
  const wall = (w, h, x, y, z) => g.add(block(w, h, 0.6, null, { x, y, z, r: 0, material: wallM }));
  wall(EX - EW / 2 + W / 2, H, (-W / 2 + EX - EW / 2) / 2, H / 2, BACK);
  wall(W / 2 - EX - EW / 2, H, (W / 2 + EX + EW / 2) / 2, H / 2, BACK);
  wall(EW, H - EH, EX, EH + (H - EH) / 2, BACK);
  for (const s of [-1, 1]) g.add(block(0.6, H, FRONT - BACK, null, { x: s * W / 2, y: H / 2, z: (FRONT + BACK) / 2, r: 0, material: wallM }));
  g.add(plane(W, FRONT - BACK, mat(room100 ? '#1a1d26' : '#2a1218', { roughness: 0.9 }), { rx: Math.PI / 2, y: H, z: (FRONT + BACK) / 2 }));
  // Holzvertäfelung + Goldleisten
  g.add(block(W, 3, 0.3, null, { y: 1.5, z: BACK + 0.4, r: 0, material: wood }));
  for (const s of [-1, 1]) g.add(block(0.3, 3, FRONT - BACK, null, { x: s * (W / 2 - 0.4), y: 1.5, z: (FRONT + BACK) / 2, r: 0, material: wood }));
  for (const y of [3.1, H - 0.4]) {
    g.add(block(W, 0.2, 0.4, null, { y, z: BACK + 0.45, r: 0, material: gold }));
    for (const s of [-1, 1]) g.add(block(0.4, 0.2, FRONT - BACK, null, { x: s * (W / 2 - 0.45), y, z: (FRONT + BACK) / 2, r: 0, material: gold }));
  }
  // Säulen
  for (const s of room100 ? [1] : [-1, 1]) for (const z of [-4, 8]) {
    g.add(cylinder(0.9, 0.9, H, null, { x: s * 15, y: H / 2, z, material: mat('#f2ede4', { roughness: 0.2 }) }));
    g.add(block(2.2, 0.6, 2.2, null, { x: s * 15, y: 0.3, z, material: gold }));
    g.add(block(2.2, 0.6, 2.2, null, { x: s * 15, y: H - 0.3, z, material: gold }));
  }
  // Rezeption
  const DESK_Z = -6, DESK_X = -4;
  g.add(block(14, 3.2, 2.6, null, { x: DESK_X, y: 1.6, z: DESK_Z, r: 0.08, material: wood }));
  g.add(block(14.6, 0.3, 3.0, null, { x: DESK_X, y: 3.35, z: DESK_Z, r: 0.05, material: mat('#f1ece2', { roughness: 0.12 }) }));
  g.add(block(14.2, 0.18, 0.1, null, { x: DESK_X, y: 2.9, z: DESK_Z + 1.32, r: 0, material: gold }));
  for (let i = 0; i < 5; i++) g.add(block(2.2, 2.0, 0.08, null, { x: DESK_X - 5.6 + i * 2.8, y: 1.5, z: DESK_Z + 1.32, r: 0.04, material: mat('#4a2c1a', { roughness: 0.4 }) }));
  const logo = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#d4a93a'; c.font = 'bold 150px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('GH', w / 2, h / 2 + 8); });
  g.add(plane(1.6, 1.6, new THREE.MeshStandardMaterial({ map: logo, transparent: true, metalness: 0.6, roughness: 0.3 }), { x: DESK_X, y: 1.6, z: DESK_Z + 1.38 }));
  if (!room100) {
    // Monitor, Klingel, Lampe, Blumen
    const mon = G(); mon.position.set(DESK_X + 3.5, 3.5, DESK_Z - 0.4);
    mon.add(block(0.4, 0.6, 0.4, '#222', { y: 0.3 })); mon.add(block(2.0, 1.3, 0.12, '#111', { y: 1.2 }));
    const scr = plane(1.85, 1.15, glow('#7fd3ff', 0.9), { y: 1.2, z: -0.07, ry: Math.PI }); mon.add(scr); g.add(mon);
    const bell = G(); bell.position.set(DESK_X - 1.5, 3.5, DESK_Z + 0.6);
    bell.add(cylinder(0.32, 0.32, 0.06, null, { material: gold })); const dome = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), gold); bell.add(dome); g.add(bell);
    const lamp = G(); lamp.position.set(DESK_X - 5.5, 3.5, DESK_Z - 0.3);
    lamp.add(cylinder(0.08, 0.3, 1.6, null, { y: 0.8, material: gold })); lamp.add(cylinder(0.35, 0.7, 0.8, null, { y: 1.9, material: glow('#ffe1a8', 1.1) })); g.add(lamp);
    const vase = G(); vase.position.set(DESK_X + 5.6, 3.5, DESK_Z + 0.4);
    vase.add(cylinder(0.25, 0.35, 0.9, '#f1f1f1', { y: 0.45 }));
    for (let i = 0; i < 6; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), mat(r.pick(['#e63946', '#ffb4c2', '#ffffff']))); f.position.set(r.range(-0.4, 0.4), 1.2 + r.range(0, 0.4), r.range(-0.3, 0.3)); vase.add(f); }
    g.add(vase);
  }
  // Schlüsselbrett hinter der Rezeption
  const rack = G(); rack.position.set(DESK_X, 6.6, BACK + 0.4);
  rack.add(block(9, 4.2, 0.3, null, { r: 0.05, material: wood }));
  for (let row = 0; row < 4; row++) for (let col = 0; col < 10; col++) {
    const x = -3.9 + col * 0.87, y = 1.5 - row * 1.0;
    rack.add(block(0.7, 0.8, 0.12, '#2a170d', { x, y, z: 0.18, r: 0.02 }));
    if (r() < 0.75) rack.add(block(0.14, 0.5, 0.06, null, { x, y: y - 0.1, z: 0.28, r: 0.02, material: gold }));
  }
  g.add(rack);
  // Hotelname + Uhren
  const nameTex = canvasTex(1024, 180, (c, w, h) => { c.font = 'bold 120px "Playfair Display", Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#e0b64a'; c.shadowColor = '#000'; c.shadowBlur = 8; c.fillText('GRAND HOTEL', w / 2, h / 2 + 6); });
  g.add(plane(12, 2.1, new THREE.MeshStandardMaterial({ map: nameTex, transparent: true, metalness: 0.7, roughness: 0.25, emissive: '#5a3d00', emissiveMap: nameTex, emissiveIntensity: 0.6 }), { x: DESK_X, y: 11.2, z: BACK + 0.35 }));
  const clocks = [];
  for (const [i, city] of ['LONDON', 'NEW YORK', 'TOKYO'].entries()) {
    const c = analogClock({ radius: 1.0, glow: false }); c.position.set(DESK_X - 4 + i * 4, room100 ? 7 : 13.9, BACK + 0.5); if (!room100) c.scale.setScalar(0.8); g.add(c);
    clocks.push(c.userData.clock);
    if (!room100) { const lbl = canvasTex(256, 64, (cc, w, h) => { cc.fillStyle = '#e0b64a'; cc.font = 'bold 40px Inter, Arial'; cc.textAlign = 'center'; cc.fillText(city, w / 2, 44); }); g.add(plane(1.8, 0.45, new THREE.MeshBasicMaterial({ map: lbl, transparent: true }), { x: DESK_X - 4 + i * 4, y: 12.7, z: BACK + 0.45 })); }
  }
  // Aufzug: Rahmen, Türen, Kabine, Anzeige
  g.add(block(EW + 1.2, 0.6, 0.8, null, { x: EX, y: EH + 0.3, z: BACK + 0.2, r: 0.04, material: gold }));
  for (const s of [-1, 1]) g.add(block(0.6, EH, 0.8, null, { x: EX + s * (EW / 2 + 0.3), y: EH / 2, z: BACK + 0.2, r: 0.04, material: gold }));
  const steel = mat('#b9b2a4', { metalness: 0.95, roughness: 0.22 });
  const doors = [-1, 1].map((s) => {
    const d = block(EW / 2, EH, 0.18, null, { x: EX + s * EW / 4, y: EH / 2, z: BACK, r: 0.01, material: steel });
    d.add(block(0.04, EH * 0.96, 0.05, '#6b6355', { x: -s * (EW / 4 - 0.03), z: 0.1, r: 0 }));
    g.add(keep(d));
    return d;
  });
  const cab = G(); cab.position.set(EX, 0, BACK - 3.2);
  const cabWall = mat('#6b4a2e', { roughness: 0.35 });
  cab.add(block(EW + 0.4, 0.3, 6, null, { y: 0.15, material: mat('#2a2a2a') }));
  cab.add(block(EW + 0.4, 0.3, 6, null, { y: EH + 0.15, material: cabWall }));
  for (const s of [-1, 1]) cab.add(block(0.3, EH, 6, null, { x: s * (EW / 2 + 0.2), y: EH / 2, material: cabWall }));
  cab.add(block(EW + 0.4, EH, 0.3, null, { y: EH / 2, z: -3, material: mat('#7d7468', { metalness: 0.9, roughness: 0.3 }) }));
  cab.add(block(EW - 0.4, 0.2, 0.2, null, { y: 3.4, z: -2.7, material: gold }));
  cab.add(plane(EW - 1, 4.4, glow(room100 ? '#7fffd4' : '#fff1c9', 0.85), { y: EH - 0.02, rx: Math.PI / 2 }));
  const cabLight = new THREE.PointLight(room100 ? '#7fffd4' : '#ffd9a0', 14, 14, 1.5); cabLight.position.set(0, EH - 1.5, 0); cab.add(cabLight);
  g.add(cab);
  const disp = digitalClock({ w: 3.2, h: 0.95, text: '1', stand: false, color: '#ff3b2f' });
  disp.position.set(EX, EH + 1.4, BACK + 0.62); g.add(disp);
  disp.userData.clock.kind = 'elevator';
  g.add(block(3.6, 1.25, 0.2, '#111', { x: EX, y: EH + 1.4, z: BACK + 0.5, r: 0.06 }));
  const panel = G(); panel.position.set(EX + EW / 2 + 1.3, 4.6, BACK + 0.4);
  panel.add(block(0.8, 1.6, 0.12, null, { r: 0.04, material: gold }));
  for (const y of [0.35, -0.35]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), glow('#ffd27a', 1.8)); b.position.set(0, y, 0.1); panel.add(b); }
  g.add(panel);
  // Kronleuchter
  for (const [x, z] of [[-8, 2], [8, 2], [0, 10]]) {
    const ch = G(); ch.position.set(x, H - 3.2, z);
    ch.add(cylinder(0.08, 0.08, 2.2, null, { y: 2.1, material: gold }));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.8, 0.1, 8, 28), gold); ring.rotation.x = Math.PI / 2; ch.add(ring);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.08, 8, 20), gold); ring2.rotation.x = Math.PI / 2; ring2.position.y = 0.7; ch.add(ring2);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; const b = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), glow(room100 ? '#9ffcff' : '#fff1c9', 2.6)); b.position.set(Math.cos(a) * 1.8, 0.25, Math.sin(a) * 1.8); ch.add(b); }
    for (let i = 0; i < 16; i++) { const a = r() * Math.PI * 2; const cr = new THREE.Mesh(new THREE.OctahedronGeometry(0.12), mat('#ffffff', { metalness: 0.2, roughness: 0.05, transparent: true, opacity: 0.8 })); cr.position.set(Math.cos(a) * r.range(0.4, 1.7), -r.range(0.2, 1.4), Math.sin(a) * r.range(0.4, 1.7)); ch.add(cr); }
    const pl = new THREE.PointLight(room100 ? '#8ffcff' : '#ffd9a0', room100 ? 55 : 120, 30, 1.4); pl.position.y = -0.5; ch.add(pl);
    g.add(ch);
    if (room100) { ch.rotation.z = Math.PI; ch.position.y = 2.4; } // Kronleuchter steht auf dem Boden
  }
  // Wandleuchten
  for (const s of [-1, 1]) for (const z of [-8, 4, 14]) {
    const sc = G(); sc.position.set(s * (W / 2 - 0.4), 7, z); sc.rotation.y = -s * Math.PI / 2;
    sc.add(block(0.5, 1.0, 0.2, null, { r: 0.05, material: gold }));
    sc.add(cylinder(0.25, 0.35, 0.6, null, { y: 0.7, z: 0.4, material: glow('#ffe1a8', 1.6) }));
    g.add(sc);
  }
  return { g, r, W, BACK, FRONT, H, EX, EW, EH, doors, disp, clocks, cab, cabLight, DESK_X, DESK_Z, wood, gold };
}

/** Aufzug-Steuerung: Türen 0 = zu, 1 = offen. */
function elevatorCtl(L) {
  return {
    set(k) {
      L.doors.forEach((d, i) => { const s = i === 0 ? -1 : 1; d.position.x = L.EX + s * (L.EW / 4 + k * (L.EW / 2 + 0.05)); });
    },
    light(i) { L.cabLight.intensity = i; },
  };
}

export function hotelLobby() {
  const L = lobbyBase();
  const g = L.g;
  // Sitzgruppe, Pflanzen, Gepäckwagen
  for (const [x, z, ry] of [[-15, 5, Math.PI / 2], [-15, 12, Math.PI / 2]]) { const s = P.sofa({ color: '#6b1d2a' }); s.position.set(x, 0, z); s.rotation.y = ry; g.add(s); }
  const ct = P.table({ w: 3, d: 2, color: '#3b2416' }); ct.scale.set(1, 0.5, 1); ct.position.set(-11, 0, 8.5); g.add(ct);
  for (const [x, z] of [[-19, -12], [19, -12], [-19, 16], [19, 16]]) { const p = P.plant(); p.position.set(x, 0, z); p.scale.setScalar(1.6); g.add(p); }
  const cart = G(); cart.position.set(16, 0, 3);
  cart.add(block(4.4, 0.3, 2.4, null, { y: 0.8, material: L.gold }));
  for (const s of [-1, 1]) cart.add(cylinder(0.09, 0.09, 6, null, { x: s * 2, y: 3.8, material: L.gold }));
  { const bar = cylinder(0.09, 0.09, 4.1, null, { y: 6.8, material: L.gold }); bar.rotation.z = Math.PI / 2; cart.add(bar); }
  for (const [w, h, c, y] of [[3.2, 1.6, '#3a5a8c', 1.8], [2.4, 1.3, '#8c3a3a', 3.2], [1.8, 1.0, '#c49a6c', 4.4]]) cart.add(block(w, h, 1.4, c, { y, r: 0.15 }));
  g.add(cart);
  mergeStatic(g);
  const elevator = elevatorCtl(L);
  elevator.set(0);
  return {
    group: g, size: 30, interior: true, mood: 'dark', elevator, clocks: [L.disp.userData.clock, ...L.clocks],
    anchors: { lobby: [0, 0, 4], entrance: [0, 0, 14], desk_front: [L.DESK_X, 0, L.DESK_Z + 3.2], behind_desk: [L.DESK_X, 0, L.DESK_Z - 3.0], desk_top: [L.DESK_X, 3.52, L.DESK_Z + 0.3], elevator: [L.EX, 0, L.BACK + 3.5], elevator_inside: [L.EX, 0, L.BACK - 3.6] },
  };
}

// Zimmer 100: Kopie der Lobby, alles verkehrt herum, Uhren rückwärts, Hunderte Fotos
export function room100() {
  const L = lobbyBase({ room100: true });
  const g = L.g, r = L.r;
  const floaters = [];
  const addFloat = (obj, x, y, z, spin) => { obj.position.set(x, y, z); obj.rotation.z = Math.PI; obj.rotation.y = r.range(0, 6); g.add(keep(obj)); floaters.push({ obj, y, spin, ph: r.range(0, 6) }); };
  addFloat(P.sofa({ color: '#6b1d2a' }), -9, 12.5, 10, 0.05);
  addFloat(P.sofa({ color: '#6b1d2a' }), 11, 13, 10, -0.04);
  addFloat(P.chair({ color: '#3b2416' }), 9, 13.5, -4, 0.08);
  addFloat(P.chair({ color: '#3b2416' }), -3, 14, 13, -0.07);
  addFloat(P.plant(), 15, 11, 2, 0.06);
  addFloat(P.plant(), -2, 13.5, -6, -0.05);
  addFloat(P.table({ w: 3, d: 2, color: '#3b2416' }), 4, 14.5, 12, 0.03);
  for (let i = 0; i < 4; i++) { const s = block(1.8, 1.2, 1.0, r.pick(['#3a5a8c', '#8c3a3a', '#c49a6c']), { r: 0.15 }); const w = G(); w.add(s); addFloat(w, r.range(-10, 14), r.range(11, 14), r.range(-4, 14), r.range(-0.2, 0.2)); }
  for (const [x, z, c, i] of [[0, 4, '#8ffcff', 80], [-12, 1, '#fff1c9', 45], [8, 12, '#b9a2ff', 70]]) { const l = new THREE.PointLight(c, i, 40, 1.3); l.position.set(x, 11, z); g.add(l); }
  // Hunderte Fotos an den Seitenwänden und der Rückwand
  const photos = [];
  const variants = [0, 1, 2, 3];
  const addPhoto = (x, y, z, ry, w, h, age, seed) => {
    const f = framedPhoto(maxPortrait({ age, seed }), { w, h, frame: r.pick(['#b8892c', '#6b4423', '#2b2b2b', '#c9c9c9']) });
    f.position.set(x, y, z); f.rotation.y = ry; f.rotation.z = r.range(-0.06, 0.06);
    g.add(keep(f));
    photos.push({ mesh: f.userData.photo, age, seed });
    return f;
  };
  let k = 0;
  for (const s of [-1, 1]) for (let z = -13; z < 17; z += 2.1) for (let y = 3.8; y < 15; y += 2.6) {
    if (s < 0 && y < 9 && z > -5 && z < 8) continue; // Platz für die großen Fotos
    const w = r.range(1.3, 1.7), h = w * 1.25;
    addPhoto(s * (L.W / 2 - 0.45), y + r.range(-0.3, 0.3), z + r.range(-0.2, 0.2), -s * Math.PI / 2, w, h, r.pick(variants), k++ % 6);
  }
  for (let x = -21; x < 21; x += 2.1) for (let y = 9.4; y < 15.4; y += 2.5) {
    if (Math.abs(x - L.EX) < 3.6 || (Math.abs(x - L.DESK_X) < 6.5 && y < 12.6)) continue;
    addPhoto(x, y, L.BACK + 0.45, 0, 1.5, 1.85, r.pick(variants), k++ % 6);
  }
  // die zwei großen Fotos: Max älter, Max noch älter
  const big1 = addPhoto(-L.W / 2 + 0.5, 6.0, 4.0, Math.PI / 2, 3.2, 4.0, 1, 7);
  const big2 = addPhoto(-L.W / 2 + 0.5, 6.0, -2.6, Math.PI / 2, 3.2, 4.0, 3, 8);
  // Beistelltisch mit altem Telefon steht in der Mitte (Requisit "telephone" wird darauf gestellt)
  const side = P.table({ w: 2.6, d: 2.0, color: '#3b2416' }); side.position.set(2, 0, 4); g.add(side);
  mergeStatic(g);
  const elevator = elevatorCtl(L); elevator.set(0); elevator.light(12);
  // Rückwärts laufende Uhren
  const bigClock = analogClock({ radius: 2.2, glow: true }); bigClock.position.set(L.DESK_X, 12.4, L.BACK + 0.55); g.add(bigClock);
  const allClocks = [...L.clocks, bigClock.userData.clock];
  const state = { uniform: false, red: 0 };
  const update = (t) => {
    for (const f of floaters) { f.obj.position.y = f.y + Math.sin(t * 0.9 + f.ph) * 0.35; f.obj.rotation.y += f.spin * 0.033; }
    allClocks.forEach((c, i) => {
      const m = ((720 - Math.floor(t * (30 + i * 12))) % 720 + 720) % 720; // rückwärts, unterschiedlich schnell
      c.set(`${Math.floor(m / 60) || 12}:${String(m % 60).padStart(2, '0')}`);
    });
    for (const p of photos) {
      const want = maxPortrait({ age: p.age, seed: p.seed, uniform: state.uniform });
      if (p.mesh.material.map !== want) { p.mesh.material.map = want; p.mesh.material.emissiveMap = want; p.mesh.material.needsUpdate = true; }
    }
    state.uniform = false; // Effekte setzen den Zustand jedes Bild neu
  };
  return {
    group: g, size: 30, interior: true, mood: 'dark', fog: ['#0b1a1f', 30, 95], update, elevator, photos: state, clocks: [L.disp.userData.clock],
    anchors: { lobby: [0, 0, 4], entrance: [0, 0, 14], photo1: [-L.W / 2 + 0.5, 6.0, 4.0], photo2: [-L.W / 2 + 0.5, 6.0, -2.6], phone_table: [2, 2.35, 4], desk_front: [L.DESK_X, 0, L.DESK_Z + 3.2] },
  };
}

// ---------------- Flur ----------------
function roomDoor(num, { dark = false } = {}) {
  const g = G();
  const frame = mat(dark ? '#1b1210' : '#2a1a10', { roughness: 0.5 });
  g.add(block(4.4, 8.4, 0.3, null, { y: 4.2, r: 0.03, material: frame }));
  g.add(plane(3.6, 7.8, num === 100 ? glow('#7fffd4', 1.3) : mat('#07060a', { roughness: 1 }), { y: 3.9, z: 0.17 })); // Öffnung hinter dem Türblatt
  const hinge = G(); hinge.position.set(-1.8, 0, 0.31); g.add(keep(hinge));
  const leaf = G(); leaf.position.x = 1.8; hinge.add(leaf);
  const woodM = mat(num === 100 ? '#1d0e0a' : '#5b3420', { roughness: 0.4 });
  leaf.add(block(3.6, 7.8, 0.22, null, { y: 3.9, r: 0.03, material: woodM }));
  for (const y of [2.2, 5.6]) leaf.add(block(2.6, 2.6, 0.06, null, { y, z: 0.13, r: 0.03, material: mat(num === 100 ? '#2b1510' : '#6e4129', { roughness: 0.45 }) }));
  const gold = GOLD();
  leaf.add(block(0.18, 0.7, 0.18, null, { x: 1.35, y: 3.8, z: 0.2, r: 0.05, material: gold }));
  leaf.add(block(0.5, 0.12, 0.3, null, { x: 1.2, y: 3.6, z: 0.32, r: 0.03, material: gold }));
  const plate = canvasTex(256, 128, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#f6d77a'); gr.addColorStop(1, '#a9791f');
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.fillStyle = '#2a1a05'; c.font = 'bold 92px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(num), w / 2, h / 2 + 6);
  });
  const pm = num === 100
    ? new THREE.MeshStandardMaterial({ map: plate, emissive: '#ffcf6b', emissiveMap: plate, emissiveIntensity: 0.8, metalness: 0.6, roughness: 0.3 })
    : new THREE.MeshStandardMaterial({ map: plate, metalness: 0.6, roughness: 0.3 });
  leaf.add(plane(1.3, 0.65, pm, { y: 6.2, z: 0.17 }));
  // Licht unter der Tür
  if (num === 100) g.add(plane(3.4, 0.08, glow('#7fffd4', 2.2), { y: 0.04, z: 0.5, rx: -Math.PI / 2 }));
  g.userData.hinge = hinge;
  return g;
}

export function hotelHallway({ dark = false } = {}) {
  const g = G();
  const HW = 12, LEN = 120, H = 11, Z0 = 12;
  const zc = Z0 - LEN / 2;
  g.add(plane(HW, LEN, mat('#1e1416', { roughness: 0.7 }), { rx: -Math.PI / 2, z: zc }));
  g.add(plane(6, LEN, patternMat('carpet', '#7a1f2b', [2, 30], { roughness: 1 }), { rx: -Math.PI / 2, y: 0.03, z: zc }));
  for (const s of [-1, 1]) g.add(block(0.2, 0.04, LEN, null, { x: s * 3.1, y: 0.05, z: zc, r: 0, material: GOLD(), shadow: false }));
  const paper = patternMat('stripes', dark ? '#231a22/#2b2029' : '#3d1f2a/#4c2a36', [30, 3], { roughness: 0.85 });
  const wood = mat('#2a1a10', { roughness: 0.5 });
  for (const s of [-1, 1]) {
    g.add(block(0.4, H, LEN, null, { x: s * HW / 2, y: H / 2, z: zc, r: 0, material: paper }));
    g.add(block(0.5, 3.2, LEN, null, { x: s * (HW / 2 - 0.1), y: 1.6, z: zc, r: 0, material: wood }));
    g.add(block(0.55, 0.2, LEN, null, { x: s * (HW / 2 - 0.12), y: 3.3, z: zc, r: 0, material: GOLD() }));
  }
  g.add(plane(HW, LEN, mat('#160d10'), { rx: Math.PI / 2, y: H, z: zc }));
  const doors = {};
  let n = 21;
  for (let z = 2; z > -100; z -= 9) {
    for (const s of [-1, 1]) {
      const d = roomDoor(n, { dark });
      d.position.set(s * (HW / 2 - 0.25), 0, z); d.rotation.y = s * -Math.PI / 2;
      g.add(d); doors[n] = d.userData.hinge; n++;
    }
  }
  // Tür 100 am Ende des Flurs
  const d100 = roomDoor(100, { dark: true }); d100.position.set(0, 0, Z0 - LEN + 0.4); g.add(d100); doors[100] = d100.userData.hinge;
  g.add(block(HW, H, 0.4, null, { y: H / 2, z: Z0 - LEN, r: 0, material: paper }));
  // Wandleuchten (Glühkörper) + wenige Punktlichter
  const lamps = [];
  for (let z = 6; z > -106; z -= 9) for (const s of [-1, 1]) {
    const sc = G(); sc.position.set(s * (HW / 2 - 0.3), 6.2, z - 4.5); sc.rotation.y = -s * Math.PI / 2;
    sc.add(block(0.4, 0.9, 0.2, null, { r: 0.05, material: GOLD() }));
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.4, 0.7, 12), glow(dark ? '#ffb26b' : '#ffe1a8', dark ? 1.1 : 1.8)); shade.position.set(0, 0.6, 0.4); sc.add(shade);
    g.add(sc);
  }
  for (let z = 4; z > -106; z -= 18) { const pl = new THREE.PointLight(dark ? '#ff9a5a' : '#ffd9a0', dark ? 26 : 60, 22, 1.5); pl.position.set(0, 9, z); g.add(pl); lamps.push(pl); }
  const red = new THREE.PointLight('#7fffd4', dark ? 30 : 0, 16, 1.5); red.position.set(0, 1.5, Z0 - LEN + 3); g.add(red);
  // Servierwagen und Bilder für Details
  const cart = G(); cart.position.set(-4.4, 0, -14); cart.add(block(1.6, 2.4, 3, '#d9d2c3', { y: 1.2, r: 0.08 })); cart.add(block(1.7, 0.1, 3.1, null, { y: 2.45, material: GOLD() }));
  { const cl = new THREE.Mesh(new THREE.SphereGeometry(0.6, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat('#e3e8ee', { metalness: 0.9, roughness: 0.15 })); cl.position.set(0, 2.5, 0.4); cart.add(cl); }
  g.add(cart);
  mergeStatic(g);
  return {
    group: g, size: 40, interior: true, mood: 'dark', doors, fog: dark ? ['#07070b', 20, 95] : null,
    anchors: { hall: [0, 0, 6], door23: [-3.2, 0, -7], room100: [0, 0, Z0 - LEN + 8], hall_far: [0, 0, -60] },
  };
}

// ---------------- Zimmer 23 ----------------
export function hotelRoom() {
  const g = G();
  const W = 26, BACK = -12, FRONT = 12, H = 12;
  g.add(plane(W, FRONT - BACK, patternMat('carpet', '#4a3b4f', [4, 4], { roughness: 1 }), { rx: -Math.PI / 2 }));
  const wallM = patternMat('stripes', '#3d2d3a/#45333f', [10, 2], { roughness: 0.85 });
  g.add(block(W, H, 0.5, null, { y: H / 2, z: BACK, r: 0, material: wallM }));
  for (const s of [-1, 1]) g.add(block(0.5, H, FRONT - BACK, null, { x: s * W / 2, y: H / 2, r: 0, material: wallM }));
  g.add(plane(W, FRONT - BACK, mat('#1c1418'), { rx: Math.PI / 2, y: H }));
  for (const s of [-1, 1]) g.add(block(W / 2 - 2.2, H, 0.5, null, { x: s * (W / 4 + 1.1), y: H / 2, z: FRONT, r: 0, material: wallM }));
  g.add(block(4.4, H - 8.4, 0.5, null, { y: 8.4 + (H - 8.4) / 2, z: FRONT, r: 0, material: wallM }));
  g.add(plane(4.4, 8.4, mat('#2a1a1e'), { y: 4.2, z: FRONT + 3, ry: Math.PI })); // Flurwand gegenüber
  // Bett mit Kopfteil
  const bed = G(); bed.position.set(-5, 0, -6.5);
  bed.add(block(7, 1.4, 9, '#3b2416', { y: 0.7 }));
  bed.add(block(6.8, 0.8, 8.8, '#f4f1ea', { y: 1.8, r: 0.15 }));
  bed.add(block(7.0, 0.5, 5.6, '#7a1f2b', { y: 2.3, z: 1.6, r: 0.15 }));
  for (const x of [-1.7, 1.7]) bed.add(block(2.6, 0.7, 1.4, '#ffffff', { x, y: 2.5, z: -3.3, r: 0.3 }));
  bed.add(block(7.6, 5, 0.5, null, { y: 2.5, z: -4.6, r: 0.2, material: mat('#5c1520', { roughness: 0.9 }) }));
  g.add(bed);
  for (const x of [-10, 0]) { const ns = G(); ns.position.set(x, 0, -10); ns.add(block(2, 2, 2, '#3b2416', { y: 1 })); ns.add(cylinder(0.3, 0.5, 1.2, '#d4a93a', { y: 2.6 })); ns.add(cylinder(0.5, 0.8, 0.9, null, { y: 3.6, material: glow('#ffe1a8', 1.2) })); g.add(ns); }
  // Kommode mit Fernseher (gegenüber vom Bett, schaut zur Tür)
  const dresser = G(); dresser.position.set(8, 0, -6); dresser.rotation.y = -Math.PI / 2 + 0.35;
  dresser.add(block(5.5, 2.8, 2, '#3b2416', { y: 1.4 }));
  for (const y of [0.8, 2.0]) dresser.add(block(5.2, 0.9, 0.06, '#4a2c1a', { y, z: 1.02 }));
  dresser.add(block(5.2, 3.2, 0.3, '#0b0b0b', { y: 4.6, r: 0.05 }));
  dresser.add(block(0.8, 0.8, 0.5, '#0b0b0b', { y: 3.0 }));
  const screenMat = new THREE.MeshBasicMaterial({ color: '#050505', toneMapped: false });
  const screen = plane(4.8, 2.85, screenMat, { y: 4.6, z: 0.17 });
  dresser.add(keep(screen));
  const tvLight = new THREE.PointLight('#9fb6ff', 0, 14, 1.5); tvLight.position.set(0, 4.6, 2.5); dresser.add(tvLight);
  g.add(dresser);
  // Fenster mit Stadt, Vorhänge
  const city = windowTexture('room-city', { cols: 18, rows: 10, lit: 0.5 });
  g.add(plane(8, 5.5, new THREE.MeshBasicMaterial({ map: city }), { x: 4, y: 6.5, z: BACK + 0.3 }));
  g.add(block(8.6, 0.4, 0.4, null, { x: 4, y: 9.4, z: BACK + 0.4, material: GOLD() }));
  for (const s of [-1, 1]) g.add(block(1.6, 8, 0.4, null, { x: 4 + s * 4.8, y: 5.2, z: BACK + 0.5, r: 0.2, material: mat('#6b1d2a', { roughness: 0.95 }) }));
  const ar = P.chair({ color: '#6b1d2a' }); ar.position.set(9, 0, 2); ar.rotation.y = -2.2; g.add(ar);
  const lamp = new THREE.PointLight('#ffd9a0', 60, 24, 1.5); lamp.position.set(-5, 9, -2); g.add(lamp);
  const lamp2 = new THREE.PointLight('#ffd9a0', 40, 22, 1.5); lamp2.position.set(3, 10, 6); g.add(lamp2);
  mergeStatic(g);
  // Fernseher: aus → Rauschen → Max lächelt
  const statics = [0, 1, 2].map((i) => canvasTex(256, 160, (c, w, h) => { const r = rng(`static${i}`); for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { const v = Math.floor(r() * 255); c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(x, y, 2, 2); } }));
  const maxOnTv = canvasTex(480, 285, (c, w, h) => {
    c.fillStyle = '#20243a'; c.fillRect(0, 0, w, h);
    c.drawImage(maxPortrait({ face: 'grin', bg: 'tv' }).image, (w - 228) / 2, 0, 228, 285);
    c.fillStyle = 'rgba(0,0,0,0.18)'; for (let y = 0; y < h; y += 4) c.fillRect(0, y, w, 2);
    c.fillStyle = '#ff2a2a'; c.font = 'bold 26px "DejaVu Sans Mono", monospace'; c.fillText('● LIVE  ROOM 23', 16, 34);
  });
  const state = { mode: 'off', since: 0 };
  const update = (t) => {
    const m = state.mode;
    let map = null, k = 1, li = 0;
    if (m === 'static') { map = statics[Math.floor(t * 24) % 3]; k = 1.3; li = 10; }
    else if (m === 'max') {
      const u = t - state.since;
      map = u < 0.35 ? statics[Math.floor(t * 24) % 3] : maxOnTv; k = 1.4 + Math.sin(t * 40) * 0.05; li = 14;
      if (u > 0.35 && Math.floor(t * 9) % 11 === 0) map = statics[Math.floor(t * 24) % 3]; // kurze Bildstörungen
    }
    if (screenMat.map !== map) { screenMat.map = map; screenMat.needsUpdate = true; }
    screenMat.color.setScalar(map ? k : 0.02);
    tvLight.intensity = li;
    state.mode = 'off';
  };
  return { group: g, size: 26, interior: true, mood: 'dark', update, tv: state, anchors: { doorway: [0, 0, 9], room_center: [0, 0, 0], tv: [8, 4.6, -6] } };
}

// ---------------- Requisiten ----------------
/** Altes Telefon (Wählscheibe). Modi: idle, ring (wackelt, Hörer hüpft), lifted (Hörer fehlt). */
export function telephone() {
  const g = G();
  const red = mat('#6b0f16', { roughness: 0.3 });
  const body = G(); g.add(body);
  body.add(block(1.6, 0.7, 1.4, null, { y: 0.35, r: 0.25, material: red }));
  const dial = cylinder(0.5, 0.5, 0.08, null, { y: 0.55, z: 0.42, material: mat('#e9e3d5', { roughness: 0.4 }) }); dial.rotation.x = 1.1; body.add(dial);
  const handset = G(); handset.position.y = 0.85; body.add(handset);
  handset.add(block(1.9, 0.26, 0.32, null, { r: 0.1, material: red }));
  for (const s of [-1, 1]) handset.add(block(0.5, 0.36, 0.55, null, { x: s * 0.8, y: 0.05, r: 0.15, material: red }));
  const cord = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.04, 6, 16), mat('#2b0a0e')); cord.position.set(-0.9, 0.35, -0.5); cord.rotation.y = 1.2; body.add(cord);
  g.userData.mode = 'idle';
  g.userData.animate = (mode, u) => {
    body.position.set(0, 0, 0); body.rotation.set(0, 0, 0); handset.position.y = 0.85; handset.visible = true;
    if (mode === 'ring') {
      const on = (u % 1.6) < 1.0; // klingeln … Pause …
      if (on) { body.rotation.z = Math.sin(u * 70) * 0.05; handset.position.y = 0.85 + Math.abs(Math.sin(u * 35)) * 0.12; body.position.x = Math.sin(u * 55) * 0.03; }
    } else if (mode === 'lifted') handset.visible = false;
  };
  g.userData.update = (t) => g.userData.animate(g.userData.mode, t);
  return keep(g);
}

/** Goldenes Namensschild "HOTEL MANAGER – MAX", liegt flach (Vorderseite nach oben). */
export function nameBadge({ title = 'HOTEL MANAGER', name = 'MAX' } = {}) {
  const g = G();
  const tex = canvasTex(1024, 360, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#fbe39a'); gr.addColorStop(0.45, '#d9a737'); gr.addColorStop(1, '#9c6c16');
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#7a5208'; c.lineWidth = 14; c.strokeRect(20, 20, w - 40, h - 40);
    c.fillStyle = '#3a2405'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = 'bold 84px Georgia, serif'; c.fillText(title, w / 2, 120);
    c.font = 'bold 150px Georgia, serif'; c.fillText(name, w / 2, 250);
  });
  const plate = block(3.0, 0.12, 1.05, null, { y: 0.06, r: 0.04, material: mat('#c9952c', { metalness: 0.9, roughness: 0.25 }) });
  g.add(plate);
  const face = plane(2.85, 1.0, new THREE.MeshStandardMaterial({ map: tex, metalness: 0.75, roughness: 0.25, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.25 }), { y: 0.125, rx: -Math.PI / 2 });
  g.add(face);
  const shine = new THREE.PointLight('#ffd27a', 6, 5, 2); shine.position.set(0, 1.4, 0.6); g.add(shine);
  return keep(g);
}

// ---------------- Effekte ----------------
/** Aufzugtüren: {at, from: 0|1, to: 0|1, duration, light?} */
export class ElevatorFx {
  constructor(e, ctx) { this.el = ctx.set.elevator; this.t0 = e.t; this.dur = e.duration ?? 1.0; this.from = e.from ?? 0; this.to = e.to ?? 1; this.light = e.light; }
  update(t) {
    if (!this.el || t < this.t0) return;
    this.el.set(lerp(this.from, this.to, easeInOut(clamp((t - this.t0) / Math.max(0.01, this.dur)))));
    if (this.light != null) this.el.light(this.light);
  }
}

/** Zimmertür öffnen/schließen: {door: 23|100, at, from, to (0..1), duration} */
export class HotelDoorFx {
  constructor(e, ctx) { this.h = ctx.set.doors?.[e.door]; this.t0 = e.t; this.dur = e.duration ?? 1.2; this.from = e.from ?? 0; this.to = e.to ?? 1; this.sign = -1; }
  update(t) {
    if (!this.h || t < this.t0) return;
    const k = lerp(this.from, this.to, easeInOut(clamp((t - this.t0) / this.dur)));
    this.h.rotation.y = this.sign * k * 1.7;
  }
}

/** Fernseher in Zimmer 23: {at, mode: static|max} */
export class TvFx {
  constructor(e, ctx) { this.tv = ctx.set.tv; this.t0 = e.t; this.mode = e.mode || 'max'; this.dur = e.duration ?? Infinity; }
  update(t) { if (!this.tv || t < this.t0 || t > this.t0 + this.dur) return; if (this.tv.mode !== this.mode) this.tv.since = this.t0; this.tv.mode = this.mode; }
}

/** Fotos in Zimmer 100 zeigen Max in Manager-Uniform: {at} */
export class PhotosFx {
  constructor(e, ctx) { this.p = ctx.set.photos; this.t0 = e.t; }
  update(t) { if (this.p && t >= this.t0) this.p.uniform = true; }
}
