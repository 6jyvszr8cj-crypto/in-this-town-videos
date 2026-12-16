// Dusch-Baukasten: modernes Bad, goldenes Luxusbad, Restaurant, echter Spiegel (Spiegelbild),
// Duschwasser, Stinkwolken (+ Fliegen) und "DAY 5"-Einblendungen.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { block, cylinder, mat, rng, clamp, easeOut, easeInOut, lerp, textTexture } from './util.js';
import * as P from './props.js';
import { patternMat } from './textures.js';

const SRGB = THREE.SRGBColorSpace;
const FONT = (w, s) => `${w} ${s}px Inter, "Arial Black", Arial, sans-serif`;

function canvasTex(w, h, draw, repeat = null) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = SRGB;
  t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}

/** Fliesen: große Platten mit feinen Fugen und leichter Farbstreuung. */
function tileTex(base, grout, { cols = 4, rows = 4, repeat = [4, 4], seed = 'tile', gloss = true } = {}) {
  const r = rng(seed);
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = grout; g.fillRect(0, 0, w, h);
    const tw = w / cols, th = h / rows;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const c = new THREE.Color(base).offsetHSL(0, 0, r.range(-0.025, 0.025));
      g.fillStyle = `#${c.getHexString()}`;
      g.fillRect(x * tw + 3, y * th + 3, tw - 6, th - 6);
      if (gloss) { g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(x * tw + 6, y * th + 6, tw * 0.5, 6); }
    }
  }, repeat);
}

const glowMat = (color, k = 2) => { const m = new THREE.MeshBasicMaterial({ color, toneMapped: false }); m.color.multiplyScalar(k); return m; };
const chrome = () => mat('#e6ebf0', { metalness: 1, roughness: 0.12 });
const gold = () => mat('#ffcc33', { metalness: 0.95, roughness: 0.18, emissive: '#6b4500', emissiveIntensity: 0.25 });

function floorPlane(w, d, material, { x = 0, y = 0, z = 0 } = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), material);
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true;
  return m;
}

function wallBox(g, w, h, d, material, x, y, z) { g.add(block(w, h, d, null, { x, y, z, r: 0, material })); }

/** Echter Spiegel (Reflector) mit Rahmen; Vorderseite +z. */
export function mirror({ w = 4, h = 5.5, frame = '#d9dee4', res = 512, goldFrame = false } = {}) {
  const g = new THREE.Group();
  const fm = goldFrame ? gold() : mat(frame, { metalness: 0.6, roughness: 0.25 });
  g.add(block(w + 0.5, h + 0.5, 0.25, null, { y: h / 2 + 0.25, r: 0.08, material: fm }));
  const ref = new Reflector(new THREE.PlaneGeometry(w, h), { textureWidth: res, textureHeight: Math.round(res * h / w), color: 0xc9d2da, clipBias: 0.003 });
  ref.position.set(0, h / 2 + 0.25, 0.14);
  ref.userData.keep = true;
  g.add(ref);
  g.userData.keep = true;
  return g;
}

/** Standspiegel für Läden (Prop "mirror"). */
export function standMirror() {
  const g = mirror({ w: 3.2, h: 6.2, frame: '#c9a227', goldFrame: true });
  g.position.y = 0.6;
  const s = new THREE.Group();
  s.add(g);
  s.add(block(3.8, 0.6, 1.6, null, { y: 0.3, r: 0.1, material: gold() }));
  s.userData.keep = true;
  return s;
}

function rainShower(g, x, y, z, { golden = false } = {}) {
  const m = golden ? gold() : chrome();
  g.add(block(0.25, 0.25, 2.0, null, { x, y: y + 0.4, z: z - 1.0, r: 0.05, material: m })); // Arm aus der Wand
  const head = cylinder(1.25, 1.25, 0.18, null, { x, y, z, seg: 32, material: m });
  g.add(head);
  const holes = cylinder(1.05, 1.05, 0.02, null, { x, y: y - 0.1, z, seg: 32, material: mat('#3a4048', { roughness: 0.6 }) });
  g.add(holes);
  return [x, y - 0.12, z];
}

function bottle(color, h = 0.9) {
  const g = new THREE.Group();
  g.add(block(0.42, h, 0.3, color, { y: h / 2, r: 0.1 }));
  g.add(block(0.18, 0.22, 0.18, '#f2f2f2', { y: h + 0.1, r: 0.04 }));
  return g;
}

function towel(color, w = 1.6, h = 2.4) {
  const g = new THREE.Group();
  g.add(block(w, h, 0.22, null, { y: -h / 2, r: 0.12, material: mat(color, { roughness: 1 }) }));
  for (let i = 0; i < 2; i++) g.add(block(w + 0.02, 0.12, 0.24, null, { y: -h + 0.35 + i * 0.25, r: 0.02, material: mat(new THREE.Color(color).multiplyScalar(0.85), { roughness: 1 }) }));
  return g;
}

function cityView(day = true) {
  return canvasTex(1024, 512, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, day ? '#5fb4ff' : '#1d1a4a'); sky.addColorStop(1, day ? '#cfeaff' : '#6a3d8a');
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    const r = rng('cityview');
    for (let i = 0; i < 40; i++) {
      const bw = r.range(30, 80), bh = r.range(80, 320), x = r.range(-20, w);
      g.fillStyle = day ? `hsl(${r.range(195, 225)},${r.range(10, 30)}%,${r.range(55, 80)}%)` : `hsl(250,30%,${r.range(10, 22)}%)`;
      g.fillRect(x, h - bh, bw, bh);
      g.fillStyle = day ? 'rgba(255,255,255,0.35)' : 'rgba(255,210,120,0.8)';
      for (let yy = h - bh + 10; yy < h - 10; yy += 18) for (let xx = x + 6; xx < x + bw - 8; xx += 14) if (r.chance(0.5)) g.fillRect(xx, yy, 6, 8);
    }
  });
}

// ---------------- Modernes Bad ----------------
export function modernBathroom() {
  const g = new THREE.Group();
  const W = 24, BACK = -12, H = 16;
  const wallTile = new THREE.MeshStandardMaterial({ map: tileTex('#f3f5f7', '#d7dde2', { cols: 2, rows: 4, repeat: [6, 4], seed: 'bw' }), roughness: 0.25, metalness: 0.05 });
  const floorTile = new THREE.MeshStandardMaterial({ map: tileTex('#9aa0a6', '#7f858b', { cols: 2, rows: 2, repeat: [8, 10], seed: 'bf', gloss: false }), roughness: 0.35 });
  const wood = patternMat('wood', '#b98a5a', [3, 2]);
  g.add(floorPlane(W, 34, floorTile, { z: 5 }));
  wallBox(g, W, H, 1, wallTile, 0, H / 2, BACK - 0.5);
  wallBox(g, 1, H, 34, wallTile, -W / 2 - 0.5, H / 2, 5);
  wallBox(g, 1, H, 34, wallTile, W / 2 + 0.5, H / 2, 5);
  g.add(floorPlane(W, 34, mat('#f6f6f4'), { y: H, z: 5 })).children;
  const ceil = g.children[g.children.length - 1]; ceil.rotation.x = Math.PI / 2;
  // Holzwand-Akzent hinter dem Waschtisch
  wallBox(g, 10, H, 0.3, wood, -6, H / 2, BACK + 0.15);
  // Waschtisch + Spiegel + Licht
  g.add(block(8, 0.5, 2.6, null, { x: -6, y: 3.6, z: BACK + 1.6, r: 0.05, material: mat('#fbfbfb', { roughness: 0.2 }) }));
  g.add(block(7.6, 2.4, 2.3, null, { x: -6, y: 2.15, z: BACK + 1.5, r: 0.05, material: mat('#2f3a45', { roughness: 0.5 }) }));
  for (const x of [-7.8, -4.2]) g.add(block(1.4, 0.08, 0.08, null, { x, y: 2.5, z: BACK + 2.68, r: 0, material: chrome() }));
  g.add(block(2.4, 0.3, 1.5, null, { x: -6, y: 3.9, z: BACK + 1.7, r: 0.12, material: mat('#ffffff', { roughness: 0.1 }) }));
  g.add(block(0.2, 0.9, 0.2, null, { x: -6, y: 4.3, z: BACK + 0.75, r: 0.05, material: chrome() }));
  g.add(block(0.2, 0.2, 0.7, null, { x: -6, y: 4.7, z: BACK + 1.05, r: 0.05, material: chrome() }));
  const mir = mirror({ w: 6.5, h: 5.2, res: 640 });
  mir.position.set(-6, 5.0, BACK + 0.35);
  g.add(mir);
  g.add(block(6.8, 0.25, 0.35, null, { x: -6, y: 10.8, z: BACK + 0.6, r: 0.05, material: glowMat('#fff3dd', 1.6) }));
  for (const [x, c] of [[-8.6, '#7bdff2'], [-8.0, '#f7aef8'], [-3.6, '#b2f7ef']]) { const b = bottle(c, 0.8); b.position.set(x, 3.85, BACK + 0.9); g.add(b); }
  // begehbare Glasdusche rechts hinten
  const SX = 7, SZ = BACK + 4.2;
  g.add(block(9, 0.2, 7.6, null, { x: SX, y: 0.1, z: SZ, r: 0.03, material: mat('#d9dee3', { roughness: 0.3 }) }));
  g.add(block(1.2, 0.04, 1.2, null, { x: SX, y: 0.22, z: SZ, r: 0, material: chrome() })); // Ablauf
  const glass = new THREE.MeshPhysicalMaterial({ color: '#d6f0ff', roughness: 0.05, metalness: 0, transmission: 0.0, transparent: true, opacity: 0.18 });
  const gl = new THREE.Mesh(new THREE.BoxGeometry(0.12, 11, 7.4), glass); gl.position.set(SX - 4.4, 5.6, SZ); g.add(gl);
  g.add(block(0.2, 11.2, 0.2, null, { x: SX - 4.4, y: 5.6, z: SZ + 3.7, r: 0, material: chrome() }));
  g.add(block(0.2, 0.2, 7.4, null, { x: SX - 4.4, y: 11.2, z: SZ, r: 0, material: chrome() }));
  // Dunkle Fliesen in der Dusche
  const dark = new THREE.MeshStandardMaterial({ map: tileTex('#3c4650', '#2a3138', { cols: 4, rows: 4, repeat: [2, 3], seed: 'sd' }), roughness: 0.3 });
  wallBox(g, 8.6, H, 0.2, dark, SX, H / 2, BACK + 0.1);
  const head = rainShower(g, SX, 11.6, SZ - 1.2);
  // Armatur (Drehknopf)
  g.add(cylinder(0.45, 0.45, 0.25, null, { x: SX + 2.6, y: 4.6, z: BACK + 0.35, seg: 24, material: chrome() })).children;
  const knob = g.children[g.children.length - 1]; knob.rotation.x = Math.PI / 2;
  // Nische mit Flaschen
  for (const [x, c] of [[SX + 2.4, '#ffbe0b'], [SX + 3.0, '#3a86ff'], [SX + 3.5, '#8338ec']]) { const b = bottle(c, 1.0); b.position.set(x, 6.2, BACK + 0.5); g.add(b); }
  g.add(block(2.6, 0.12, 0.9, null, { x: SX + 3.0, y: 6.15, z: BACK + 0.55, r: 0, material: chrome() }));
  // Handtuchhalter, Pflanze, Badematte, Fenster
  g.add(block(3.4, 0.15, 0.15, null, { x: -W / 2 + 0.3, y: 6.4, z: -2, r: 0.03, material: chrome() }));
  const tw = towel('#7ec8e3'); tw.position.set(-W / 2 + 0.25, 6.4, -2); tw.rotation.y = Math.PI / 2; g.add(tw);
  const pl = P.plant(); pl.position.set(-W / 2 + 2, 0, -9); g.add(pl);
  g.add(block(4.5, 0.06, 2.6, null, { x: SX - 1, y: 0.03, z: SZ + 5.5, r: 0.02, material: mat('#ffffff', { roughness: 1 }) }));
  const win = new THREE.Mesh(new THREE.PlaneGeometry(7, 4), new THREE.MeshBasicMaterial({ map: cityView(true), fog: false }));
  win.position.set(W / 2 - 0.05, 11, 2); win.rotation.y = -Math.PI / 2; g.add(win);
  // Licht: Tageslicht durchs Fenster, weiche Deckenspots
  const sun = new THREE.DirectionalLight('#fff6e8', 1.6); sun.position.set(14, 16, 6); sun.target.position.set(0, 0, -4); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16 });
  g.add(sun, sun.target);
  for (const [x, z] of [[-6, -6], [6, -6], [0, 2], [SX, SZ]]) { const l = new THREE.PointLight('#fff1dc', 30, 18, 1.5); l.position.set(x, H - 1, z); g.add(l); g.add(block(0.9, 0.06, 0.9, null, { x, y: H - 0.05, z, r: 0, material: glowMat('#fff6e6', 1.6) })); }
  g.add(new THREE.HemisphereLight('#ffffff', '#c9c2b8', 0.55));
  return {
    group: g, size: 22, interior: true,
    shower: { head, floor: 0.2, radius: 1.1 },
    anchors: { shower: [SX, 0.2, SZ - 0.6], mirror: [-6, 0, BACK + 5.2], knob: [SX + 1.6, 0, BACK + 2.6], middle: [0, 0, -2], door: [0, 0, 8] },
  };
}

// ---------------- Goldenes Luxusbad ----------------
export function goldenBathroom() {
  const g = new THREE.Group();
  const W = 32, BACK = -14, H = 20;
  const marble = patternMat('marble', '#f4efe6', [6, 8]);
  const wallM = patternMat('marble', '#efe6d6', [5, 3]);
  g.add(floorPlane(W, 40, marble, { z: 6 }));
  wallBox(g, W, H, 1, wallM, 0, H / 2, BACK - 0.5);
  wallBox(g, 1, H, 40, wallM, -W / 2 - 0.5, H / 2, 6);
  wallBox(g, 1, H, 40, wallM, W / 2 + 0.5, H / 2, 6);
  const G = gold();
  for (const y of [0.3, H - 0.6]) g.add(block(W, 0.5, 0.4, null, { y, z: BACK + 0.1, r: 0, material: G }));
  for (const x of [-W / 2 + 0.6, -5, 5, W / 2 - 0.6]) g.add(cylinder(0.55, 0.65, H, null, { x, y: H / 2, z: BACK + 0.6, material: G }));
  // großes Fenster mit Stadtblick (Mitte hinten)
  const win = new THREE.Mesh(new THREE.PlaneGeometry(9, 10), new THREE.MeshBasicMaterial({ map: cityView(true), fog: false }));
  win.position.set(0, 10, BACK + 0.05); g.add(win);
  for (const x of [-4.6, 0, 4.6]) g.add(block(0.3, 10.4, 0.3, null, { x, y: 10, z: BACK + 0.2, r: 0, material: G }));
  for (const y of [4.9, 15.1]) g.add(block(9.6, 0.3, 0.3, null, { y, z: BACK + 0.2, r: 0, material: G }));
  // riesige goldene Badewanne (links)
  const tub = new THREE.Group();
  tub.add(block(9, 3.0, 4.6, null, { y: 2.3, r: 0.9, material: G }));
  tub.add(block(8.2, 0.2, 3.8, null, { y: 3.72, r: 0.6, material: mat('#ffffff', { roughness: 0.15 }) }));
  tub.add(block(7.6, 0.06, 3.2, null, { y: 3.6, r: 0.4, material: mat('#9fe3ff', { roughness: 0.02, metalness: 0.2, emissive: '#3ab7e8', emissiveIntensity: 0.25 }) }));
  for (const x of [-3.6, 3.6]) for (const z of [-1.7, 1.7]) tub.add(block(0.8, 1.0, 0.8, null, { x, y: 0.5, z, r: 0.3, material: G })); // Löwenfüße
  tub.add(block(0.35, 1.8, 0.35, null, { x: -4.1, y: 4.4, z: 0, r: 0.1, material: G }));
  tub.add(block(0.35, 0.35, 1.2, null, { x: -4.1, y: 5.2, z: 0.4, r: 0.1, material: G }));
  tub.position.set(-9, 0, BACK + 6.5);
  g.add(tub);
  // goldene Dusche (rechts) mit Glas
  const SX = 9.5, SZ = BACK + 4.5;
  g.add(block(9, 0.25, 8, null, { x: SX, y: 0.12, z: SZ, r: 0.04, material: mat('#2b2a30', { roughness: 0.25 }) }));
  wallBox(g, 9, H, 0.2, mat('#2b2a30', { roughness: 0.3 }), SX, H / 2, BACK + 0.1);
  const glass = new THREE.MeshStandardMaterial({ color: '#fff3d1', roughness: 0.05, transparent: true, opacity: 0.15 });
  const gp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 12, 7.6), glass); gp.position.set(SX - 4.5, 6.1, SZ); g.add(gp);
  g.add(block(0.25, 12.2, 0.25, null, { x: SX - 4.5, y: 6.1, z: SZ + 3.8, r: 0, material: G }));
  g.add(block(0.25, 0.25, 7.8, null, { x: SX - 4.5, y: 12.2, z: SZ, r: 0, material: G }));
  const head = rainShower(g, SX, 12.6, SZ - 1.0, { golden: true });
  const knob = cylinder(0.55, 0.55, 0.3, null, { x: SX + 2.8, y: 4.8, z: BACK + 0.4, seg: 24, material: G }); knob.rotation.x = Math.PI / 2; g.add(knob);
  // Waschtisch mit großem Goldspiegel (Mitte-links)
  // Geldstapel + Goldbarren auf einem Tischchen (für "er schaut sein Geld an")
  const side = new THREE.Group();
  side.add(cylinder(1.6, 1.6, 0.2, null, { y: 3.0, seg: 24, material: G }));
  side.add(cylinder(0.25, 0.4, 3.0, null, { y: 1.5, material: G }));
  const ms = P.moneyStack({ seed: 'gb', towers: 3 }); ms.scale.setScalar(0.45); ms.position.y = 3.1; side.add(ms);
  side.position.set(2.5, 0, BACK + 7);
  g.add(side);
  // Spiegel an der linken Wand
  const mir = mirror({ w: 5, h: 7, goldFrame: true, res: 640 });
  mir.position.set(-W / 2 + 0.3, 3, -1); mir.rotation.y = Math.PI / 2;
  g.add(mir);
  // Kronleuchter
  const ch = new THREE.Group();
  ch.add(cylinder(0.1, 0.1, 3, null, { y: 1.5, material: G }));
  ch.add(cylinder(2.4, 1.2, 0.5, null, { y: 0, seg: 24, material: G }));
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; ch.add(block(0.25, 0.5, 0.25, null, { x: Math.cos(a) * 2.1, y: -0.45, z: Math.sin(a) * 2.1, r: 0.05, material: glowMat('#fff2c4', 2.2) })); }
  const cl = new THREE.PointLight('#ffe2a8', 70, 40, 1.4); cl.position.y = -1; ch.add(cl);
  ch.position.set(0, H - 3.5, 0); g.add(ch);
  // Pflanzen, Handtücher, Teppich
  for (const x of [-W / 2 + 2, W / 2 - 2]) { const p = P.plant(); p.position.set(x, 0, 6); g.add(p); }
  g.add(block(10, 0.06, 6, null, { y: 0.03, z: 3, r: 0.02, material: mat('#7a1f2b', { roughness: 1 }) }));
  g.add(block(10.6, 0.05, 6.6, null, { y: 0.02, z: 3, r: 0.02, material: G }));
  const sun = new THREE.DirectionalLight('#fff3d6', 1.5); sun.position.set(-8, 18, 10); sun.target.position.set(0, 0, -6); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18 });
  g.add(sun, sun.target);
  for (const [x, z] of [[-9, -6], [SX, SZ], [3, 2]]) { const l = new THREE.PointLight('#ffe9c2', 32, 20, 1.5); l.position.set(x, H - 2, z); g.add(l); }
  g.add(new THREE.HemisphereLight('#fff8e8', '#d8c7a0', 0.6));
  return {
    group: g, size: 26, interior: true,
    shower: { head, floor: 0.25, radius: 1.2 },
    anchors: { shower: [SX, 0.25, SZ - 0.4], tub: [-9, 0, BACK + 10.5], money: [2.5, 0, BACK + 9.8], mirror: [-W / 2 + 4.5, 0, -1], middle: [0, 0, 0], door: [0, 0, 10] },
  };
}

// ---------------- Restaurant ----------------
export function restaurant() {
  const g = new THREE.Group();
  const W = 36, BACK = -14, H = 16;
  g.add(floorPlane(W, 40, patternMat('wood', '#9b6b43', [8, 10]), { z: 6 }));
  const wall = patternMat('brick', '#b5543a', [6, 3]);
  wallBox(g, W, H, 1, wall, 0, H / 2, BACK - 0.5);
  wallBox(g, 1, H, 40, patternMat('plaster', '#f2e3c6', [4, 2]), -W / 2 - 0.5, H / 2, 6);
  wallBox(g, 1, H, 40, patternMat('plaster', '#f2e3c6', [4, 2]), W / 2 + 0.5, H / 2, 6);
  // Theke + Regal hinten
  const counter = P.counter({ w: 14 }); counter.position.set(6, 0, BACK + 3); g.add(counter);
  const shelf = P.shelf({ seed: 'resto' }); shelf.position.set(6, 0, BACK + 0.8); g.add(shelf);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(10, 2.2), new THREE.MeshBasicMaterial({ map: textTexture('THE GOLDEN FORK', { w: 1024, h: 225, bg: '#1f1a17', fg: '#ffcf5c', font: 'bold 120px sans-serif' }), toneMapped: false }));
  sign.position.set(-7, 11.5, BACK + 0.05); g.add(sign);
  // Fenster links
  for (const z of [-6, 4]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(7, 6), new THREE.MeshBasicMaterial({ map: cityView(true), fog: false }));
    w.position.set(-W / 2 + 0.05, 7, z); w.rotation.y = Math.PI / 2; g.add(w);
    g.add(block(0.3, 6.4, 0.3, null, { x: -W / 2 + 0.2, y: 7, z, r: 0, material: mat('#3b2a1e') }));
  }
  // Tische mit Tischdecke, Tellern, Kerzen; niedrige Stühle (Sitzhöhe ~1.0)
  const seats = {};
  const tablePos = [[-9, -7], [0, -7], [-9, 1], [9, 3], [-2, 6], [-11, 8]];
  tablePos.forEach(([x, z], i) => {
    const t = new THREE.Group();
    t.add(cylinder(1.9, 1.9, 0.18, null, { y: 2.3, seg: 28, material: mat('#ffffff', { roughness: 0.9 }) }));
    t.add(cylinder(1.95, 1.95, 0.7, null, { y: 1.95, seg: 28, material: mat('#f3f3f3', { roughness: 0.95 }) }));
    t.add(cylinder(0.25, 0.4, 2.0, null, { y: 1.0, material: mat('#3b2a1e') }));
    for (const [px, pz] of [[-0.9, 0], [0.9, 0]]) {
      t.add(cylinder(0.55, 0.55, 0.06, null, { x: px, y: 2.42, z: pz, seg: 20, material: mat('#fdfdfd', { roughness: 0.3 }) }));
      t.add(cylinder(0.32, 0.32, 0.14, null, { x: px, y: 2.48, z: pz, seg: 16, material: mat(['#e76f51', '#f4a261', '#2a9d8f', '#e9c46a'][(i + (px > 0 ? 1 : 0)) % 4]) }));
    }
    t.add(cylinder(0.08, 0.08, 0.5, null, { y: 2.65, material: mat('#fffaf0') }));
    t.add(block(0.08, 0.14, 0.08, null, { y: 3.0, r: 0.02, material: glowMat('#ffcf70', 2.4) }));
    t.position.set(x, 0, z); g.add(t);
    for (const s of [-1, 1]) {
      const c = new THREE.Group();
      c.add(block(1.6, 0.22, 1.6, null, { y: 0.95, r: 0.06, material: mat('#6b3e26') }));
      c.add(block(1.6, 2.0, 0.22, null, { y: 1.95, z: -0.75, r: 0.06, material: mat('#6b3e26') }));
      for (const lx of [-0.65, 0.65]) for (const lz of [-0.65, 0.65]) c.add(block(0.18, 0.9, 0.18, null, { x: lx, y: 0.45, z: lz, r: 0.03, material: mat('#4a2a18') }));
      c.position.set(x + s * 2.9, 0, z); c.rotation.y = -s * Math.PI / 2; g.add(c);
      seats[`seat${i + 1}${s < 0 ? 'a' : 'b'}`] = [x + s * 3.25, 0.15, z];
    }
  });
  // Hängelampen
  for (const [x, z] of tablePos) {
    g.add(cylinder(0.04, 0.04, 5, null, { x, y: H - 2.5, z, material: mat('#222') }));
    g.add(cylinder(0.5, 1.2, 1.0, null, { x, y: H - 5.3, z, seg: 20, material: mat('#1f1f1f', { metalness: 0.4, roughness: 0.4 }) }));
    g.add(block(0.5, 0.3, 0.5, null, { x, y: H - 5.9, z, r: 0.1, material: glowMat('#ffd9a0', 2.2) }));
    const l = new THREE.PointLight('#ffd29a', 18, 12, 1.6); l.position.set(x, H - 6.3, z); g.add(l);
  }
  for (const [x, z] of [[-W / 2 + 1.5, -12], [W / 2 - 1.5, -12], [W / 2 - 1.5, 10]]) { const p = P.plant(); p.position.set(x, 0, z); g.add(p); }
  const sun = new THREE.DirectionalLight('#fff1db', 1.3); sun.position.set(-20, 16, 4); sun.target.position.set(0, 0, 0); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20 });
  g.add(sun, sun.target);
  g.add(new THREE.HemisphereLight('#fff6ea', '#8a6a4a', 0.65));
  return {
    group: g, size: 30, interior: true,
    crowdArea: { x: [-12, 12], z: [-10, 8] },
    anchors: { entrance: [3, 0, 12], aisle: [3, 0, 2], counter: [6, 0, BACK + 6], ...seats },
  };
}

// ---------------- Effekte ----------------
/** Duschwasser: {at, duration, target?} – fällt aus dem Brausekopf des Sets (set.shower). */
export class ShowerFx {
  constructor(e, ctx) {
    this.t0 = e.t; this.dur = e.duration ?? 99;
    const sh = ctx.set.shower || { head: [0, 10, 0], floor: 0, radius: 1 };
    this.head = new THREE.Vector3(...sh.head); this.floor = sh.floor; this.R = sh.radius;
    this.n = 260;
    const geo = new THREE.CylinderGeometry(0.022, 0.022, 0.75, 5);
    const m = new THREE.MeshStandardMaterial({ color: '#cdefff', emissive: '#8fd3ff', emissiveIntensity: 0.6, roughness: 0.05, transparent: true, opacity: 0.75, depthWrite: false });
    this.mesh = new THREE.InstancedMesh(geo, m, this.n);
    this.mesh.frustumCulled = false; this.mesh.visible = false;
    ctx.scene.add(this.mesh);
    // Spritzer am Boden
    this.sn = 90;
    this.splash = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 6, 4), m, this.sn);
    this.splash.frustumCulled = false; this.splash.visible = false;
    ctx.scene.add(this.splash);
    // Dampf/Nebel
    const steam = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.0, depthWrite: false });
    this.mist = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), steam);
    this.mist.scale.set(3, 4, 3);
    this.mist.position.copy(this.head).setY((this.head.y + this.floor) / 2);
    this.mist.visible = false;
    ctx.scene.add(this.mist);
    const r = rng(`shower${e.t}`);
    this.d = Array.from({ length: this.n }, () => ({ a: r.range(0, Math.PI * 2), rad: Math.sqrt(r.next ? r.next() : r()) * this.R, ph: r.range(0, 1), sp: r.range(0.9, 1.15) }));
    this.s = Array.from({ length: this.sn }, () => ({ a: r.range(0, Math.PI * 2), rad: r.range(0.2, this.R * 1.3), ph: r.range(0, 1), up: r.range(0.6, 1.4) }));
    this.m4 = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.v = new THREE.Vector3(); this.one = new THREE.Vector3(1, 1, 1);
  }

  update(t) {
    const u = t - this.t0;
    const on = u >= 0 && u < this.dur;
    this.mesh.visible = this.splash.visible = this.mist.visible = on;
    if (!on) return;
    const ramp = clamp(u / 0.35) * clamp((this.dur - u) / 0.3);
    const fall = this.head.y - this.floor;
    const speed = 16;
    this.d.forEach((d, i) => {
      const k = ((d.ph + (u * speed * d.sp) / fall) % 1);
      const y = this.head.y - k * fall;
      const spread = 1 + k * 0.35;
      const vis = ramp > d.ph * 0.9 ? 1 : 0;
      this.v.set(this.head.x + Math.cos(d.a) * d.rad * spread, y, this.head.z + Math.sin(d.a) * d.rad * spread);
      this.m4.compose(this.v, this.q, this.one.clone().multiplyScalar(vis));
      this.mesh.setMatrixAt(i, this.m4);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
    this.s.forEach((s, i) => {
      const k = (s.ph + u * 2.2) % 1;
      const y = this.floor + Math.sin(k * Math.PI) * s.up * 0.8;
      this.v.set(this.head.x + Math.cos(s.a) * s.rad * (1 + k * 0.6), y, this.head.z + Math.sin(s.a) * s.rad * (1 + k * 0.6));
      this.m4.compose(this.v, this.q, this.one.clone().multiplyScalar(ramp));
      this.splash.setMatrixAt(i, this.m4);
    });
    this.splash.instanceMatrix.needsUpdate = true;
    this.mist.material.opacity = 0.1 * ramp * clamp(u / 2);
  }
}

/** Grüne Comic-Stinkwolken (+ Fliegen ab Stufe 2) um eine Figur: {target, level 1..3, duration} */
export class StinkFx {
  constructor(e, ctx) {
    this.a = ctx.actor(e.target);
    this.camera = ctx.camera;
    this.t0 = e.t; this.dur = e.duration ?? 999;
    this.level = e.level || 1;
    const r = rng(`stink${e.target}${e.t}`);
    const n = [0, 5, 9, 15][Math.min(3, this.level)];
    const green = ['#7ed957', '#9be564', '#5cc44a', '#b5e86a'];
    this.g = new THREE.Group();
    this.clouds = [];
    for (let i = 0; i < n; i++) {
      const c = new THREE.Group();
      const m = new THREE.MeshStandardMaterial({ color: r.pick(green), emissive: '#3c8a2a', emissiveIntensity: 0.35, roughness: 0.8, transparent: true, opacity: 0.88, depthWrite: false });
      for (let k = 0; k < 4; k++) {
        const s = new THREE.Mesh(new THREE.SphereGeometry(r.range(0.28, 0.45), 12, 8), m);
        s.position.set(r.range(-0.45, 0.45), r.range(-0.12, 0.18), r.range(-0.2, 0.2));
        c.add(s);
      }
      this.clouds.push({ c, m, ang: r.range(0, Math.PI * 2), rad: r.range(1.7, 2.6 + this.level * 0.35), h: r.range(1.5, 6.5), ph: r.range(0, 1), sp: r.range(0.25, 0.5), size: r.range(0.7, 1.15) * (0.85 + this.level * 0.2) });
      this.g.add(c);
    }
    // gewellte Stinklinien
    this.lines = [];
    for (let i = 0; i < 2 + this.level * 2; i++) {
      const pts = Array.from({ length: 9 }, (_, k) => new THREE.Vector3(Math.sin(k * 1.4) * 0.18, k * 0.22, 0));
      const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.05, 6), new THREE.MeshBasicMaterial({ color: '#6fd34a', transparent: true, opacity: 0.85, depthWrite: false }));
      this.lines.push({ m: tube, ang: (i / (2 + this.level * 2)) * Math.PI * 2 + r.range(-0.3, 0.3), ph: r.range(0, 1) });
      this.g.add(tube);
    }
    // Fliegen
    this.flies = [];
    if (this.level >= 2) for (let i = 0; i < this.level * 2; i++) {
      const f = new THREE.Group();
      f.add(new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), mat('#111')));
      for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.1), new THREE.MeshBasicMaterial({ color: '#d8f1ff', transparent: true, opacity: 0.7, side: THREE.DoubleSide })); w.position.set(s * 0.09, 0.06, 0); f.add(w); }
      this.flies.push({ f, ph: r.range(0, 6.28), sp: r.range(3, 5), rad: r.range(1.0, 1.6), h: r.range(5.0, 6.4) });
      this.g.add(f);
    }
    this.g.visible = false;
    ctx.scene.add(this.g);
  }

  update(t) {
    const u = t - this.t0;
    const on = !!this.a && u >= 0 && u < this.dur;
    this.g.visible = on;
    if (!on) return;
    const base = this.a.c.root.position;
    const sc = this.a.c.root.scale.x;
    this.g.position.copy(base);
    const pop = easeOut(clamp(u / 0.5));
    // Gesicht frei halten: Wolken zwischen Kamera und Kopf ausblenden
    const head = base.clone(); head.y += 5.2 * sc;
    const camDir = this.camera.position.clone().sub(head); const camDist = camDir.length(); camDir.normalize();
    const v = new THREE.Vector3();
    const clear = (local) => {
      v.copy(local).add(base).sub(head);
      const along = v.dot(camDir);
      if (along < -0.5) return 1;
      const perp = v.clone().addScaledVector(camDir, -along).length();
      const r0 = Math.max(2.2, 0.26 * camDist) * sc;
      return clamp((perp - r0) / (0.8 * sc));
    };
    for (const c of this.clouds) {
      const k = (c.ph + u * c.sp * 0.35) % 1;
      const a = c.ang + u * 0.35;
      c.c.position.set(Math.cos(a) * c.rad, c.h * 0.6 + k * 3.2, Math.sin(a) * c.rad);
      const fade = Math.sin(k * Math.PI);
      c.c.scale.setScalar(c.size * (0.6 + 0.5 * fade) * pop * sc);
      const cl = clear(c.c.position);
      c.m.opacity = 0.85 * clamp(fade * 1.6) * cl;
      c.c.visible = cl > 0.02;
      c.c.rotation.z = Math.sin(u * 2 + c.ph * 6) * 0.2;
    }
    for (const l of this.lines) {
      const k = (l.ph + u * 0.6) % 1;
      l.m.position.set(Math.cos(l.ang) * 1.35, 2.0 + k * 3.5, Math.sin(l.ang) * 1.35);
      l.m.rotation.y = -l.ang;
      l.m.scale.setScalar(pop * (0.8 + Math.sin(k * Math.PI) * 0.5));
      l.m.material.opacity = 0.8 * Math.sin(k * Math.PI) * clear(l.m.position);
    }
    for (const f of this.flies) {
      const a = f.ph + u * f.sp;
      f.f.position.set(Math.cos(a) * f.rad, f.h + Math.sin(u * 7 + f.ph) * 0.3, Math.sin(a) * f.rad);
      f.f.rotation.y = -a;
      f.f.children[1].rotation.x = f.f.children[2].rotation.x = Math.sin(u * 60) * 0.8;
    }
  }
}

/** Kapitel-Einblendung "DAY 5" (+ Untertitel) mit schräger Farbbahn: {text, sub, color, duration} */
export class DayCard {
  constructor(e, ctx) {
    this.t0 = e.t; this.dur = e.duration || 1.4; this.camera = ctx.camera; this.screenFx = true;
    const c = document.createElement('canvas');
    c.width = 1080; c.height = 720;
    const g = c.getContext('2d');
    const col = e.color || '#ffcf1f';
    g.save(); g.translate(540, 360); g.rotate(-0.08);
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(-700, -150, 1400, 320);
    g.fillStyle = col; g.fillRect(-700, -170, 1400, 300);
    g.fillStyle = '#111'; g.fillRect(-700, -170, 1400, 14); g.fillRect(-700, 116, 1400, 14);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = FONT(900, 210); g.lineWidth = 22; g.strokeStyle = '#111'; g.lineJoin = 'round';
    g.strokeText(e.text || 'DAY 1', 0, -20); g.fillStyle = '#ffffff'; g.fillText(e.text || 'DAY 1', 0, -20);
    g.restore();
    if (e.sub) {
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = FONT(900, 96); g.lineWidth = 16; g.strokeStyle = '#0b3d1a';
      g.strokeText(e.sub, 540, 600); g.fillStyle = '#4dff88'; g.fillText(e.sub, 540, 600);
    }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = SRGB;
    this.mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.mat);
    this.mesh.renderOrder = 118; this.mesh.frustumCulled = false; this.mesh.visible = false;
    this.mesh.userData.screenFx = true;
    this.camera.add(this.mesh);
    this.y = e.y ?? 0.08;
  }

  update(t) {
    const u = t - this.t0;
    const on = u >= 0 && u < this.dur;
    this.mesh.visible = on;
    if (!on) return;
    const h = 2 * Math.tan((this.camera.fov * Math.PI) / 360), w = h * this.camera.aspect;
    const inK = easeOut(clamp(u / 0.22)), outK = clamp((u - (this.dur - 0.22)) / 0.22);
    const x = (1 - inK) * -w * 1.1 + outK * w * 1.1;
    const s = 1 + 0.06 * Math.sin(clamp(u / 0.4) * Math.PI);
    this.mesh.position.set(x, this.y * h, -1);
    this.mesh.scale.set(w * s, w * (720 / 1080) * s, 1);
    this.mat.opacity = 1;
  }
}
