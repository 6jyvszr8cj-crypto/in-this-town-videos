// Gemeinsame Hilfsfunktionen: reproduzierbarer Zufall, Easing, Mesh-Bausteine.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function hashString(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return (h >>> 0) || 1;
}

/** Reproduzierbarer Zufallsgenerator (gleicher Seed → gleiche Figuren/Städte). */
export function rng(seed) {
  let a = typeof seed === 'string' ? hashString(seed) : seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.range = (lo, hi) => lo + (hi - lo) * next();
  next.int = (lo, hi) => Math.floor(next.range(lo, hi + 1));
  next.pick = (arr) => arr[Math.floor(next() * arr.length)];
  next.chance = (p) => next() < p;
  return next;
}

export const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOut = (t) => 1 - Math.pow(1 - t, 3);

// ---------- Materialien (gecacht, damit gleiche Farben geteilt werden) ----------
const matCache = new Map();
export function mat(color, opts = {}) {
  const key = JSON.stringify([color, opts]);
  if (!matCache.has(key)) {
    matCache.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.72, metalness: 0.0, ...opts }));
  }
  return matCache.get(key);
}

const geoCache = new Map();
function roundedGeo(w, h, d, r) {
  const key = [w, h, d, r].map((v) => v.toFixed(3)).join('|');
  if (!geoCache.has(key)) {
    const radius = Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001);
    geoCache.set(key, radius > 0.005 ? new RoundedBoxGeometry(w, h, d, 2, radius) : new THREE.BoxGeometry(w, h, d));
  }
  return geoCache.get(key);
}

/** Quader mit leicht abgerundeten Kanten – der Grundbaustein des Klötzchen-Stils. */
export function block(w, h, d, color, { x = 0, y = 0, z = 0, r = 0.06, shadow = true, material } = {}) {
  const m = new THREE.Mesh(roundedGeo(w, h, d, r), material || mat(color));
  m.position.set(x, y, z);
  m.castShadow = shadow;
  m.receiveShadow = true;
  return m;
}

export function cylinder(rt, rb, h, color, { x = 0, y = 0, z = 0, seg = 16, material } = {}) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), material || mat(color));
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/** Text auf eine Fläche malen (Schilder, Plakate). */
export function textTexture(text, { w = 512, h = 256, bg = '#ffffff', fg = '#222222', font = 'bold 72px sans-serif' } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  g.fillStyle = fg;
  g.font = font;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const lines = String(text).split('\n');
  const lh = parseInt(font.match(/(\d+)px/)[1], 10) * 1.1;
  lines.forEach((ln, i) => g.fillText(ln, w / 2, h / 2 + (i - (lines.length - 1) / 2) * lh));
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
