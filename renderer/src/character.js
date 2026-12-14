// Klötzchenfiguren: Kopf, Rumpf, 2 Arme, 2 Beine – eigener Stil, keine fremden Assets.
// Die Figur steht mit den Füßen auf y=0 und schaut in +z-Richtung.
import * as THREE from 'three';
import { block, cylinder, mat, rng, clamp } from './util.js';

const SKIN = ['#f6d7b0', '#eac086', '#d8a26e', '#c68642', '#8d5524', '#5c3a1e', '#ffdbac', '#f1c27d'];
const SHIRT = ['#e63946', '#457b9d', '#2a9d8f', '#f4a261', '#9b5de5', '#00bbf9', '#f15bb5', '#43aa8b', '#ffbe0b', '#3a86ff', '#fb5607', '#8338ec'];
const PANTS = ['#1d3557', '#264653', '#3d405b', '#495057', '#6c584c', '#22223b', '#2b2d42', '#5e548e'];
const HAIR = ['#2b1b10', '#4a2c17', '#7b4b2a', '#c68b59', '#e8c07d', '#111111', '#a33b20', '#6b6b6b'];
const HAIR_STYLES = ['short', 'short', 'spiky', 'long', 'cap', 'bald', 'ponytail', 'curly'];

// ---------------- Gesichter (Canvas-Texturen, gecacht) ----------------
const faceCache = new Map();

function drawFace(expr, blink) {
  const S = 256;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const ink = '#1b1b1b';
  const eyeY = expr === 'shocked' ? 100 : 108;

  // Augen
  for (const ex of [86, 170]) {
    if (blink) {
      g.strokeStyle = ink;
      g.lineWidth = 9;
      g.beginPath();
      g.moveTo(ex - 16, eyeY + 4);
      g.lineTo(ex + 16, eyeY + 4);
      g.stroke();
    } else if (expr === 'laugh') {
      g.strokeStyle = ink; // zugekniffene ^ ^ Augen
      g.lineWidth = 10;
      g.beginPath();
      g.moveTo(ex - 18, eyeY + 10);
      g.lineTo(ex, eyeY - 8);
      g.lineTo(ex + 18, eyeY + 10);
      g.stroke();
    } else {
      const rx = expr === 'shocked' ? 17 : 13;
      const ry = expr === 'shocked' ? 22 : 19;
      g.fillStyle = ink;
      g.beginPath();
      g.ellipse(ex, eyeY, rx, ry, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.arc(ex + 4, eyeY - 7, 5, 0, Math.PI * 2);
      g.fill();
    }
  }

  // Augenbrauen
  g.strokeStyle = ink;
  g.lineWidth = 9;
  const brow = (x1, y1, x2, y2) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  if (expr === 'grumpy') { brow(64, 66, 104, 82); brow(192, 66, 152, 82); }
  else if (expr === 'shocked') { brow(66, 56, 104, 50); brow(152, 50, 190, 56); }
  else if (expr === 'sad') { brow(66, 80, 104, 68); brow(152, 68, 190, 80); }
  else { brow(68, 74, 102, 70); brow(154, 70, 188, 74); }

  // Mund
  g.lineWidth = 9;
  g.fillStyle = ink;
  const mouthOpen = (w, h, y) => {
    g.beginPath();
    g.moveTo(128 - w, y);
    g.quadraticCurveTo(128, y + h * 2, 128 + w, y);
    g.closePath();
    g.fill();
    g.fillStyle = '#e05a6a';
    g.beginPath();
    g.ellipse(128, y + h * 0.75, w * 0.45, h * 0.35, 0, 0, Math.PI * 2);
    g.fill();
  };
  switch (expr) {
    case 'happy':
      g.beginPath(); g.arc(128, 150, 36, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); break;
    case 'laugh':
      mouthOpen(42, 30, 160); break;
    case 'talk':
      mouthOpen(22, 16, 168); break;
    case 'shocked':
      g.beginPath(); g.ellipse(128, 182, 18, 24, 0, 0, Math.PI * 2); g.fill(); break;
    case 'grumpy':
    case 'sad':
      g.beginPath(); g.arc(128, 205, 30, 1.2 * Math.PI, 1.8 * Math.PI); g.stroke(); break;
    default: // neutral: leichtes Lächeln
      g.beginPath(); g.arc(128, 160, 26, 0.22 * Math.PI, 0.78 * Math.PI); g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function faceMaterial(expr, blink) {
  const key = `${expr}|${blink}`;
  if (!faceCache.has(key)) {
    faceCache.set(key, new THREE.MeshBasicMaterial({ map: drawFace(expr, blink), transparent: true, depthWrite: false }));
  }
  return faceCache.get(key);
}

// ---------------- Aussehen ----------------
export function resolveLook(id, role = '', look = {}) {
  const r = rng(`look:${id}`);
  const kid = /kid|child|boy|girl|student/i.test(role);
  return {
    skin: look.skin || r.pick(SKIN),
    shirt: look.shirt || r.pick(SHIRT),
    pants: look.pants || r.pick(PANTS),
    hair: look.hair || r.pick(HAIR),
    hair_style: look.hair_style || (/mayor|grandpa|old/i.test(role) ? 'bald' : r.pick(HAIR_STYLES)),
    face: look.face || (/mayor/i.test(role) ? 'grumpy' : 'neutral'),
    accessory: look.accessory || (r.chance(0.15) ? r.pick(['glasses', 'cap']) : null),
    scale: kid ? 0.82 : 1.0,
  };
}

function addHair(head, style, color) {
  const hm = mat(color, { roughness: 0.9 });
  const add = (w, h, d, x, y, z) => head.add(block(w, h, d, null, { x, y, z, r: 0.08, material: hm }));
  switch (style) {
    case 'bald': break;
    case 'spiky':
      add(1.42, 0.25, 1.42, 0, 0.72, 0);
      for (let i = 0; i < 5; i++) add(0.3, 0.45, 0.3, -0.5 + i * 0.25, 0.95, (i % 2) * 0.3 - 0.15);
      break;
    case 'long':
      add(1.42, 0.3, 1.42, 0, 0.72, 0);
      add(1.42, 1.3, 0.3, 0, 0.1, -0.62);
      add(0.25, 1.0, 1.2, -0.68, 0.2, -0.05);
      add(0.25, 1.0, 1.2, 0.68, 0.2, -0.05);
      break;
    case 'ponytail':
      add(1.42, 0.3, 1.42, 0, 0.72, 0);
      add(0.4, 0.9, 0.35, 0, 0.2, -0.85);
      break;
    case 'curly':
      for (let i = 0; i < 9; i++) add(0.5, 0.45, 0.5, -0.5 + (i % 3) * 0.5, 0.78, -0.5 + Math.floor(i / 3) * 0.5);
      break;
    case 'cap':
      head.add(block(1.44, 0.4, 1.44, null, { y: 0.78, r: 0.12, material: mat(color === '#111111' ? '#d62828' : '#1d4ed8') }));
      head.add(block(1.1, 0.1, 0.7, null, { y: 0.6, z: 0.9, r: 0.04, material: mat(color === '#111111' ? '#d62828' : '#1d4ed8') }));
      break;
    default: // short
      add(1.42, 0.3, 1.42, 0, 0.72, 0);
      add(1.42, 0.5, 0.25, 0, 0.45, -0.6);
  }
}

function addAccessory(head, acc) {
  if (!acc) return;
  if (acc === 'top_hat') {
    head.add(cylinder(0.95, 0.95, 0.08, '#111', { y: 0.72, seg: 20 }));
    head.add(cylinder(0.6, 0.6, 1.1, '#111', { y: 1.3, seg: 20 }));
    head.add(cylinder(0.62, 0.62, 0.16, '#b91c1c', { y: 0.86, seg: 20 }));
  } else if (acc === 'glasses') {
    const fm = mat('#111111');
    for (const x of [-0.3, 0.3]) head.add(block(0.42, 0.3, 0.05, null, { x, y: 0.08, z: 0.68, r: 0.02, material: fm }));
    head.add(block(0.2, 0.05, 0.05, null, { y: 0.12, z: 0.68, r: 0, material: fm }));
  } else if (acc === 'crown') {
    head.add(cylinder(0.65, 0.65, 0.35, '#facc15', { y: 0.9, seg: 8, material: mat('#facc15', { metalness: 0.6, roughness: 0.3 }) }));
  } else if (acc === 'cap') {
    addHair(head, 'cap', '#333');
  } else if (acc === 'bow') {
    head.add(block(0.6, 0.3, 0.2, '#f15bb5', { x: 0.45, y: 0.75, z: 0.1, r: 0.08 }));
  }
}

// ---------------- Figur ----------------
export class Character {
  constructor(id, { role = '', look = {} } = {}) {
    this.id = id;
    this.look = resolveLook(id, role, look);
    this.seed = rng(`anim:${id}`)() * 100;
    const L = this.look;

    this.root = new THREE.Group();       // Position in der Welt
    this.body = new THREE.Group();       // für Hüpfen/Lehnen
    this.root.add(this.body);
    this.root.scale.setScalar(L.scale);

    const skin = mat(L.skin, { roughness: 0.6 });
    const shirt = mat(L.shirt);
    const pants = mat(L.pants);

    // Beine (Drehpunkt an der Hüfte)
    this.legs = [-0.5, 0.5].map((x) => {
      const pivot = new THREE.Group();
      pivot.position.set(x, 2.0, 0);
      pivot.add(block(0.96, 1.6, 0.96, null, { y: -0.8, material: pants }));
      pivot.add(block(0.98, 0.4, 1.06, null, { y: -1.8, z: 0.04, material: mat('#2b2b2b') })); // Schuh
      this.body.add(pivot);
      return pivot;
    });

    // Rumpf
    this.body.add(block(2.0, 2.0, 1.0, null, { y: 3.0, material: shirt }));
    this.body.add(block(2.02, 0.22, 1.02, null, { y: 2.08, material: pants, r: 0.03 })); // Gürtel

    // Arme (Drehpunkt an der Schulter); Index 0 = linker Arm (+x), 1 = rechter Arm (-x)
    this.arms = [1.5, -1.5].map((x) => {
      const pivot = new THREE.Group();
      pivot.position.set(x, 3.8, 0);
      pivot.add(block(0.96, 0.9, 0.96, null, { y: -0.35, material: shirt }));
      pivot.add(block(0.9, 1.15, 0.9, null, { y: -1.35, material: skin }));
      this.body.add(pivot);
      return pivot;
    });

    // Kopf
    this.neck = new THREE.Group();
    this.neck.position.set(0, 4.0, 0);
    this.body.add(this.neck);
    this.head = new THREE.Group();
    this.head.position.y = 0.72;
    this.neck.add(this.head);
    this.head.add(block(1.36, 1.36, 1.36, null, { r: 0.22, material: skin }));
    this.face = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), faceMaterial(L.face, false));
    this.face.position.z = 0.685;
    this.head.add(this.face);
    addHair(this.head, L.hair_style, L.hair);
    addAccessory(this.head, L.accessory);

    this.root.traverse((o) => { if (o.isMesh && o !== this.face) o.castShadow = true; });
  }

  /** Höhe des Kopfes über dem Boden (für Kamera-Nahaufnahmen). */
  get headHeight() { return 4.72 * this.look.scale; }

  setFace(expr, t) {
    const blink = (t + this.seed) % 3.7 < 0.13 && expr !== 'laugh';
    this.face.material = faceMaterial(expr, blink);
  }

  /**
   * Pose für Aktion `action` zur Szenenzeit t (Sekunden) setzen.
   * Fortbewegung (walk/run) verschiebt root nicht – das macht der Regisseur.
   */
  pose(action, t) {
    const T = t + this.seed;
    const [armL, armR] = this.arms;
    const [legL, legR] = this.legs;
    // Grundhaltung
    for (const p of [armL, armR, legL, legR, this.neck]) p.rotation.set(0, 0, 0);
    this.body.position.set(0, 0, 0);
    this.body.rotation.set(0, 0, 0);
    armL.rotation.z = 0.06;
    armR.rotation.z = -0.06;
    let face = this.look.face;

    switch (action) {
      case 'walk':
      case 'run': {
        const fast = action === 'run';
        const f = fast ? 13 : 8.5;
        const amp = fast ? 0.95 : 0.6;
        const s = Math.sin(T * f);
        legL.rotation.x = s * amp;
        legR.rotation.x = -s * amp;
        armL.rotation.x = -s * amp * 0.9;
        armR.rotation.x = s * amp * 0.9;
        this.body.position.y = Math.abs(Math.cos(T * f)) * (fast ? 0.22 : 0.12);
        this.body.rotation.x = fast ? 0.18 : 0.03;
        if (face === 'neutral' && fast) face = 'shocked';
        break;
      }
      case 'wave': {
        armR.rotation.z = -2.75 + Math.sin(T * 9) * 0.35;
        armR.rotation.x = -0.15;
        this.neck.rotation.z = Math.sin(T * 2) * 0.06;
        this.body.position.y = Math.abs(Math.sin(T * 3)) * 0.05;
        face = face === 'grumpy' ? 'happy' : (face === 'neutral' ? 'happy' : face);
        break;
      }
      case 'point': {
        armR.rotation.x = -1.55;
        armR.rotation.y = 0.1;
        armL.rotation.z = 0.12;
        this.neck.rotation.y = -0.08;
        this.body.rotation.y = Math.sin(T * 1.5) * 0.04;
        break;
      }
      case 'jump':
      case 'cheer': {
        const p = (T * 1.5) % 1;
        const h = Math.sin(p * Math.PI);
        this.body.position.y = h * (action === 'jump' ? 1.6 : 0.6);
        const up = 2.6 + Math.sin(T * 12) * 0.2;
        armL.rotation.z = action === 'cheer' ? up : 0.4 + h * 2.2;
        armR.rotation.z = action === 'cheer' ? -up : -0.4 - h * 2.2;
        legL.rotation.x = -h * 0.5;
        legR.rotation.x = -h * 0.3;
        face = 'happy';
        if (action === 'cheer') face = 'laugh';
        break;
      }
      case 'shocked': {
        const shake = Math.sin(T * 40) * 0.03;
        armL.rotation.z = 2.3 + shake;
        armR.rotation.z = -2.3 - shake;
        armL.rotation.x = armR.rotation.x = -0.4;
        this.body.rotation.x = -0.12;
        this.body.position.y = Math.max(0, Math.sin(clamp(t * 4) * Math.PI) * 0.5);
        this.neck.rotation.x = -0.1;
        face = 'shocked';
        break;
      }
      case 'talk': {
        armL.rotation.x = -0.5 + Math.sin(T * 3.1) * 0.3;
        armL.rotation.z = 0.25;
        armR.rotation.x = -0.4 + Math.sin(T * 2.3 + 1) * 0.35;
        armR.rotation.z = -0.25;
        this.neck.rotation.x = Math.sin(T * 5) * 0.06;
        this.neck.rotation.y = Math.sin(T * 0.9) * 0.15;
        face = Math.sin(T * 14) > 0 ? 'talk' : (face === 'grumpy' ? 'grumpy' : 'neutral');
        break;
      }
      case 'laugh': {
        const b = Math.abs(Math.sin(T * 11));
        this.body.position.y = b * 0.12;
        this.body.rotation.x = -0.12 - b * 0.05;
        this.neck.rotation.x = -0.25;
        armL.rotation.x = armR.rotation.x = -0.7;
        armL.rotation.z = -0.35;
        armR.rotation.z = 0.35;
        face = 'laugh';
        break;
      }
      case 'angry': {
        armL.rotation.x = armR.rotation.x = -1.3;
        armL.rotation.z = -0.9;
        armR.rotation.z = 0.9;
        this.neck.rotation.y = Math.sin(T * 1.3) * 0.1;
        this.body.position.y = Math.abs(Math.sin(T * 6)) * 0.03;
        face = 'grumpy';
        break;
      }
      case 'sad': {
        this.neck.rotation.x = 0.3;
        this.body.rotation.x = 0.08;
        armL.rotation.z = 0.02;
        armR.rotation.z = -0.02;
        face = 'sad';
        break;
      }
      case 'sit': {
        legL.rotation.x = legR.rotation.x = -1.55;
        this.body.position.y = -1.0;
        armL.rotation.x = armR.rotation.x = -0.5;
        this.neck.rotation.y = Math.sin(T * 0.7) * 0.12;
        break;
      }
      case 'dance': {
        const s = Math.sin(T * 7);
        this.body.position.y = Math.abs(s) * 0.25;
        this.body.rotation.z = s * 0.12;
        armL.rotation.z = 1.8 + s * 0.6;
        armR.rotation.z = -1.8 + s * 0.6;
        legL.rotation.x = Math.max(0, s) * 0.6;
        legR.rotation.x = Math.max(0, -s) * 0.6;
        face = 'happy';
        break;
      }
      default: { // idle: atmen, leicht schwanken, umschauen
        this.body.position.y = Math.sin(T * 2.2) * 0.03;
        armL.rotation.z = 0.06 + Math.sin(T * 1.7) * 0.03;
        armR.rotation.z = -0.06 - Math.sin(T * 1.9) * 0.03;
        this.neck.rotation.y = Math.sin(T * 0.6) * 0.18;
      }
    }
    this.setFace(face, t);
  }
}
