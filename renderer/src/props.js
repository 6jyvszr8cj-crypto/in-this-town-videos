// Requisiten im Klötzchen-Stil. Jede Funktion gibt eine THREE.Group zurück (Boden bei y=0, Vorderseite +z).
import * as THREE from 'three';
import { block, cylinder, mat, rng, textTexture } from './util.js';
import { treasureMap, chest, goldenKey } from './treasure.js';
import { bigButton } from './atmos.js';

const G = () => new THREE.Group();
const lit = (color, on) => (on ? mat(color, { emissive: color, emissiveIntensity: 1.4 }) : mat(color));

export function tree({ seed = 'tree', scale = 1 } = {}) {
  const r = rng(seed);
  const g = G();
  const h = r.range(3, 4.5);
  g.add(block(0.9, h, 0.9, '#7a4f2a', { y: h / 2, r: 0.05 }));
  const leaf = r.pick(['#3f9b3a', '#4caf50', '#2e8b57', '#5cb85c', '#6aa84f']);
  g.add(block(4.2, 2.6, 4.2, leaf, { y: h + 1.0, r: 0.3 }));
  g.add(block(3.0, 1.8, 3.0, leaf, { y: h + 2.8, r: 0.3 }));
  if (r.chance(0.5)) g.add(block(2.2, 1.6, 2.2, leaf, { x: 1.2, y: h + 0.2, z: 0.8, r: 0.3 }));
  g.scale.setScalar(scale);
  return g;
}

export function lampPost({ night = false } = {}) {
  const g = G();
  g.add(cylinder(0.18, 0.22, 7, '#2f3640', { y: 3.5 }));
  g.add(block(0.9, 0.5, 0.9, '#2f3640', { y: 7.1 }));
  g.add(block(0.7, 0.6, 0.7, null, { y: 6.6, material: lit('#ffe9a8', night) }));
  if (night) {
    const l = new THREE.PointLight('#ffd27a', 25, 16, 1.6);
    l.position.y = 6.2;
    g.add(l);
  }
  return g;
}

export function bench() {
  const g = G();
  const wood = '#a0652c';
  g.add(block(4, 0.25, 1.2, wood, { y: 1.1 }));
  g.add(block(4, 1.0, 0.2, wood, { y: 1.8, z: -0.55 }));
  for (const x of [-1.7, 1.7]) g.add(block(0.25, 1.1, 1.0, '#333', { x, y: 0.55 }));
  return g;
}

export function car({ color = '#e63946', seed = 'car' } = {}) {
  const r = rng(seed);
  const c = color === 'random' ? r.pick(['#e63946', '#457b9d', '#ffbe0b', '#2a9d8f', '#f4f1de', '#3a86ff']) : color;
  const g = G();
  g.add(block(7, 1.6, 3.2, c, { y: 1.3, r: 0.3 }));
  g.add(block(4, 1.4, 3.0, c, { x: -0.4, y: 2.7, r: 0.3 }));
  g.add(block(3.6, 1.0, 3.06, '#9ad1f5', { x: -0.4, y: 2.75, r: 0.1, material: mat('#9ad1f5', { roughness: 0.15, metalness: 0.2 }) }));
  for (const x of [-2.3, 2.3]) for (const z of [-1.5, 1.5]) {
    const w = cylinder(0.75, 0.75, 0.5, '#1d1d1d', { x, y: 0.75, z, seg: 14 });
    w.rotation.x = Math.PI / 2;
    g.add(w);
  }
  g.add(block(0.2, 0.4, 0.8, '#fff6b0', { x: 3.5, y: 1.5, z: 0.9 }));
  g.add(block(0.2, 0.4, 0.8, '#fff6b0', { x: 3.5, y: 1.5, z: -0.9 }));
  return g;
}

export function sign({ text = 'SIGN', color = '#ffffff', textColor = '#222222', width = 5, height = 2.5 } = {}) {
  const g = G();
  g.add(block(0.3, 3, 0.3, '#6b4423', { x: -width / 2 + 0.4, y: 1.5 }));
  g.add(block(0.3, 3, 0.3, '#6b4423', { x: width / 2 - 0.4, y: 1.5 }));
  g.add(block(width, height, 0.25, '#6b4423', { y: 3 + height / 2 - 0.3 }));
  const tex = textTexture(text, { w: 1024, h: Math.round(1024 * height / width), bg: color, fg: textColor, font: 'bold 110px sans-serif' });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.3, height - 0.3), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }));
  face.position.set(0, 3 + height / 2 - 0.3, 0.14);
  g.add(face);
  return g;
}

/** Riesiges Glas voller Geldscheine und Münzen. fill: 0..1 */
export function moneyJar({ fill = 0.8, scale = 1 } = {}) {
  const g = G();
  const H = 9, R = 3;
  // Inhalt als Instanzen (schnell)
  const r = rng('jar');
  const billGeo = new THREE.BoxGeometry(1.1, 0.08, 0.55);
  const coinGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.1, 12);
  const n = Math.round(700 * fill);
  const bills = new THREE.InstancedMesh(billGeo, mat('#4caf50', { roughness: 0.8 }), n);
  const coins = new THREE.InstancedMesh(coinGeo, mat('#f5c518', { metalness: 0.7, roughness: 0.3 }), Math.round(n / 2));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
  const place = (inst, i) => {
    const a = r() * Math.PI * 2, rr = Math.sqrt(r()) * (R - 0.6);
    p.set(Math.cos(a) * rr, 0.7 + r() * (H - 1.5) * fill, Math.sin(a) * rr);
    e.set(r() * 6, r() * 6, r() * 6);
    q.setFromEuler(e);
    m4.compose(p, q, s);
    inst.setMatrixAt(i, m4);
  };
  for (let i = 0; i < n; i++) place(bills, i);
  for (let i = 0; i < coins.count; i++) place(coins, i);
  g.add(bills, coins);
  // Glas
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H, 40, 1, true),
    new THREE.MeshStandardMaterial({ color: '#cfefff', transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false }));
  glass.position.y = H / 2 + 0.3;
  g.add(glass);
  g.add(cylinder(R + 0.1, R + 0.1, 0.4, '#b8d8e8', { y: 0.2, seg: 40, material: mat('#b8d8e8', { roughness: 0.2 }) }));
  g.add(cylinder(R * 0.75, R * 0.75, 0.6, '#d4a017', { y: H + 0.6, seg: 40, material: mat('#d4a017', { metalness: 0.6, roughness: 0.35 }) }));
  // Rand-Reflex
  const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.12, 8, 40), mat('#e8f7ff', { roughness: 0.1 }));
  rim.rotation.x = Math.PI / 2;
  rim.position.y = H + 0.3;
  g.add(rim);
  g.scale.setScalar(scale);
  return g;
}

export function coins({ count = 30, seed = 'coins' } = {}) {
  const g = G();
  const r = rng(seed);
  const m = mat('#f5c518', { metalness: 0.7, roughness: 0.3 });
  for (let i = 0; i < count; i++) {
    const c = cylinder(0.35, 0.35, 0.1, null, { x: r.range(-1.2, 1.2), y: 0.05 + i * 0.03, z: r.range(-1.2, 1.2), seg: 12, material: m });
    c.rotation.set(r.range(-0.3, 0.3), 0, r.range(-0.3, 0.3));
    g.add(c);
  }
  return g;
}

export function moneyBag() {
  const g = G();
  g.add(block(2, 2, 2, '#c8a46a', { y: 1, r: 0.6 }));
  g.add(block(0.9, 0.6, 0.9, '#b08d57', { y: 2.2, r: 0.2 }));
  const t = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), new THREE.MeshBasicMaterial({ map: textTexture('$', { w: 128, h: 128, bg: '#c8a46a', fg: '#2e7d32', font: 'bold 110px sans-serif' }) }));
  t.position.set(0, 1, 1.01);
  g.add(t);
  return g;
}

export function banana({ peel = false } = {}) {
  const g = G();
  const y = mat('#ffd60a');
  if (peel) {
    for (let i = 0; i < 3; i++) {
      const b = block(0.3, 0.12, 1.1, null, { y: 0.06, material: y, r: 0.05 });
      b.rotation.y = (i / 3) * Math.PI * 2;
      b.position.set(Math.sin(b.rotation.y) * 0.5, 0.06, Math.cos(b.rotation.y) * 0.5);
      g.add(b);
    }
    g.add(block(0.4, 0.3, 0.4, null, { y: 0.15, material: y }));
  } else {
    [-0.6, 0, 0.6].forEach((x, i) => {
      const b = block(0.6, 0.45, 0.45, null, { x, y: 0.25 + Math.abs(x) * 0.4, material: y, r: 0.15 });
      b.rotation.z = -x * 0.6;
      g.add(b);
      if (i === 2) g.add(block(0.2, 0.2, 0.2, '#5c3d1e', { x: 0.95, y: 0.7 }));
    });
  }
  return g;
}

export function dog({ color = '#c68642', sweater = null } = {}) {
  const g = G();
  g.add(block(2.4, 1.1, 1.1, color, { y: 1.3, r: 0.2 }));
  if (sweater) g.add(block(1.8, 1.2, 1.2, sweater, { x: 0.1, y: 1.3, r: 0.2 }));
  g.add(block(1.1, 1.1, 1.1, color, { x: 1.4, y: 2.1, r: 0.25 }));
  g.add(block(0.5, 0.4, 0.6, '#e8c9a0', { x: 2.05, y: 1.9, r: 0.12 }));
  g.add(block(0.2, 0.2, 0.2, '#111', { x: 2.32, y: 2.0, r: 0.06 }));
  for (const z of [-0.3, 0.3]) {
    g.add(block(0.15, 0.15, 0.05, '#111', { x: 1.96, y: 2.3, z, r: 0 }));
    g.add(block(0.3, 0.6, 0.15, '#5c3d1e', { x: 1.3, y: 2.6, z: z * 1.6, r: 0.06 }));
  }
  for (const x of [-0.85, 0.85]) for (const z of [-0.35, 0.35]) g.add(block(0.35, 0.9, 0.35, color, { x, y: 0.45, z }));
  const tail = block(0.25, 0.8, 0.25, color, { x: -1.3, y: 1.9 });
  tail.rotation.z = 0.6;
  g.add(tail);
  g.rotation.y = -Math.PI / 2 + 0.5; // schaut leicht zur Kamera
  return g;
}

export function cloud({ shape = 'normal' } = {}) {
  const g = G();
  const m = mat('#ffffff', { roughness: 1, emissive: '#ffffff', emissiveIntensity: 0.15 });
  const parts = shape === 'potato'
    ? [[0, 0, 0, 6, 3.4, 3.4], [2.4, 0.6, 0, 3, 3, 3], [-2.6, -0.3, 0, 2.6, 2.4, 2.8], [3.8, -0.5, 0.4, 1.8, 1.6, 1.6]]
    : [[0, 0, 0, 5, 2.2, 3], [1.8, 0.9, 0, 3, 2.4, 2.6], [-1.6, 0.6, 0, 2.6, 2, 2.6]];
  for (const [x, y, z, w, h, d] of parts) g.add(block(w, h, d, null, { x, y, z, r: 0.6, material: m, shadow: false }));
  return g;
}

export function table({ w = 4, d = 2.5, color = '#a0652c' } = {}) {
  const g = G();
  g.add(block(w, 0.3, d, color, { y: 2.2 }));
  for (const x of [-w / 2 + 0.3, w / 2 - 0.3]) for (const z of [-d / 2 + 0.3, d / 2 - 0.3]) g.add(block(0.3, 2.1, 0.3, color, { x, y: 1.05, z }));
  return g;
}

export function desk() {
  const g = table({ w: 3.2, d: 2, color: '#c49a6c' });
  g.add(block(3.1, 1.2, 0.2, '#b0875a', { y: 1.5, z: -0.85 }));
  return g;
}

export function chair({ color = '#8d5a3b' } = {}) {
  const g = G();
  g.add(block(1.8, 0.25, 1.8, color, { y: 1.5 }));
  g.add(block(1.8, 1.8, 0.25, color, { y: 2.5, z: -0.8 }));
  for (const x of [-0.75, 0.75]) for (const z of [-0.75, 0.75]) g.add(block(0.2, 1.4, 0.2, color, { x, y: 0.7, z }));
  return g;
}

export function podium({ text = '' } = {}) {
  const g = G();
  g.add(block(2.6, 3.4, 1.6, '#6b3e26', { y: 1.7 }));
  g.add(block(2.9, 0.25, 1.9, '#5a321e', { y: 3.5 }));
  if (text) {
    const t = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.1), new THREE.MeshStandardMaterial({ map: textTexture(text, { w: 512, h: 256, bg: '#f2d16b', fg: '#4a2a12', font: 'bold 80px sans-serif' }) }));
    t.position.set(0, 2.3, 0.81);
    g.add(t);
  }
  return g;
}

export function sofa({ color = '#4f6d7a' } = {}) {
  const g = G();
  g.add(block(6, 1.2, 2.4, color, { y: 0.9, r: 0.2 }));
  g.add(block(6, 2.2, 0.7, color, { y: 1.8, z: -0.9, r: 0.2 }));
  for (const x of [-2.8, 2.8]) g.add(block(0.7, 1.8, 2.4, color, { x, y: 1.2, r: 0.2 }));
  for (const x of [-1.4, 1.4]) g.add(block(2.6, 0.35, 1.8, '#e9e3d5', { x, y: 1.65, z: 0.15, r: 0.15 }));
  return g;
}

export function tv({ night = false } = {}) {
  const g = G();
  g.add(block(3.2, 1.6, 1.4, '#5a3d2b', { y: 0.8 }));
  g.add(block(4.4, 2.6, 0.25, '#111', { y: 3.1 }));
  g.add(block(4.1, 2.3, 0.05, null, { y: 3.1, z: 0.14, material: mat('#3fa7f5', { emissive: '#3fa7f5', emissiveIntensity: night ? 1.2 : 0.5 }) }));
  return g;
}

export function plant() {
  const g = G();
  g.add(block(1.2, 1.2, 1.2, '#c2703d', { y: 0.6, r: 0.1 }));
  g.add(block(1.6, 1.2, 1.6, '#3f9b3a', { y: 1.8, r: 0.35 }));
  g.add(block(1.0, 1.0, 1.0, '#4caf50', { x: 0.3, y: 2.6, r: 0.3 }));
  return g;
}

export function fountain() {
  const g = G();
  g.add(cylinder(5, 5.3, 1.2, '#b8b8b8', { y: 0.6, seg: 24 }));
  g.add(cylinder(4.5, 4.5, 0.1, '#5ab4e8', { y: 1.15, seg: 24, material: mat('#5ab4e8', { roughness: 0.1, metalness: 0.2 }) }));
  g.add(cylinder(0.8, 1.0, 3.2, '#a8a8a8', { y: 2.2, seg: 16 }));
  g.add(cylinder(2.0, 1.6, 0.5, '#b8b8b8', { y: 3.9, seg: 20 }));
  g.add(cylinder(1.7, 1.7, 0.1, '#5ab4e8', { y: 4.15, seg: 20, material: mat('#7cc8f0', { roughness: 0.1 }) }));
  return g;
}

export function statue() {
  const g = G();
  g.add(block(3, 3, 3, '#9e9e9e', { y: 1.5 }));
  const s = mat('#c9a227', { metalness: 0.6, roughness: 0.4 });
  g.add(block(1.2, 1.6, 0.8, null, { y: 3.8, material: s }));
  g.add(block(1.4, 1.2, 0.7, null, { y: 5.2, material: s }));
  g.add(block(0.8, 0.8, 0.8, null, { y: 6.2, material: s }));
  g.add(block(0.4, 1.6, 0.4, null, { x: 0.8, y: 6.0, material: s }));
  return g;
}

export function flag({ color = '#d62828' } = {}) {
  const g = G();
  g.add(cylinder(0.1, 0.1, 7, '#ddd', { y: 3.5 }));
  g.add(block(2.4, 1.5, 0.08, color, { x: 1.2, y: 6.1, r: 0.02 }));
  return g;
}

export function cake() {
  const g = G();
  g.add(cylinder(1.4, 1.4, 0.9, '#f7c6d9', { y: 0.45, seg: 20 }));
  g.add(cylinder(1.0, 1.0, 0.7, '#ffffff', { y: 1.25, seg: 20 }));
  g.add(block(0.15, 0.6, 0.15, '#4cc9f0', { y: 1.9 }));
  g.add(block(0.15, 0.2, 0.15, null, { y: 2.3, material: mat('#ffb703', { emissive: '#ffb703', emissiveIntensity: 2 }) }));
  return g;
}

export function trashCan() {
  const g = G();
  g.add(cylinder(0.8, 0.7, 2, '#5f6b73', { y: 1, seg: 14 }));
  g.add(cylinder(0.85, 0.85, 0.2, '#4a545b', { y: 2.1, seg: 14 }));
  return g;
}

export function bookStack() {
  const g = G();
  ['#e63946', '#457b9d', '#2a9d8f', '#f4a261'].forEach((c, i) => {
    const b = block(1.8, 0.4, 1.3, c, { y: 0.2 + i * 0.42, r: 0.04 });
    b.rotation.y = (i % 2 ? 0.15 : -0.1);
    g.add(b);
  });
  return g;
}

export function ball({ color = '#e63946' } = {}) {
  const g = G();
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.7, 20, 14), mat(color, { roughness: 0.5 }));
  b.position.y = 0.7;
  b.castShadow = true;
  g.add(b);
  return g;
}

export function phone() {
  const g = G();
  g.add(block(0.7, 1.3, 0.12, '#111', { y: 0.65, r: 0.05 }));
  g.add(block(0.6, 1.15, 0.02, null, { y: 0.65, z: 0.07, r: 0, material: mat('#5ab4e8', { emissive: '#5ab4e8', emissiveIntensity: 0.8 }) }));
  return g;
}

export function fence({ length = 10 } = {}) {
  const g = G();
  for (let x = -length / 2; x <= length / 2; x += 1.2) g.add(block(0.3, 1.6, 0.3, '#f4f1de', { x, y: 0.8 }));
  for (const y of [0.6, 1.2]) g.add(block(length + 0.3, 0.2, 0.15, '#f4f1de', { y }));
  return g;
}

export function counter({ w = 8 } = {}) {
  const g = G();
  g.add(block(w, 2.6, 2, '#8d6748', { y: 1.3 }));
  g.add(block(w + 0.2, 0.25, 2.2, '#e9e3d5', { y: 2.7 }));
  g.add(block(1.6, 1.2, 1.2, '#444', { x: w / 2 - 1.5, y: 3.4 }));
  g.add(block(1.2, 0.6, 0.1, null, { x: w / 2 - 1.5, y: 3.6, z: 0.62, material: mat('#9be564', { emissive: '#9be564', emissiveIntensity: 0.6 }) }));
  return g;
}

export function shelf({ seed = 'shelf' } = {}) {
  const r = rng(seed);
  const g = G();
  g.add(block(6, 7, 0.3, '#8d6748', { y: 3.5, z: -0.9 }));
  for (const y of [0.3, 2.2, 4.1, 6.0]) {
    g.add(block(6, 0.2, 2, '#a07a58', { y }));
    for (let x = -2.5; x <= 2.5; x += r.range(0.7, 1.0)) {
      const h = r.range(0.8, 1.5);
      g.add(block(0.6, h, 0.9, r.pick(['#e63946', '#ffbe0b', '#3a86ff', '#2a9d8f', '#f15bb5', '#fb5607', '#ffffff']), { x, y: y + 0.1 + h / 2, z: r.range(-0.3, 0.3), r: 0.05 }));
    }
  }
  return g;
}

export function bed({ color = '#3a86ff' } = {}) {
  const g = G();
  g.add(block(4, 1.2, 7, '#8d6748', { y: 0.6 }));
  g.add(block(3.8, 0.6, 6.8, '#ffffff', { y: 1.5 }));
  g.add(block(3.9, 0.4, 4.5, color, { y: 1.85, z: 1.1 }));
  g.add(block(2.4, 0.5, 1.2, '#f1f1f1', { y: 2.0, z: -2.6, r: 0.2 }));
  g.add(block(4, 3, 0.4, '#8d6748', { y: 1.5, z: -3.5 }));
  return g;
}

export function longship({ sail = '#b23a48', length = 22 } = {}) {
  const g = G();
  const wood = mat('#7a4f2a', { roughness: 0.85 });
  const dark = mat('#5c3a1e');
  // Rumpf aus gestuften Planken
  g.add(block(length, 1.2, 3.2, null, { y: 0.8, r: 0.4, material: dark }));
  g.add(block(length * 0.92, 1.2, 4.4, null, { y: 1.8, r: 0.4, material: wood }));
  g.add(block(length * 0.8, 0.8, 5.0, null, { y: 2.7, r: 0.3, material: wood }));
  // Bug und Heck hochgezogen
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) g.add(block(1.2, 1.2, 1.0, null, { x: s * (length / 2 + i * 0.7 - 0.6), y: 2.4 + i * 1.0, r: 0.2, material: wood }));
  }
  // Schilde an der Reling
  const cols = ['#b23a48', '#e9c46a', '#2a6f97', '#f4f1de'];
  for (let x = -length * 0.35; x <= length * 0.35; x += 1.9) {
    const sh = cylinder(0.75, 0.75, 0.15, null, { x, y: 2.9, z: 2.6, seg: 16, material: mat(cols[Math.round(x) & 3]) });
    sh.rotation.x = Math.PI / 2;
    g.add(sh);
  }
  // Mast und Segel mit Streifen
  g.add(block(0.4, 12, 0.4, null, { y: 9, material: wood }));
  g.add(block(9, 0.35, 0.35, null, { y: 14.2, material: wood }));
  for (let i = 0; i < 4; i++) g.add(block(8.6, 2.0, 0.15, i % 2 ? '#f4f1de' : sail, { y: 13 - i * 2, z: 0.3, r: 0.02 }));
  return g;
}

export function campfire({ night = false } = {}) {
  const g = G();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    g.add(block(0.7, 0.5, 0.7, '#7d7d7d', { x: Math.cos(a) * 1.4, y: 0.25, z: Math.sin(a) * 1.4, r: 0.15 }));
  }
  for (let i = 0; i < 3; i++) {
    const l = block(0.35, 0.35, 2.2, '#6b4423', { y: 0.4 });
    l.rotation.y = (i / 3) * Math.PI;
    g.add(l);
  }
  const fire = mat('#ff9f1c', { emissive: '#ff6b00', emissiveIntensity: 2.2 });
  g.add(block(1.0, 1.3, 1.0, null, { y: 1.0, r: 0.3, material: fire, shadow: false }));
  g.add(block(0.6, 0.9, 0.6, null, { y: 1.9, r: 0.25, material: mat('#ffd166', { emissive: '#ffb703', emissiveIntensity: 2.5 }), shadow: false }));
  const l = new THREE.PointLight('#ff9b4a', night ? 60 : 20, 22, 1.4);
  l.position.y = 2.2;
  g.add(l);
  return g;
}

export function barrel() {
  const g = G();
  g.add(cylinder(0.85, 0.85, 2, '#8d5a3b', { y: 1, seg: 14 }));
  for (const y of [0.4, 1.6]) g.add(cylinder(0.9, 0.9, 0.15, '#3d3d3d', { y, seg: 14 }));
  return g;
}

export function haystack() {
  const g = G();
  const hay = mat('#e9c46a', { roughness: 1 });
  g.add(block(3.2, 1.6, 3.2, null, { y: 0.8, r: 0.5, material: hay }));
  g.add(block(2.2, 1.2, 2.2, null, { y: 2.0, r: 0.5, material: hay }));
  return g;
}

/** Getreidefeld als Instanzen – viele Halme, schnell gerendert. */
export function wheatField({ w = 16, d = 10, seed = 'wheat' } = {}) {
  const g = G();
  const r = rng(seed);
  const n = Math.round(w * d * 2.2);
  const geo = new THREE.BoxGeometry(0.25, 1.6, 0.25);
  geo.translate(0, 0.8, 0);
  const inst = new THREE.InstancedMesh(geo, mat('#e2b84b', { roughness: 0.9 }), n);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < n; i++) {
    e.set(r.range(-0.15, 0.15), r() * 3, r.range(-0.15, 0.15));
    q.setFromEuler(e);
    const s = r.range(0.75, 1.25);
    m4.compose(new THREE.Vector3(r.range(-w / 2, w / 2), 0, r.range(-d / 2, d / 2)), q, new THREE.Vector3(1, s, 1));
    inst.setMatrixAt(i, m4);
  }
  inst.castShadow = true;
  inst.receiveShadow = true;
  g.add(inst);
  const soil = block(w + 1, 0.12, d + 1, '#7a5230', { y: 0.06, r: 0, shadow: false });
  g.add(soil);
  return g;
}

export function feastTable({ length = 10 } = {}) {
  const g = table({ w: length, d: 3, color: '#8d5a3b' });
  const r = rng('feast');
  for (let x = -length / 2 + 1; x < length / 2 - 0.5; x += 1.6) {
    g.add(cylinder(0.55, 0.45, 0.15, '#d9d9d9', { x, y: 2.45, z: 0.6, seg: 14 }));
    const food = r.pick([['#c1440e', 0.5], ['#e9c46a', 0.4], ['#8ac926', 0.35], ['#ff595e', 0.3]]);
    g.add(block(0.7, food[1], 0.6, food[0], { x, y: 2.55 + food[1] / 2, z: 0.6, r: 0.15 }));
    g.add(cylinder(0.25, 0.22, 0.6, '#8d5a3b', { x: x + 0.6, y: 2.65, z: -0.6, seg: 10 }));
  }
  g.add(block(2.2, 0.9, 1.2, '#a0522d', { y: 2.8, z: -0.3, r: 0.4 })); // Braten
  return g;
}

export function weaponPile() {
  const g = G();
  const steel = mat('#c9d1d9', { metalness: 0.8, roughness: 0.25 });
  const r = rng('pile');
  for (let i = 0; i < 9; i++) {
    const it = new THREE.Group();
    it.add(block(0.22, 0.22, 2.6, '#6b4423', { z: 0, r: 0.05 }));
    it.add(block(0.14, 0.8, 0.6, null, { y: 0.3, z: 1.1, r: 0.06, material: steel }));
    it.position.set(r.range(-1.5, 1.5), 0.15 + i * 0.14, r.range(-1.2, 1.2));
    it.rotation.set(0, r() * Math.PI * 2, Math.PI / 2 * (i % 2));
    g.add(it);
  }
  return g;
}

// ---------------- Luxus ----------------
const GOLD = () => mat('#ffcc33', { metalness: 0.9, roughness: 0.22, emissive: '#5a3c00', emissiveIntensity: 0.25 });

/** Flacher Sportwagen mit Spoiler und goldenen Felgen; Front zeigt nach +x. */
export function sportsCar({ color = '#e63946', night = false, convertible = false } = {}) {
  const g = G();
  const paint = mat(color, { metalness: 0.55, roughness: 0.22 });
  const glass = mat('#0e1a2b', { metalness: 0.5, roughness: 0.08 });
  g.add(block(8, 1.1, 3.6, null, { y: 1.0, r: 0.35, material: paint }));            // Wanne
  g.add(block(2.6, 0.5, 3.4, null, { x: 2.6, y: 1.65, r: 0.25, material: paint }));  // Motorhaube
  if (convertible) { // offen: Windschutzscheibe, zwei Sitze
    const ws = block(0.15, 0.9, 3.0, null, { x: 1.2, y: 2.0, r: 0.05, material: glass });
    ws.rotation.z = 0.5;
    g.add(ws);
    for (const z of [-0.8, 0.8]) {
      g.add(block(1.3, 0.4, 1.2, null, { x: -0.9, y: 1.6, z, r: 0.15, material: mat('#1b1b1b') }));
      g.add(block(0.35, 1.3, 1.2, null, { x: -1.6, y: 2.1, z, r: 0.15, material: mat('#1b1b1b') }));
    }
  } else {
    const cab = block(3.4, 1.0, 3.0, null, { x: -0.5, y: 2.0, r: 0.4, material: glass });
    g.add(cab);
    g.add(block(3.6, 0.18, 3.1, null, { x: -0.5, y: 2.5, r: 0.08, material: paint }));
  }
  g.add(block(0.5, 0.9, 3.4, null, { x: -3.8, y: 2.0, r: 0.08, material: mat('#111') })); // Spoilerstützen
  g.add(block(1.2, 0.14, 3.8, null, { x: -3.9, y: 2.5, r: 0.05, material: paint }));
  for (const x of [-2.6, 2.6]) for (const z of [-1.75, 1.75]) {
    const w = cylinder(0.78, 0.78, 0.55, '#111111', { x, y: 0.78, z, seg: 18 });
    w.rotation.x = Math.PI / 2;
    g.add(w);
    const rim = cylinder(0.45, 0.45, 0.6, null, { x, y: 0.78, z, seg: 10, material: GOLD() });
    rim.rotation.x = Math.PI / 2;
    g.add(rim);
  }
  for (const z of [-1.2, 1.2]) {
    g.add(block(0.15, 0.3, 0.9, null, { x: 4.0, y: 1.25, z, r: 0.05, material: mat('#ffffff', { emissive: '#fff6c8', emissiveIntensity: night ? 2.5 : 1.2 }) }));
    g.add(block(0.15, 0.25, 0.9, null, { x: -4.0, y: 1.2, z, r: 0.05, material: mat('#ff2b2b', { emissive: '#ff2b2b', emissiveIntensity: 1.5 }) }));
  }
  return g;
}

/** Bündel Geldscheine, zu Türmen gestapelt. */
export function moneyStack({ seed = 'stack', towers = 5 } = {}) {
  const g = G();
  const r = rng(seed);
  const bill = mat('#3fa34d', { roughness: 0.8 });
  const band = mat('#f4e8c1');
  for (let i = 0; i < towers; i++) {
    const x = (i % 3 - 1) * 1.7 + r.range(-0.2, 0.2);
    const z = -Math.floor(i / 3) * 1.4 + r.range(-0.2, 0.2);
    const n = r.int(4, 9);
    for (let k = 0; k < n; k++) {
      const b = block(1.5, 0.36, 0.8, null, { x, y: 0.18 + k * 0.38, z, r: 0.04, material: bill });
      b.rotation.y = r.range(-0.15, 0.15);
      b.add(block(0.25, 0.38, 0.82, null, { r: 0.02, material: band }));
      g.add(b);
    }
  }
  return g;
}

export function goldBars({ seed = 'gold' } = {}) {
  const g = G();
  const rows = [[-1.2, 0, 0], [0, 0, 0], [1.2, 0, 0], [-0.6, 0.5, 0], [0.6, 0.5, 0], [0, 1.0, 0]];
  for (const [x, y, z] of rows) g.add(block(1.1, 0.5, 0.6, null, { x, y: 0.25 + y, z, r: 0.08, material: GOLD() }));
  return g;
}

export function palm({ seed = 'palm' } = {}) {
  const g = G();
  const r = rng(seed);
  const trunk = mat('#a47148');
  const h = r.range(8, 11);
  for (let i = 0; i < 8; i++) {
    const s = block(0.8 - i * 0.03, h / 8, 0.8 - i * 0.03, null, { x: Math.sin(i * 0.3) * 0.3 * i / 8, y: (i + 0.5) * h / 8, r: 0.08, material: trunk });
    g.add(s);
  }
  const leaf = mat('#2f9e44', { roughness: 0.8 });
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2;
    const l = block(0.9, 0.18, 4.2, null, { r: 0.08, material: leaf });
    l.position.set(Math.sin(a) * 1.8, h + 0.1, Math.cos(a) * 1.8);
    l.rotation.y = a;
    l.rotation.x = 0.45;
    g.add(l);
  }
  return g;
}

/** Goldener Thron: Sitzfläche bei y ≈ 1.0 (passend zur Aktion "sit"), Lehne hinten. */
export function throne() {
  const g = G();
  const gold = GOLD();
  const velvet = mat('#8b0f1e', { roughness: 0.9 });
  g.add(block(3.0, 1.0, 2.6, null, { y: 0.5, z: -0.2, r: 0.12, material: gold }));
  g.add(block(2.6, 0.18, 2.3, null, { y: 1.04, z: -0.15, r: 0.08, material: velvet }));
  g.add(block(3.0, 5.2, 0.5, null, { y: 2.6, z: -1.45, r: 0.12, material: gold }));
  g.add(block(2.4, 4.0, 0.2, null, { y: 3.0, z: -1.15, r: 0.08, material: velvet }));
  for (const s of [-1, 1]) {
    g.add(block(0.45, 1.0, 2.4, null, { x: s * 1.5, y: 1.6, z: -0.2, r: 0.1, material: gold }));
    g.add(block(0.6, 0.6, 0.6, null, { x: s * 1.3, y: 5.45, z: -1.45, r: 0.2, material: gold }));
  }
  g.add(block(0.8, 0.8, 0.3, null, { y: 5.6, z: -1.45, r: 0.2, material: mat('#e11d48', { emissive: '#e11d48', emissiveIntensity: 0.8 }) }));
  return g;
}

/** Großer schwarzer Helikopter mit goldenen Streifen; Rotor dreht sich (userData.update). */
export function helicopter({ night = false } = {}) {
  const g = G();
  const black = mat('#0d0d10', { metalness: 0.7, roughness: 0.25 });
  const gold = mat('#ffcc33', { metalness: 0.9, roughness: 0.25, emissive: '#5a3c00', emissiveIntensity: 0.3 });
  const glass = mat('#1b2a3a', { metalness: 0.4, roughness: 0.05, emissive: '#0d1a28', emissiveIntensity: 0.4 });
  g.add(block(9, 4.2, 4.6, null, { y: 3.6, r: 1.2, material: black }));          // Rumpf (Front +x)
  g.add(block(3.2, 3.0, 4.0, null, { x: 3.6, y: 4.0, r: 1.0, material: glass })); // Cockpit
  g.add(block(9.2, 0.35, 4.7, null, { y: 3.0, r: 0.1, material: gold }));        // Goldstreifen
  g.add(block(9, 1.2, 1.2, null, { x: -8, y: 4.6, r: 0.4, material: black }));   // Heckausleger
  g.add(block(1.6, 3.0, 0.3, null, { x: -12.2, y: 5.6, r: 0.2, material: black }));
  g.add(block(1.6, 0.3, 0.3, null, { x: -12.2, y: 7.0, r: 0.1, material: gold }));
  for (const z of [-1.9, 1.9]) {
    g.add(block(8, 0.3, 0.3, null, { y: 0.15, z, r: 0.1, material: gold }));        // Kufen
    for (const x of [-2.5, 2.5]) g.add(block(0.25, 1.4, 0.25, null, { x, y: 0.8, z, r: 0.05, material: black }));
  }
  g.add(block(1.2, 0.8, 1.2, null, { y: 6.1, r: 0.3, material: black }));
  const rotor = new THREE.Group();
  rotor.position.y = 6.6;
  for (let i = 0; i < 4; i++) {
    const b = block(17, 0.12, 0.8, null, { r: 0.05, material: mat('#1a1a1a') });
    b.rotation.y = i * Math.PI / 2 / 2;
    rotor.add(b);
  }
  g.add(rotor);
  const tail = new THREE.Group();
  tail.position.set(-12.2, 5.6, 0.3);
  tail.add(block(0.15, 3.2, 0.3, null, { r: 0.03, material: mat('#1a1a1a') }));
  g.add(tail);
  // Suchscheinwerfer nach unten + Positionslichter
  g.add(block(0.8, 0.5, 0.8, null, { x: 3.5, y: 1.6, r: 0.2, material: mat('#ffffff', { emissive: '#fff1c4', emissiveIntensity: 3 }) }));
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 6, 30, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#fff1c4', transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  cone.position.set(3.5, -13.5, 0);
  g.add(cone);
  const beamLight = new THREE.PointLight('#fff1c4', 60, 30, 1.2);
  beamLight.position.set(3.5, -2, 0);
  g.add(beamLight);
  const navR = block(0.4, 0.4, 0.4, null, { x: -12.2, y: 7.3, r: 0.1, material: mat('#ff2020', { emissive: '#ff2020', emissiveIntensity: 4 }), shadow: false });
  const navG = block(0.4, 0.4, 0.4, null, { x: 0, y: 5.8, z: 2.4, r: 0.1, material: mat('#20ff60', { emissive: '#20ff60', emissiveIntensity: 3 }), shadow: false });
  g.add(navR, navG);
  g.userData.update = (t) => {
    rotor.rotation.y = t * 22; tail.rotation.z = t * 30;
    navR.visible = Math.floor(t * 2) % 2 === 0;
    cone.visible = beamLight.visible = cone.getWorldPosition(new THREE.Vector3()).y > -5; // nur in der Luft
  };
  return g;
}

/** Sitzende Klötzchen-Katze, riesige starre Augen (blinzelt nie). Schaut in +z. */
export function cat({ color = '#f4a261', stripes = '#c76d2a' } = {}) {
  const g = G();
  const fur = mat(color, { roughness: 0.8 });
  g.add(block(1.3, 1.4, 1.6, null, { y: 0.75, z: -0.2, r: 0.3, material: fur }));        // Körper (sitzend)
  for (const x of [-0.35, 0.35]) g.add(block(0.32, 0.6, 0.35, null, { x, y: 0.3, z: 0.5, r: 0.1, material: fur })); // Vorderpfoten
  const head = G();
  head.position.set(0, 1.85, 0.25);
  head.add(block(1.5, 1.2, 1.2, null, { r: 0.3, material: fur }));
  for (const x of [-0.48, 0.48]) {
    const ear = block(0.4, 0.5, 0.25, null, { x, y: 0.7, r: 0.05, material: fur });
    ear.rotation.z = x > 0 ? -0.35 : 0.35;
    head.add(ear);
    head.add(block(0.16, 0.24, 0.05, '#ffb4c1', { x: x * 0.95, y: 0.66, z: 0.13, r: 0.02 }));
  }
  for (let i = 0; i < 3; i++) head.add(block(0.14, 0.32, 0.05, null, { x: -0.2 + i * 0.2, y: 0.45, z: 0.6, r: 0.02, material: mat(stripes) }));
  // Gesicht: grüne, weit aufgerissene Augen mit schmalen Pupillen
  const c = document.createElement('canvas'); c.width = 256; c.height = 160;
  const q = c.getContext('2d');
  for (const x of [70, 186]) {
    q.fillStyle = '#9be35a'; q.strokeStyle = '#1b1b1b'; q.lineWidth = 6;
    q.beginPath(); q.arc(x, 62, 40, 0, Math.PI * 2); q.fill(); q.stroke();
    q.fillStyle = '#111'; q.beginPath(); q.ellipse(x, 62, 9, 32, 0, 0, Math.PI * 2); q.fill();
    q.fillStyle = '#fff'; q.beginPath(); q.arc(x + 14, 46, 8, 0, Math.PI * 2); q.fill();
  }
  q.fillStyle = '#ff8fab'; q.beginPath(); q.moveTo(116, 112); q.lineTo(140, 112); q.lineTo(128, 126); q.closePath(); q.fill();
  q.strokeStyle = '#1b1b1b'; q.lineWidth = 4;
  q.beginPath(); q.moveTo(128, 126); q.quadraticCurveTo(116, 142, 104, 134); q.moveTo(128, 126); q.quadraticCurveTo(140, 142, 152, 134); q.stroke();
  q.lineWidth = 3; for (const d of [-1, 1]) for (const k of [0, 1]) { q.beginPath(); q.moveTo(128 + d * 34, 120 + k * 10); q.lineTo(128 + d * 120, 112 + k * 22); q.stroke(); }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.875), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.5 }));
  face.position.set(0, -0.05, 0.61);
  head.add(face);
  g.add(head);
  const tail = G(); tail.position.set(0, 0.4, -1.0);
  tail.add(block(0.25, 1.4, 0.25, null, { y: 0.7, r: 0.1, material: fur }));
  g.add(tail);
  g.userData.update = (t) => { tail.rotation.z = Math.sin(t * 2.2) * 0.4; tail.rotation.x = -0.4; head.rotation.z = Math.sin(t * 0.9) * 0.04; };
  return g;
}

/** Riesige schwebende Pizza (Durchmesser ≈ 12). */
export function pizza({ seed = 'pizza' } = {}) {
  const g = G();
  const r = rng(seed);
  const crust = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.0, 0.7, 40), mat('#d99a4e', { roughness: 0.8 }));
  crust.position.y = 0.35; g.add(crust);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(6.0, 0.45, 10, 48), mat('#c98235', { roughness: 0.8 }));
  rim.rotation.x = Math.PI / 2; rim.position.y = 0.72; g.add(rim);
  const cheese = new THREE.Mesh(new THREE.CylinderGeometry(5.7, 5.7, 0.12, 40), mat('#ffd166', { roughness: 0.6 }));
  cheese.position.y = 0.76; g.add(cheese);
  for (let i = 0; i < 16; i++) {
    const a = r.range(0, Math.PI * 2), d = Math.sqrt(r.range(0.02, 1)) * 4.8;
    const pep = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.14, 16), mat('#c0392b', { roughness: 0.6 }));
    pep.position.set(Math.cos(a) * d, 0.86, Math.sin(a) * d); g.add(pep);
  }
  for (let i = 0; i < 10; i++) {
    const a = r.range(0, Math.PI * 2), d = r.range(1, 5);
    g.add(block(0.5, 0.18, 0.3, '#2d6a4f', { x: Math.cos(a) * d, y: 0.88, z: Math.sin(a) * d, r: 0.05 }));
  }
  // tropfender Käse an der Seite
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2 + 0.3; g.add(block(0.5, 0.9, 0.2, '#ffd166', { x: Math.cos(a) * 6.1, y: 0.2, z: Math.sin(a) * 6.1, r: 0.15 })); }
  g.userData.update = (t) => { g.rotation.z = Math.sin(t * 0.9) * 0.05; g.rotation.x = Math.sin(t * 0.7 + 1) * 0.04; };
  return g;
}

/** Umzugswagen mit Aufschrift. Fahrtrichtung +x. */
export function movingTruck({ color = '#f4f1de', text = 'MOVING CO.' } = {}) {
  const g = G();
  g.add(block(9, 5, 4, null, { x: -1.5, y: 3.6, r: 0.2, material: mat(color) }));
  g.add(block(3.2, 3.4, 3.8, null, { x: 4.6, y: 2.8, r: 0.3, material: mat('#3a86ff') }));
  g.add(block(0.2, 1.4, 3.2, null, { x: 6.2, y: 3.4, r: 0.05, material: mat('#0e1a2b', { roughness: 0.1, metalness: 0.4 }) }));
  for (const z of [-2.03, 2.03]) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 2.2), new THREE.MeshStandardMaterial({ map: textTexture(text, { w: 1024, h: 300, bg: color, fg: '#e63946', font: '900 150px sans-serif' }) }));
    s.position.set(-1.5, 3.8, z); if (z < 0) s.rotation.y = Math.PI; g.add(s);
  }
  for (const x of [-4.5, -2.5, 4.6]) for (const z of [-1.8, 1.8]) {
    const w = cylinder(0.85, 0.85, 0.6, '#111', { x, y: 0.85, z, seg: 16 }); w.rotation.x = Math.PI / 2; g.add(w);
  }
  return g;
}

/** Umzugskarton(s). */
export function boxes({ seed = 'boxes', count = 4 } = {}) {
  const g = G();
  const r = rng(seed);
  let y = 0;
  for (let i = 0; i < count; i++) {
    const w = r.range(1.4, 2), h = r.range(1, 1.5);
    const b = block(w, h, w * 0.8, '#c8a165', { x: r.range(-0.3, 0.3) + (i % 2 ? 2.2 : 0), y: (i % 2 ? 0 : y) + h / 2, r: 0.04 });
    b.rotation.y = r.range(-0.3, 0.3);
    g.add(b);
    g.add(block(w * 0.15, 0.02, w * 0.82, '#a07b45', { x: b.position.x, y: (i % 2 ? 0 : y) + h + 0.01, r: 0 }));
    if (!(i % 2)) y += h;
  }
  return g;
}

/** Handy liegt flach auf dem Boden, Bildschirm leuchtet nach oben. */
export function groundPhone() {
  const g = G();
  g.add(block(0.8, 0.12, 1.5, '#111', { y: 0.06, r: 0.04 }));
  const scr = new THREE.MeshBasicMaterial({ color: '#7fd3ff', toneMapped: false });
  scr.color.multiplyScalar(1.6);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 1.34), scr);
  m.rotation.x = -Math.PI / 2; m.position.y = 0.13;
  g.add(m);
  const l = new THREE.PointLight('#7fd3ff', 10, 6, 1.6);
  l.position.y = 0.8;
  g.add(l);
  g.rotation.y = 0.4;
  return g;
}

import { telephone, nameBadge } from './hotel.js';
import { silbon, farmhouse } from './silbon.js';
import { standMirror } from './shower.js';
import { teddy, robot, robotCar, dino, toySoldier, meetingBoard, toyAudience, blanketLump, securityCam, toyPackage, toyBox } from './toys.js';

export const PROPS = {
  silbon, farmhouse,
  teddy, robot, robot_car: robotCar, dino, toy_soldier: toySoldier, meeting_board: meetingBoard, toy_audience: toyAudience,
  blanket_lump: blanketLump, security_cam: securityCam, toy_package: toyPackage, toy_box: toyBox,
  ground_phone: groundPhone, telephone, name_badge: nameBadge, mirror: standMirror,
  cat, pizza, moving_truck: movingTruck, boxes,
  helicopter,
  sports_car: sportsCar, money_stack: moneyStack, gold_bars: goldBars, palm, throne,
  tree, lamp_post: lampPost, bench, car, sign, money_jar: moneyJar, coins, coin: (o) => coins({ ...o, count: 1 }),
  money_bag: moneyBag, banana, banana_peel: (o) => banana({ ...o, peel: true }), dog, cloud,
  potato_cloud: (o) => cloud({ ...o, shape: 'potato' }), table, desk, chair, podium, sofa, tv, plant, fountain, statue,
  flag, cake, trash_can: trashCan, books: bookStack, ball, phone, fence, counter, shelf, bed,
  treasure_map: treasureMap, chest, treasure_chest: chest, golden_key: goldenKey, big_button: bigButton,
  longship, campfire, barrel, haystack, wheat_field: wheatField, feast_table: feastTable, weapon_pile: weaponPile,
};
