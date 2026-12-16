// Klötzchenfiguren: Kopf, Rumpf, 2 Arme, 2 Beine – eigener Stil, keine fremden Assets.
// Die Figur steht mit den Füßen auf y=0 und schaut in +z-Richtung.
import * as THREE from 'three';
import { block, cylinder, mat, rng, clamp, easeOut, lerp } from './util.js';

const SKIN = ['#f6d7b0', '#eac086', '#d8a26e', '#c68642', '#8d5524', '#5c3a1e', '#ffdbac', '#f1c27d'];
const SHIRT = ['#e63946', '#457b9d', '#2a9d8f', '#f4a261', '#9b5de5', '#00bbf9', '#f15bb5', '#43aa8b', '#ffbe0b', '#3a86ff', '#fb5607', '#8338ec'];
const PANTS = ['#1d3557', '#264653', '#3d405b', '#495057', '#6c584c', '#22223b', '#2b2d42', '#5e548e'];
const HAIR = ['#2b1b10', '#4a2c17', '#7b4b2a', '#c68b59', '#e8c07d', '#111111', '#a33b20', '#6b6b6b'];
const HAIR_STYLES = ['short', 'short', 'spiky', 'long', 'cap', 'bald', 'ponytail', 'curly'];

// ---------------- Gesichter (Canvas-Texturen, gecacht) ----------------
const faceCache = new Map();

export function drawFace(expr, blink, rim = false) {
  // 512 px (Zeichnung in 256er-Koordinaten): scharf auch in großen Nahaufnahmen
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  g.scale(2, 2);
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
    } else if (expr === 'closed') { // fest zugekniffen
      g.strokeStyle = ink; g.lineWidth = 11;
      g.beginPath(); g.moveTo(ex - 20, eyeY + 2); g.lineTo(ex + 20, eyeY + 6); g.stroke();
      g.lineWidth = 6;
      for (const d of [-14, 0, 14]) { g.beginPath(); g.moveTo(ex + d, eyeY + 6); g.lineTo(ex + d * 1.3, eyeY + 18); g.stroke(); }
    } else if (expr === 'stare' || expr === 'strain' || expr === 'look_left' || expr === 'look_right') { // weit aufgerissen, Weiß um die Pupille
      const twitch = expr === 'strain' && ex > 128;
      const R = twitch ? 20 : 27;
      const px = expr === 'look_left' ? -15 : expr === 'look_right' ? 15 : 0; // Pupillen wandern zur Seite
      g.fillStyle = '#ffffff'; g.strokeStyle = ink; g.lineWidth = 6;
      g.beginPath(); g.ellipse(ex, eyeY - 2, R, twitch ? 14 : R, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = ink; g.beginPath(); g.arc(ex + px, eyeY - 2, px ? 10 : 8, 0, Math.PI * 2); g.fill();
      if (expr === 'strain') { g.strokeStyle = '#e63946'; g.lineWidth = 2.5; for (const a of [0.3, 1.2, 2.4, 3.6]) { g.beginPath(); g.moveTo(ex + Math.cos(a) * R * 0.95, eyeY - 2 + Math.sin(a) * R * 0.6); g.lineTo(ex + Math.cos(a) * R * 0.5, eyeY - 2 + Math.sin(a) * R * 0.35); g.stroke(); } }
    } else if (expr === 'disgust') { // zusammengekniffen: > <
      g.strokeStyle = ink; g.lineWidth = 9;
      const d = ex < 128 ? 1 : -1;
      g.beginPath(); g.moveTo(ex - 16 * d, eyeY - 10); g.lineTo(ex + 14 * d, eyeY + 2); g.lineTo(ex - 16 * d, eyeY + 12); g.stroke();
    } else if (expr === 'cry') { // zugekniffene, nach unten gebogene Augen
      g.strokeStyle = ink; g.lineWidth = 10;
      g.beginPath(); g.moveTo(ex - 20, eyeY - 4); g.quadraticCurveTo(ex, eyeY + 14, ex + 20, eyeY - 4); g.stroke();
    } else if (expr === 'laugh') {
      g.strokeStyle = ink; // zugekniffene ^ ^ Augen
      g.lineWidth = 10;
      g.beginPath();
      g.moveTo(ex - 18, eyeY + 10);
      g.lineTo(ex, eyeY - 8);
      g.lineTo(ex + 18, eyeY + 10);
      g.stroke();
    } else if (expr === 'derp') { // Glupschaugen: links riesig, rechts klein, Pupillen schielen
      const big = ex < 128;
      const R = big ? 30 : 18;
      g.fillStyle = '#ffffff'; g.strokeStyle = ink; g.lineWidth = 6;
      g.beginPath(); g.arc(ex, eyeY - (big ? 6 : -4), R, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = ink;
      g.beginPath(); g.arc(ex + (big ? 12 : -7), eyeY - (big ? 2 : -8), big ? 9 : 7, 0, Math.PI * 2); g.fill();
    } else if (expr === 'shadow') { // nur rot glühende Schlitze
      g.save(); g.shadowColor = '#ff1a1a'; g.shadowBlur = 30; g.fillStyle = '#ff2a2a';
      const dir = ex < 128 ? 1 : -1;
      g.beginPath(); g.moveTo(ex - 26, eyeY - 6 - dir * 6); g.lineTo(ex + 26, eyeY - 6 + dir * 6); g.lineTo(ex + 18, eyeY + 6); g.lineTo(ex - 18, eyeY + 6); g.closePath(); g.fill();
      g.restore();
    } else if (expr === 'creepy') { // runde, rot glühende Augen
      g.save(); g.shadowColor = '#ff1a1a'; g.shadowBlur = 28; g.fillStyle = '#ff2a2a';
      g.beginPath(); g.ellipse(ex, eyeY - 2, 17, 12, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffd0d0'; g.beginPath(); g.arc(ex, eyeY - 2, 4, 0, Math.PI * 2); g.fill();
      g.restore();
    } else if (expr === 'smug') { // halb geschlossene Lider
      g.fillStyle = ink;
      g.beginPath();
      g.ellipse(ex, eyeY + 4, 14, 13, 0, 0, Math.PI);
      g.fill();
      g.strokeStyle = ink; g.lineWidth = 8;
      g.beginPath(); g.moveTo(ex - 18, eyeY + 2); g.lineTo(ex + 18, eyeY + 2); g.stroke();
    } else if (expr === 'mog' || expr === 'evil' || expr === 'admin') { // schmale, leuchtende Augen
      const glow = { mog: '#ffd60a', evil: '#ff3b1f', admin: '#38f6ff' }[expr];
      g.save();
      g.shadowColor = glow; g.shadowBlur = 24;
      g.fillStyle = glow;
      g.beginPath();
      const dir = ex < 128 ? 1 : -1; // innen tiefer → böser Blick
      g.moveTo(ex - 22, eyeY - 2 - dir * 4);
      g.lineTo(ex + 22, eyeY - 2 + dir * 4);
      g.lineTo(ex + 16, eyeY + 10);
      g.lineTo(ex - 16, eyeY + 10);
      g.closePath();
      g.fill();
      g.fillStyle = '#ffffff';
      g.fillRect(ex - 4, eyeY + 0, 8, 6);
      g.restore();
    } else {
      // glänzende Cartoon-Augen: Iris-Verlauf + großes und kleines Glanzlicht
      const rx = expr === 'shocked' ? 19 : 16.5;
      const ry = expr === 'shocked' ? 24 : 22;
      // heller Rand: Augen bleiben auf jeder Hautfarbe und hinter Brillen klar sichtbar
      g.fillStyle = rim ? '#ffffff' : 'rgba(255,255,255,0.55)';
      g.beginPath(); g.ellipse(ex, eyeY, rx + (rim ? 4.5 : 2.2), ry + (rim ? 4.5 : 2.2), 0, 0, Math.PI * 2); g.fill();
      const iris = g.createRadialGradient(ex, eyeY + 6, 1, ex, eyeY + 2, ry);
      iris.addColorStop(0, '#6b4528'); iris.addColorStop(0.5, '#2e1d12'); iris.addColorStop(1, ink);
      g.fillStyle = iris;
      g.beginPath();
      g.ellipse(ex, eyeY, rx, ry, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.ellipse(ex + 6, eyeY - 9, 7.5, 8.5, 0, 0, Math.PI * 2);
      g.fill();
      g.globalAlpha = 0.85;
      g.beginPath();
      g.arc(ex - 6, eyeY + 10, 3.4, 0, Math.PI * 2);
      g.fill();
      g.globalAlpha = 1;
    }
  }

  // rosige Wangen bei freundlichen Gesichtern
  if (['neutral', 'happy', 'laugh', 'talk', 'smile', 'cheer', 'shocked', 'worried'].includes(expr) || !expr) {
    g.fillStyle = 'rgba(255, 110, 120, 0.26)';
    for (const cx of [58, 198]) { g.beginPath(); g.ellipse(cx, 150, 19, 11, 0, 0, Math.PI * 2); g.fill(); }
  }

  // Augenbrauen
  g.strokeStyle = ink;
  g.lineWidth = 9;
  const brow = (x1, y1, x2, y2) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  if (expr === 'grumpy') { brow(64, 66, 104, 82); brow(192, 66, 152, 82); }
  else if (expr === 'shocked') { brow(66, 56, 104, 50); brow(152, 50, 190, 56); }
  else if (expr === 'stare' || expr === 'look_left' || expr === 'look_right') { brow(62, 60, 106, 62); brow(150, 62, 194, 60); }
  else if (expr === 'creepy') { g.lineWidth = 10; brow(60, 76, 106, 86); brow(196, 76, 150, 86); }
  else if (expr === 'strain' || expr === 'closed') { brow(62, 66, 106, 80); brow(194, 66, 150, 80); }
  else if (expr === 'disgust') { brow(62, 64, 106, 78); brow(194, 64, 150, 78); }
  else if (expr === 'sad' || expr === 'cry' || expr === 'worried') { brow(66, 80, 104, 64); brow(152, 64, 190, 80); }
  else if (expr === 'grin') { brow(64, 70, 104, 78); brow(192, 70, 152, 78); }
  else if (expr === 'smug') { brow(66, 72, 104, 72); brow(152, 62, 190, 54); }
  else if (expr === 'admin' || expr === 'shadow') { /* keine Brauen */ }
  else if (expr === 'derp') { brow(56, 52, 100, 62); brow(158, 86, 192, 80); }
  else if (expr === 'mog' || expr === 'evil') { g.lineWidth = 12; brow(60, 70, 106, 90); brow(196, 70, 150, 90); }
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
    case 'stare': case 'look_left': case 'look_right':
      g.beginPath(); g.moveTo(108, 178); g.lineTo(148, 178); g.stroke(); break;
    case 'creepy': // breites, geschlossenes Grinsen
      g.lineWidth = 8;
      g.beginPath(); g.moveTo(64, 150); g.quadraticCurveTo(128, 222, 192, 150); g.stroke();
      g.beginPath(); g.moveTo(64, 150); g.lineTo(58, 140); g.moveTo(192, 150); g.lineTo(198, 140); g.stroke(); break;
    case 'strain': // zusammengebissene Zähne
      g.fillStyle = '#ffffff'; g.fillRect(92, 160, 72, 30); g.strokeRect(92, 160, 72, 30);
      g.beginPath(); g.moveTo(92, 175); g.lineTo(164, 175); g.stroke(); break;
    case 'closed':
      g.beginPath(); g.arc(128, 200, 24, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke(); break;
    case 'cry': { // heulender, offener Mund + Tränenbäche
      g.beginPath(); g.moveTo(84, 200); g.quadraticCurveTo(128, 136, 172, 200); g.closePath(); g.fill();
      g.fillStyle = '#4cc9f0';
      for (const ex of [86, 170]) {
        g.beginPath(); g.moveTo(ex - 9, 120); g.lineTo(ex + 9, 120); g.lineTo(ex + 12, 250); g.lineTo(ex - 12, 250); g.closePath(); g.fill();
      }
      break;
    }
    case 'worried': { // zittriger Mund + Schweißtropfen
      g.beginPath(); g.moveTo(96, 188);
      for (let i = 1; i <= 8; i++) g.lineTo(96 + i * 8, 188 + (i % 2 ? -7 : 5));
      g.stroke();
      g.fillStyle = '#7fd3ff';
      g.beginPath(); g.moveTo(214, 40); g.quadraticCurveTo(232, 78, 214, 86); g.quadraticCurveTo(196, 78, 214, 40); g.fill();
      break;
    }
    case 'grin': // breites, unheimlich ruhiges Lächeln
      g.lineWidth = 9;
      g.beginPath(); g.moveTo(66, 150); g.quadraticCurveTo(128, 214, 190, 150); g.closePath();
      g.fillStyle = ink; g.fill();
      g.fillStyle = '#ffffff'; g.fillRect(84, 156, 88, 16);
      g.fillStyle = ink; for (let x = 98; x < 172; x += 14) g.fillRect(x, 156, 3, 16);
      break;
    case 'disgust': { // schiefer Wellenmund + grünlicher Schimmer
      g.lineWidth = 8;
      g.beginPath(); g.moveTo(92, 186); for (let i = 1; i <= 6; i++) g.lineTo(92 + i * 12, 186 + (i % 2 ? -9 : 4)); g.stroke();
      g.fillStyle = 'rgba(80, 200, 60, 0.18)'; g.fillRect(40, 196, 176, 50);
      break;
    }
    case 'admin': case 'shadow': break; // kein Mund
    case 'derp': { // breites Grinsen mit Zunge
      g.beginPath(); g.moveTo(72, 160); g.quadraticCurveTo(128, 232, 190, 150); g.closePath(); g.fill();
      g.fillStyle = '#ff6b8a'; g.beginPath(); g.ellipse(146, 196, 20, 24, 0.3, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffffff'; g.fillRect(92, 162, 14, 12); g.fillRect(150, 158, 14, 12);
      break;
    }
    case 'smug':
    case 'mog': // schiefes Grinsen
      g.beginPath(); g.moveTo(96, 170); g.quadraticCurveTo(140, 182, 170, 150); g.stroke(); break;
    case 'evil': { // breites Grinsen mit Zähnen
      g.beginPath(); g.moveTo(70, 150); g.quadraticCurveTo(128, 230, 186, 150); g.closePath(); g.fill();
      g.fillStyle = '#ffffff';
      for (let i = 0; i < 6; i++) g.fillRect(84 + i * 15, 154, 11, 14);
      break;
    }
    default: // neutral: leichtes Lächeln
      g.beginPath(); g.arc(128, 160, 26, 0.22 * Math.PI, 0.78 * Math.PI); g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function faceMaterial(expr, blink, rim = false) {
  const key = `${expr}|${blink}|${rim}`;
  if (!faceCache.has(key)) {
    faceCache.set(key, new THREE.MeshBasicMaterial({ map: drawFace(expr, blink, rim), transparent: true, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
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
    beard: look.beard || null,
    chain: look.chain || null,
    cape: look.cape || null,
    tie: look.tie || null,
    backpack: look.backpack || null,
    shoes: look.shoes || null,
    hoodie: !!look.hoodie,
    plastic: !!look.plastic,
    jacket: look.jacket || null,
    sole: look.sole || null,
    watch: look.watch || null,
    earring: look.earring || null,
    badge: look.badge || null,
    hood_color: look.hood_color || null,
    dirt: Math.max(0, Math.min(1, look.dirt || 0)), // 0 = sauber … 1 = total verwahrlost (Flecken, Falten, Strubbelhaar)
    scale: (kid ? 0.82 : 1.0) * (look.size || 1),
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
    case 'messy': { // verwuschelt: unregelmäßige Strähnen, Pony nach vorne
      add(1.44, 0.3, 1.44, 0, 0.72, 0);
      add(1.44, 0.55, 0.25, 0, 0.42, -0.62);
      const tufts = [[-0.45, 0.95, 0.3, 0.3], [0.05, 1.0, 0.25, -0.2], [0.45, 0.92, 0.2, 0.5], [-0.2, 0.98, -0.35, -0.4], [0.35, 0.95, -0.3, 0.3], [-0.55, 0.88, -0.1, 0.6]];
      for (const [x, y, z, rz] of tufts) { const b = block(0.42, 0.42, 0.42, null, { x, y, z, r: 0.1, material: hm }); b.rotation.set(rz * 0.5, rz, rz); head.add(b); }
      for (let i = 0; i < 3; i++) { const b = block(0.36, 0.3, 0.2, null, { x: -0.35 + i * 0.36, y: 0.55, z: 0.66, r: 0.08, material: hm }); b.rotation.z = (i - 1) * 0.35; head.add(b); }
      break;
    }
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

function addBeard(head, color) {
  if (!color) return;
  const m = mat(color, { roughness: 0.95 });
  head.add(block(1.3, 0.62, 0.32, null, { y: -0.62, z: 0.58, r: 0.12, material: m }));
  head.add(block(0.7, 0.45, 0.3, null, { y: -1.0, z: 0.56, r: 0.12, material: m }));
  for (const s of [-1, 1]) head.add(block(0.2, 0.7, 0.9, null, { x: s * 0.66, y: -0.3, z: 0.2, r: 0.06, material: m }));
  head.add(block(0.9, 0.16, 0.12, null, { y: -0.18, z: 0.69, r: 0.05, material: m })); // Schnurrbart
}

// Gegenstände in der Hand. Die Hand sitzt am Ende des Arms (y = -1.9 im Arm-Drehpunkt);
// Klingen zeigen in +z: bei hängendem Arm nach vorne, bei erhobenem Arm nach hinten (Ausholen).
function handItem(type) {
  const g = new THREE.Group();
  const steel = mat('#c9d1d9', { metalness: 0.8, roughness: 0.25 });
  const wood = mat('#8d5a3b');
  if (type === 'sword' || type === 'wooden_sword') {
    const blade = type === 'sword' ? steel : mat('#c49a6c');
    g.add(block(0.22, 0.22, 0.7, null, { z: 0, r: 0.04, material: mat('#4a2c17') }));          // Griff
    g.add(block(0.9, 0.18, 0.2, null, { z: 0.42, r: 0.04, material: type === 'sword' ? mat('#b8860b', { metalness: 0.6, roughness: 0.4 }) : wood })); // Parierstange
    g.add(block(0.3, 0.1, 2.6, null, { z: 1.85, r: 0.04, material: blade }));                // Klinge
  } else if (type === 'axe') {
    g.add(block(0.2, 0.2, 2.6, null, { z: 0.8, r: 0.05, material: wood }));
    g.add(block(0.14, 0.9, 0.7, null, { y: 0.35, z: 1.9, r: 0.06, material: steel }));
  } else if (type === 'phone') { // Handy, Bildschirm zeigt zum Gesicht, wenn der Arm angehoben ist
    g.add(block(0.62, 0.12, 1.15, null, { y: 0.05, z: 0.1, r: 0.05, material: mat('#111111') }));
    g.add(block(0.52, 0.02, 1.0, null, { y: 0.12, z: 0.1, r: 0, material: mat('#7fd3ff', { emissive: '#5ab4e8', emissiveIntensity: 0.9 }) }));
  } else if (type === 'handset') { // alter Telefonhörer, Muschel am Ohr wenn der Arm angehoben ist
    const bk = mat('#151515', { roughness: 0.35 });
    g.add(block(0.26, 0.24, 1.5, null, { z: 0.2, r: 0.1, material: bk }));
    g.add(block(0.5, 0.42, 0.42, null, { y: 0.12, z: -0.55, r: 0.16, material: bk }));
    g.add(block(0.5, 0.42, 0.42, null, { y: 0.12, z: 0.95, r: 0.16, material: bk }));
  } else if (type === 'torch') {
    g.add(block(0.2, 0.2, 1.6, null, { z: 0.4, r: 0.05, material: wood }));
    g.add(block(0.4, 0.4, 0.5, null, { z: 1.3, r: 0.12, material: mat('#ff9f1c', { emissive: '#ff7b00', emissiveIntensity: 2 }) }));
  }
  g.position.y = -1.9;
  return g;
}

function shield(color) {
  const g = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.16, 24), mat(color));
  disc.rotation.x = Math.PI / 2;
  disc.castShadow = true;
  g.add(disc);
  const boss = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 8), mat('#9aa3ab', { metalness: 0.7, roughness: 0.3 }));
  boss.position.z = 0.1;
  g.add(boss);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.07, 6, 24), mat('#6b4423'));
  g.add(rim);
  g.position.set(0.1, -1.25, 0.62);
  return g;
}

function addAccessory(head, acc, L = {}) {
  if (!acc) return;
  if (acc === 'top_hat') {
    head.add(cylinder(0.95, 0.95, 0.08, '#111', { y: 0.72, seg: 20 }));
    head.add(cylinder(0.6, 0.6, 1.1, '#111', { y: 1.3, seg: 20 }));
    head.add(cylinder(0.62, 0.62, 0.16, '#b91c1c', { y: 0.86, seg: 20 }));
  } else if (acc === 'glasses') {
    // Echte Brille: dünner Rahmen + helles, durchsichtiges Glas (Augen bleiben sichtbar)
    const fm = mat('#1a1a1a');
    const gm = mat('#eef8ff', { transparent: true, opacity: 0.1, roughness: 0.05, metalness: 0.1, depthWrite: false });
    for (const x of [-0.3, 0.3]) {
      head.add(block(0.46, 0.045, 0.04, null, { x, y: 0.235, z: 0.715, r: 0, material: fm }));
      head.add(block(0.46, 0.045, 0.04, null, { x, y: -0.075, z: 0.715, r: 0, material: fm }));
      for (const dx of [-0.21, 0.21]) head.add(block(0.045, 0.355, 0.04, null, { x: x + dx, y: 0.08, z: 0.715, r: 0, material: fm }));
      const lens = block(0.38, 0.27, 0.01, null, { x, y: 0.08, z: 0.712, r: 0, shadow: false, material: gm });
      lens.renderOrder = 3; head.add(lens);
    }
    head.add(block(0.16, 0.045, 0.04, null, { y: 0.15, z: 0.715, r: 0, material: fm }));
  } else if (acc === 'sunglasses') {
    const fm = mat('#0b0b0b', { metalness: 0.6, roughness: 0.15 });
    for (const x of [-0.3, 0.3]) head.add(block(0.5, 0.3, 0.06, null, { x, y: 0.1, z: 0.7, r: 0.04, material: fm }));
    head.add(block(1.3, 0.07, 0.06, null, { y: 0.22, z: 0.7, r: 0, material: fm }));
  } else if (acc === 'crown') {
    head.add(cylinder(0.65, 0.65, 0.35, '#facc15', { y: 0.9, seg: 8, material: mat('#facc15', { metalness: 0.6, roughness: 0.3 }) }));
  } else if (acc === 'cap') {
    addHair(head, 'cap', '#333');
  } else if (acc === 'viking_helmet') {
    const steel = mat('#9aa3ab', { metalness: 0.7, roughness: 0.35 });
    head.add(block(1.5, 0.75, 1.5, null, { y: 0.52, r: 0.3, material: steel }));
    head.add(block(1.54, 0.18, 1.54, null, { y: 0.25, r: 0.05, material: mat('#6b4423') }));
    head.add(block(0.16, 0.55, 0.1, null, { y: 0.05, z: 0.74, r: 0.03, material: steel })); // Nasenschutz
    const horn = mat('#efe6d2', { roughness: 0.5 });
    for (const s of [-1, 1]) {
      const h1 = block(0.3, 0.6, 0.3, null, { x: s * 0.85, y: 0.7, r: 0.1, material: horn });
      h1.rotation.z = -s * 0.9;
      const h2 = block(0.22, 0.45, 0.22, null, { x: s * 1.08, y: 1.05, r: 0.08, material: horn });
      h2.rotation.z = -s * 0.25;
      head.add(h1, h2);
    }
  } else if (acc === 'hood') {
    const cloth = mat(L.hood_color || '#6b5b45', { roughness: 0.95 });
    head.add(block(1.6, 0.4, 1.6, null, { y: 0.72, r: 0.15, material: cloth }));
    if (L.hood_color) head.add(block(1.5, 0.22, 0.3, null, { y: 0.5, z: 0.66, r: 0.08, material: cloth })); // tiefe Kapuzenkante
    head.add(block(1.6, 1.5, 0.3, null, { y: 0.05, z: -0.72, r: 0.1, material: cloth }));
    for (const s of [-1, 1]) head.add(block(0.2, 1.3, 1.4, null, { x: s * 0.78, y: 0.1, z: -0.05, r: 0.08, material: cloth }));
  } else if (acc === 'bow') {
    head.add(block(0.6, 0.3, 0.2, '#f15bb5', { x: 0.45, y: 0.75, z: 0.1, r: 0.08 }));
  }
}

// ---------------- Figur ----------------
// ---------------- Gesten beim Sprechen ----------------
// Schlüsselposen: [armL.x, armL.z, armR.x, armR.z, Körperdrehung, Kopfneigung]
const GESTURES = [
  [-0.9, 0.65, -0.9, -0.65, 0, -0.05],     // offene Hände nach vorne
  [-0.25, 0.12, -1.55, -0.08, -0.12, 0],   // zeigt nach vorne (rechts)
  [-0.3, 0.12, -0.35, -2.5, 0.05, -0.08],  // rechte Hand hoch
  [-0.35, 0.2, -1.35, 0.75, 0.1, 0.06],    // Hand auf die Brust ("ich")
  [-0.55, 1.0, -0.55, -1.0, 0, 0.12],      // Schulterzucken
  [-1.25, 0.35, -0.35, -0.15, 0.14, 0],    // erklärt mit links
  [-0.2, 2.2, -0.2, -2.2, 0, -0.1],        // beide Arme hoch (aufgeregt)
  [-1.3, 0.15, -1.3, -0.15, 0, 0.04],      // beide Hände vorne, "hör zu"
];
const smooth = (k) => k * k * (3 - 2 * k);
/** Gestenfolge: alle `beat` Sekunden eine neue Pose, weich überblendet, mit kleinen Betonungen. */
function gesture(T, seed, amp = 1, beat = 0.75) {
  const i = Math.floor(T / beat), f = (T / beat) - i;
  const pick = (n) => GESTURES[Math.abs(Math.floor(Math.sin((n + seed * 13.7) * 12.9898) * 43758.5453)) % GESTURES.length];
  const a = pick(i), b = pick(i + 1);
  const k = smooth(clamp((f - 0.55) / 0.45)); // erst halten, dann zur nächsten Pose
  const g = a.map((v, j) => v + (b[j] - v) * k);
  const accent = Math.sin(T * 7.5) * 0.12; // Betonung auf den Silben
  return { lx: g[0] * amp + accent * amp, lz: 0.06 + (g[1] - 0.06) * amp, rx: g[2] * amp - accent * amp * 0.8, rz: -0.06 + (g[3] + 0.06) * amp, rot: g[4] * amp, nod: g[5] * amp };
}

export class Character {
  constructor(id, { role = '', look = {}, holding = null } = {}) {
    this.id = id;
    this.look = resolveLook(id, role, look);
    this.seed = rng(`anim:${id}`)() * 100;
    const L = this.look;

    this.root = new THREE.Group();       // Position in der Welt
    this.body = new THREE.Group();       // für Hüpfen/Lehnen
    this.root.add(this.body);
    this.root.scale.setScalar(L.scale);

    const skin = L.plastic ? mat(L.skin, { roughness: 0.08, metalness: 0.15 }) : mat(L.skin, { roughness: 0.6 }); // Plastik: glänzend
    const grime = (c) => (L.dirt ? '#' + new THREE.Color(c).lerp(new THREE.Color('#5e5236'), L.dirt * 0.22).getHexString() : c);
    if (L.dirt) { L.shirt = grime(L.shirt); L.pants = grime(L.pants); if (L.jacket) L.jacket = grime(L.jacket); }
    const shirt = mat(L.shirt);
    const pants = mat(L.pants);

    // Beine (Drehpunkt an der Hüfte)
    this.legs = [-0.5, 0.5].map((x) => {
      const pivot = new THREE.Group();
      pivot.position.set(x, 2.0, 0);
      pivot.add(block(0.96, 1.6, 0.96, null, { y: -0.8, material: pants }));
      if (L.sole) { // Sneaker: dicke Sohle + Seitenstreifen
        pivot.add(block(1.02, 0.16, 1.1, null, { y: -1.98, z: 0.05, r: 0.04, material: mat(L.sole, { roughness: 0.5 }) }));
        pivot.add(block(1.0, 0.1, 0.5, null, { y: -1.72, z: 0.1, r: 0.02, material: mat(L.sole) }));
      }
      pivot.add(block(0.98, 0.4, 1.06, null, { y: -1.8, z: 0.04, material: L.shoes === 'gold' ? mat('#ffcc33', { metalness: 0.9, roughness: 0.2, emissive: '#7a5200', emissiveIntensity: 0.35 }) : mat(L.shoes || '#2b2b2b') })); // Schuh
      this.body.add(pivot);
      return pivot;
    });

    // Rumpf
    this.body.add(block(2.0, 2.0, 1.0, null, { y: 3.0, material: shirt }));
    this.body.add(block(2.02, 0.22, 1.02, null, { y: 2.08, material: pants, r: 0.03 })); // Gürtel
    if (L.tie) {
      const tm = mat(L.tie);
      this.body.add(block(0.32, 0.24, 0.1, null, { y: 3.85, z: 0.52, r: 0.03, material: tm }));
      this.body.add(block(0.36, 1.25, 0.08, null, { y: 3.05, z: 0.52, r: 0.03, material: tm }));
      this.body.add(block(0.9, 0.14, 0.06, null, { y: 3.95, z: 0.51, r: 0.02, material: mat('#ffffff') }));
    }
    if (L.cape) { // Umhang hinter dem Rücken, Drehpunkt an den Schultern
      this.cape = new THREE.Group();
      this.cape.position.set(0, 3.95, -0.56);
      const cm = mat(L.cape, { roughness: 0.55, metalness: 0.2, emissive: L.cape, emissiveIntensity: 0.25 });
      this.cape.add(block(2.3, 3.7, 0.12, null, { y: -1.85, r: 0.04, material: cm }));
      this.cape.add(block(2.4, 0.3, 0.3, null, { y: 0, z: 0.05, r: 0.08, material: mat('#ffcc33', { metalness: 0.9, roughness: 0.25 }) }));
      this.body.add(this.cape);
    }
    if (L.jacket) { // offene Oversize-Jacke: Vorderteile, Kragen, Saum
      const jm = mat(L.jacket, { roughness: 0.55, metalness: 0.05 });
      for (const s of [-1, 1]) this.body.add(block(0.62, 2.1, 0.14, null, { x: s * 0.72, y: 2.98, z: 0.53, r: 0.05, material: jm }));
      this.body.add(block(2.16, 2.1, 1.02, null, { y: 2.98, z: -0.06, r: 0.08, material: jm }));
      this.body.add(block(2.1, 0.32, 1.12, null, { y: 4.0, z: -0.04, r: 0.12, material: jm })); // Kragen
      for (const s of [-1, 1]) this.body.add(block(0.06, 1.6, 0.06, null, { x: s * 0.44, y: 3.0, z: 0.61, r: 0, material: mat('#9aa3ab', { metalness: 0.8, roughness: 0.3 }) })); // Reißverschluss
    }
    if (L.badge) { // goldenes Namensschild
      const bm = mat('#ffcc33', { metalness: 0.9, roughness: 0.25, emissive: '#7a5200', emissiveIntensity: 0.3 });
      this.body.add(block(0.62, 0.26, 0.06, null, { x: 0.55, y: 3.55, z: 0.53, r: 0.03, material: bm }));
    }
    if (L.chain) {
      const gold = L.chain === 'silver'
        ? mat('#e3e8ee', { metalness: 0.95, roughness: 0.16, emissive: '#5a6470', emissiveIntensity: 0.25 })
        : mat('#ffcc33', { metalness: 0.9, roughness: 0.2, emissive: '#7a5200', emissiveIntensity: 0.35 });
      const links = 11;
      for (let i = 0; i < links; i++) {
        const a = (i / (links - 1)) * Math.PI; // Bogen über die Brust
        const x = Math.cos(a) * 0.72;
        const y = 3.95 - Math.sin(a) * 0.85;
        this.body.add(block(0.17, 0.17, 0.1, null, { x, y, z: 0.54, r: 0.05, material: gold }));
      }
      const pend = block(0.5, 0.5, 0.12, null, { y: 2.92, z: 0.56, r: 0.06, material: gold });
      pend.add(block(0.3, 0.06, 0.04, null, { z: 0.08, r: 0, material: mat('#7a5200') }));
      this.body.add(pend);
    }

    if (L.hoodie) { // Kapuze im Nacken, Kordeln, Bauchtasche
      this.body.add(block(1.7, 0.7, 0.7, null, { y: 4.05, z: -0.55, r: 0.25, material: shirt }));
      for (const x of [-0.3, 0.3]) this.body.add(block(0.08, 0.6, 0.06, null, { x, y: 3.55, z: 0.53, r: 0.02, material: mat('#ffffff') }));
      this.body.add(block(1.2, 0.5, 0.08, null, { y: 2.55, z: 0.52, r: 0.04, material: mat(L.shirt, { roughness: 0.95 }) }));
    }
    if (L.backpack) { // Rucksack mit Trägern
      const bm = mat(L.backpack, { roughness: 0.7 });
      this.body.add(block(1.6, 1.7, 0.7, null, { y: 3.0, z: -0.85, r: 0.18, material: bm }));
      this.body.add(block(1.2, 0.7, 0.25, null, { y: 2.55, z: -1.25, r: 0.1, material: mat('#1e5fb8') }));
      for (const x of [-0.55, 0.55]) this.body.add(block(0.22, 1.9, 0.08, null, { x, y: 3.1, z: 0.52, r: 0.03, material: mat('#1e3a8a') }));
    }

    // Verwahrlosung: Flecken, Knitterfalten (Torso), später Arme/Beine/Kopf
    const stainMats = L.dirt ? [mat('#5b4426', { roughness: 1 }), mat('#7a6a2e', { roughness: 1 }), mat('#4a5a2a', { roughness: 1 })] : null;
    const dr = rng(`dirt:${id}`);
    const stain = (parent, x, y, z, sz, nz = 1) => {
      const b = block(sz * dr.range(0.7, 1.3), sz * dr.range(0.6, 1.1), 0.03, null, { x, y, z, r: 0.01, material: dr.pick(stainMats) });
      b.rotation.z = dr.range(-0.6, 0.6);
      if (nz < 0) b.rotation.y = Math.PI;
      parent.add(b);
    };
    if (L.dirt) {
      const front = L.jacket ? 0.62 : 0.52;
      const n = Math.round(2 + L.dirt * 7);
      for (let i = 0; i < n; i++) stain(this.body, dr.range(-0.8, 0.8), dr.range(2.3, 3.8), front, dr.range(0.18, 0.38));
      // Knitterfalten: dunklere, schräge Streifen
      const crease = mat('#' + new THREE.Color(L.jacket || L.shirt).multiplyScalar(0.72).getHexString(), { roughness: 0.9 });
      for (let i = 0; i < Math.round(2 + L.dirt * 5); i++) {
        const c = block(dr.range(0.5, 0.9), 0.05, 0.03, null, { x: dr.range(-0.7, 0.7), y: dr.range(2.2, 3.7), z: front + 0.01, r: 0, material: crease });
        c.rotation.z = dr.range(-0.7, 0.7);
        this.body.add(c);
      }
      for (let i = 0; i < Math.round(1 + L.dirt * 4); i++) stain(this.body, dr.range(-0.6, 0.6), dr.range(2.4, 3.6), -0.53, dr.range(0.2, 0.4), -1);
    }

    // Arme (Drehpunkt an der Schulter); Index 0 = linker Arm (+x), 1 = rechter Arm (-x)
    this.arms = [1.5, -1.5].map((x) => {
      const pivot = new THREE.Group();
      pivot.position.set(x, 3.8, 0);
      const sleeve = L.jacket ? mat(L.jacket, { roughness: 0.55 }) : shirt;
      pivot.add(block(L.jacket ? 1.08 : 0.96, L.jacket ? 1.5 : 0.9, L.jacket ? 1.08 : 0.96, null, { y: L.jacket ? -0.6 : -0.35, material: sleeve }));
      pivot.add(block(0.9, 1.15, 0.9, null, { y: -1.35, material: skin }));
      if (L.dirt) for (let i = 0; i < Math.round(L.dirt * 3); i++) stain(pivot, dr.range(-0.3, 0.3), dr.range(-1.2, -0.2), (L.jacket ? 0.55 : 0.49), dr.range(0.16, 0.3));
      if (L.watch && x > 0) pivot.add(block(0.98, 0.24, 0.98, null, { y: -1.45, r: 0.04, material: mat(L.watch === 'silver' ? '#dfe5ec' : L.watch, { metalness: 0.9, roughness: 0.2 }) }));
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
    // dunkle Haut oder Brille → kräftiger weißer Augenrand
    const sk = new THREE.Color(L.skin || '#eac086');
    this.rim = (0.2126 * sk.r + 0.7152 * sk.g + 0.0722 * sk.b) < 0.32 || L.accessory === 'glasses';
    this.face = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), faceMaterial(L.face, false, this.rim));
    this.face.position.z = 0.69;
    this.face.renderOrder = 2;
    this.head.add(this.face);
    addHair(this.head, L.hair_style, L.hair);
    if (L.dirt >= 0.3) { // Strubbelhaar: abstehende Strähnen, mehr je schmutziger
      const hm = mat(L.hair, { roughness: 0.45 }); // leicht fettig glänzend
      for (let i = 0; i < Math.round(L.dirt * 9); i++) {
        const b = block(0.22, dr.range(0.45, 0.8), 0.22, null, { x: dr.range(-0.6, 0.6), y: dr.range(0.85, 1.05), z: dr.range(-0.55, 0.45), r: 0.06, material: hm });
        b.rotation.set(dr.range(-0.9, 0.9), dr.range(-1, 1), dr.range(-0.9, 0.9));
        this.head.add(b);
      }
    }
    if (L.dirt >= 0.4) for (let i = 0; i < Math.round(L.dirt * 3); i++) stain(this.head, dr.pick([-0.42, 0.4]) + dr.range(-0.08, 0.08), dr.range(-0.5, -0.25), 0.69, dr.range(0.1, 0.17));
    for (const l of this.legs) if (L.dirt) for (let i = 0; i < Math.round(L.dirt * 3); i++) stain(l, dr.range(-0.3, 0.3), dr.range(-1.5, -0.3), 0.49, dr.range(0.16, 0.3));
    addAccessory(this.head, L.accessory, L);
    if (L.earring) for (const s of [-1, 1]) this.head.add(block(0.12, 0.12, 0.12, null, { x: s * 0.74, y: -0.15, r: 0.03, material: mat('#e3e8ee', { metalness: 0.95, roughness: 0.15 }) }));
    addBeard(this.head, L.beard);

    // Waffen / Gegenstände
    this.holding = holding;
    if (holding && holding !== 'none') {
      const [armL, armR] = this.arms;
      if (holding !== 'shield') armR.add(handItem(holding === 'sword_and_shield' ? 'sword' : holding));
      if (holding === 'shield' || holding === 'sword_and_shield') armL.add(shield(rng(`shield:${id}`).pick(['#b23a48', '#2a6f97', '#e9c46a', '#3d405b', '#f4f1de'])));
    }

    this.root.traverse((o) => { if (o.isMesh && o !== this.face) o.castShadow = true; });
  }

  /** Gelenke, die eine Pose bestimmen (für weiche Übergänge zwischen Aktionen). */
  get joints() { return [this.arms[0], this.arms[1], this.legs[0], this.legs[1], this.neck, this.body, this.cape].filter(Boolean); }

  capturePose() { return this.joints.map((p) => [p.position.clone(), p.quaternion.clone(), p.scale.clone()]); }

  /** Aktuelle Pose mit einer gespeicherten mischen: k = 0 → gespeichert, 1 → aktuell. */
  blendFrom(snap, k) {
    this.joints.forEach((p, i) => {
      const [pos, q, sc] = snap[i];
      p.position.copy(pos.clone().lerp(p.position, k));
      p.quaternion.copy(q.clone().slerp(p.quaternion, k));
      p.scale.copy(sc.clone().lerp(p.scale, k));
    });
  }

  /** Höhe des Kopfes über dem Boden (für Kamera-Nahaufnahmen). */
  get headHeight() { return 4.72 * this.look.scale; }

  setFace(expr, t) {
    const blink = (t + this.seed) % 3.7 < 0.13 && !/laugh|stare|strain|closed|cry|look_|creepy|grin/.test(expr) && !this.noBlink;
    this.face.material = faceMaterial(expr, blink, this.rim);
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
    this.body.scale.set(1, 1, 1);
    if (this.cape) this.cape.rotation.set(0.1 + Math.sin(T * 2.6) * 0.05, 0, Math.sin(T * 1.7) * 0.03);
    armL.rotation.z = 0.06;
    armR.rotation.z = -0.06;
    let face = this.look.face;

    switch (action) {
      case 'walk':
      case 'run': {
        const fast = action === 'run';
        const f = fast ? 13 : 8.5;
        const amp = fast ? 0.95 : 0.6;
        // Schrittphase aus der zurückgelegten Strecke → Füße rutschen nicht
        // (halber Schrittzyklus = 2·Beinlänge·sin(Amplitude) Weg)
        const s = this.walkDistance != null ? Math.sin(this.walkDistance * Math.PI / (4 * Math.sin(amp))) : Math.sin(T * f);
        legL.rotation.x = s * amp;
        legR.rotation.x = -s * amp;
        armL.rotation.x = -s * amp * 0.9;
        armR.rotation.x = s * amp * 0.9;
        this.body.position.y = Math.abs(this.walkDistance != null ? Math.cos(this.walkDistance * Math.PI / (4 * Math.sin(amp))) : Math.cos(T * f)) * (fast ? 0.22 : 0.12);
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
      case 'jump': { // Sprung mit Schwung: Arme nach vorne-oben, versetzt, Knie anziehen
        const p = (T * 1.4 + (this.seed % 1)) % 1;
        const h = Math.sin(p * Math.PI);
        const hl = Math.sin(clamp(p * 1.15) * Math.PI), hr = Math.sin(clamp(p * 1.15 - 0.12) * Math.PI);
        this.body.position.y = h * 1.5;
        armL.rotation.x = -0.25 - hl * 2.55; armL.rotation.z = 0.18 + hl * 0.35;
        armR.rotation.x = -0.25 - hr * 2.4; armR.rotation.z = -0.18 - hr * 0.45;
        legL.rotation.x = -h * 0.7; legR.rotation.x = -h * 0.35;
        this.body.rotation.x = -h * 0.08;
        this.body.rotation.y = Math.sin(T * 2.8) * 0.12;
        this.neck.rotation.x = -h * 0.15;
        face = 'happy';
        break;
      }
      case 'cheer': { // Jubeln: abwechselndes Faustpumpen, Wippen, Hüftdreh
        const beat = T * 3.2 + (this.seed % 1) * 2;
        const pumpL = Math.max(0, Math.sin(beat * Math.PI)), pumpR = Math.max(0, -Math.sin(beat * Math.PI));
        this.body.position.y = Math.abs(Math.sin(beat * Math.PI)) * 0.35;
        armL.rotation.x = -1.0 - pumpL * 1.9; armL.rotation.z = 0.25 + pumpL * 0.15;
        armR.rotation.x = -1.0 - pumpR * 1.9; armR.rotation.z = -0.25 - pumpR * 0.15;
        legL.rotation.x = Math.sin(beat * Math.PI) * 0.15; legR.rotation.x = -Math.sin(beat * Math.PI) * 0.15;
        this.body.rotation.y = Math.sin(beat * Math.PI * 0.5) * 0.18;
        this.body.rotation.z = Math.sin(beat * Math.PI) * 0.05;
        this.neck.rotation.x = -0.15;
        face = 'laugh';
        break;
      }
      case 'shocked': {
        const shake = Math.sin(T * 40) * 0.03;
        armL.rotation.z = 0.55 + shake; armR.rotation.z = -0.6 - shake; // Hände zum Kopf
        armL.rotation.x = -2.55 + Math.sin(T * 3) * 0.06; armR.rotation.x = -2.45 + Math.sin(T * 3.4) * 0.06;
        this.body.rotation.x = -0.12;
        this.body.position.y = Math.max(0, Math.sin(clamp(t * 4) * Math.PI) * 0.5);
        this.neck.rotation.x = -0.1;
        face = 'shocked';
        break;
      }
      case 'talk': { // lebhafte, wechselnde Gesten statt gleichförmigem Armwedeln
        const gs = gesture(T, this.seed);
        armL.rotation.x = gs.lx; armL.rotation.z = gs.lz;
        armR.rotation.x = gs.rx; armR.rotation.z = gs.rz;
        this.body.rotation.y = gs.rot;
        this.body.rotation.x = 0.04 + Math.sin(T * 3.7) * 0.02;
        this.body.position.y = Math.abs(Math.sin(T * 3.75)) * 0.05;
        this.neck.rotation.x = gs.nod + Math.sin(T * 7.5) * 0.06;
        this.neck.rotation.y = Math.sin(T * 0.9) * 0.15 - gs.rot * 0.5;
        this.neck.rotation.z = Math.sin(T * 1.3) * 0.05;
        face = Math.sin(T * 14) > 0 ? 'talk' : (face === 'happy' || face === 'laugh' ? 'neutral' : face);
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
        if (this.holding && this.holding !== 'none') { // mit Waffe: drohend zur Seite statt Arme verschränken
          armR.rotation.set(-0.7 + Math.sin(T * 2.5) * 0.12, 0, -0.35);
          armL.rotation.z = -0.5;
        }
        this.neck.rotation.y = Math.sin(T * 1.3) * 0.1;
        this.body.position.y = Math.abs(Math.sin(T * 6)) * 0.03;
        face = 'grumpy';
        break;
      }
      case 'stare': { // stocksteif, starrt geradeaus, nur der Atem bewegt sich
        this.body.position.y = Math.sin(T * 1.6) * 0.015;
        armL.rotation.z = 0.02; armR.rotation.z = -0.02;
        face = 'stare';
        break;
      }
      case 'sleep': case 'lie_awake': case 'bed_scream': { // im Bett liegen (Kopf nach -z), Drehpunkt Hüfte
        let a = Math.PI / 2;
        if (action === 'bed_scream') a = lerp(Math.PI / 2, 0.12, easeOut(clamp(t / 0.22)));
        this.body.rotation.x = -a;
        this.body.position.set(0, 2.0 * (1 - Math.cos(a)), 2.0 * Math.sin(a));
        legL.rotation.x = legR.rotation.x = -(Math.PI / 2 - a);
        if (action === 'sleep') { this.body.position.y += Math.sin(T * 1.6) * 0.03; armL.rotation.z = 0.1; armR.rotation.z = -0.1; face = 'closed'; }
        else if (action === 'lie_awake') { const sh = Math.sin(T * 40) * 0.015; this.body.position.x = sh; face = 'shocked'; }
        else { // hochschrecken, Arme in die Luft, schreien
          const k = easeOut(clamp(t / 0.3));
          armL.rotation.z = 0.2 + 2.3 * k + Math.sin(T * 30) * 0.12 * k; armR.rotation.z = -0.2 - 2.3 * k - Math.sin(T * 30 + 1) * 0.12 * k;
          this.neck.rotation.x = -0.25 * k;
          this.body.position.x = Math.sin(T * 45) * 0.04 * k;
          face = 'shocked';
        }
        break;
      }
      case 'hands': { // auf die eigenen Hände starren
        armL.rotation.x = armR.rotation.x = -1.35 + Math.sin(T * 18) * 0.04;
        armL.rotation.z = -0.35; armR.rotation.z = 0.35;
        this.neck.rotation.x = 0.42;
        this.body.rotation.x = 0.06;
        face = 'shocked';
        break;
      }
      case 'scared': { // zitternd, Arme vor der Brust, leicht geduckt
        const sh = Math.sin(T * 38) * 0.02;
        armL.rotation.x = armR.rotation.x = -1.0;
        armL.rotation.z = -0.45 + sh; armR.rotation.z = 0.45 - sh;
        this.body.position.y = -0.12 + Math.abs(sh) * 1.5;
        this.body.rotation.x = -0.06;
        this.body.rotation.z = sh * 0.8;
        this.neck.rotation.x = -0.05 + Math.sin(T * 1.3) * 0.03;
        this.neck.rotation.y = Math.sin(T * 0.9) * 0.12;
        face = face === 'neutral' || face === 'grumpy' ? 'shocked' : face;
        break;
      }
      case 'pull': { // Hebel greifen und mit ganzem Körper nach unten ziehen
        const k = easeOut(clamp((t - 0.25) / 0.55));
        armL.rotation.x = armR.rotation.x = -2.6 + k * 1.5;
        armL.rotation.z = -0.15; armR.rotation.z = 0.15;
        this.body.rotation.x = -0.12 + k * 0.3;
        this.body.position.y = -k * 0.35;
        legL.rotation.x = -0.25 * k; legR.rotation.x = 0.3 * k;
        this.neck.rotation.x = -0.25 + k * 0.2;
        face = 'strain';
        break;
      }
      case 'still': { // reglos, nur Atem und leichtes Kopfneigen (unheimlich)
        this.body.position.y = Math.sin(T * 1.4) * 0.012;
        this.neck.rotation.z = Math.min(1, t / 1.5) * 0.14;
        this.neck.rotation.x = -0.04;
        armL.rotation.z = 0.04; armR.rotation.z = -0.04;
        break;
      }
      case 'blink': { // Augen zu, kleines Zusammenzucken
        this.body.position.y = -Math.sin(clamp(t * 5) * Math.PI) * 0.12;
        this.neck.rotation.x = 0.08;
        face = 'closed';
        break;
      }
      case 'resist': { // zitternd, Fäuste geballt, Augen aufgerissen
        const sh = Math.sin(T * 45) * 0.025;
        armL.rotation.x = armR.rotation.x = -0.35;
        armL.rotation.z = 0.35 + sh; armR.rotation.z = -0.35 - sh;
        this.body.rotation.z = sh;
        this.body.position.y = -0.08 + Math.abs(sh) * 2;
        this.neck.rotation.x = -0.05;
        face = 'strain';
        break;
      }
      case 'glasses_on': { // Brille aufsetzen: Hände hoch an die Augen, dann runter
        const k = clamp(t / 0.8);
        const up = Math.sin(k * Math.PI);
        armL.rotation.x = armR.rotation.x = -2.2 * up;
        armL.rotation.z = -0.45 * up + 0.06; armR.rotation.z = 0.45 * up - 0.06;
        face = k < 1 ? 'neutral' : 'stare';
        break;
      }
      case 'float': { // schwebt, rudert mit Armen und Beinen
        armL.rotation.z = 1.6 + Math.sin(T * 7) * 0.5;
        armR.rotation.z = -1.6 - Math.sin(T * 7 + 1) * 0.5;
        legL.rotation.x = Math.sin(T * 6) * 0.6;
        legR.rotation.x = -Math.sin(T * 6) * 0.6;
        this.body.rotation.z = Math.sin(T * 1.7) * 0.25;
        face = 'shocked';
        break;
      }
      case 'whisper': { // vorgebeugt, Hand am Mund
        armR.rotation.x = -2.0; armR.rotation.z = 0.5;
        this.body.rotation.x = 0.1;
        this.neck.rotation.x = 0.05;
        face = 'talk';
        break;
      }
      case 'cover_nose': case 'disgust': { // Igitt! Hand vor der Nase, Oberkörper weicht zurück
        armR.rotation.x = -2.05 + Math.sin(T * 9) * 0.04; armR.rotation.z = 0.62;
        armL.rotation.x = action === 'disgust' ? -0.9 : 0.15; armL.rotation.z = action === 'disgust' ? -0.5 : -0.15;
        this.body.rotation.x = -0.14 + Math.sin(T * 1.7) * 0.03;
        this.neck.rotation.x = -0.12; this.neck.rotation.y = Math.sin(T * 1.3 + this.seed) * 0.15;
        if (face === 'neutral' || face === 'happy') face = 'disgust';
        break;
      }
      case 'call': { // Hörer am Ohr
        armR.rotation.x = -2.2; armR.rotation.z = -0.55;
        { const gs = gesture(T, this.seed + 3, 0.5, 0.6); armL.rotation.x = gs.lx; armL.rotation.z = gs.lz; }
        this.neck.rotation.z = -0.12; this.neck.rotation.x = 0.08 + Math.sin(T * 1.4) * 0.03;
        this.body.position.y = Math.sin(T * 2) * 0.02;
        if (face === 'neutral') face = 'shocked';
        break;
      }
      case 'phone': { // aufs Handy schauen
        armR.rotation.x = -1.25;
        armR.rotation.z = 0.35;
        { const gs = gesture(T, this.seed + 7, 0.7, 0.9); armL.rotation.x = gs.lx; armL.rotation.z = gs.lz; }
        this.neck.rotation.x = 0.28 + Math.sin(T * 2.1) * 0.04;
        this.body.rotation.y = Math.sin(T * 0.8) * 0.08;
        this.body.position.y = Math.sin(T * 2) * 0.02;
        break;
      }
      case 'cry': { // Hände an die Augen, schluchzen
        const sob = Math.abs(Math.sin(T * 9));
        armL.rotation.x = armR.rotation.x = -2.35;
        armL.rotation.z = -0.55; armR.rotation.z = 0.55;
        this.body.position.y = sob * 0.12;
        this.body.rotation.x = 0.1 + sob * 0.05;
        this.neck.rotation.x = -0.15 + Math.sin(T * 9) * 0.05;
        face = 'cry';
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
      case 'fight': {
        // Ausholen – Schlag – zurück, etwa 1,1 Schläge pro Sekunde
        const p = (T * 1.1) % 1;
        let rx;
        if (p < 0.55) rx = -0.4 - 2.4 * (p / 0.55) ** 1.5;           // ausholen
        else if (p < 0.72) rx = -2.8 + 2.5 * ((p - 0.55) / 0.17);     // zuschlagen
        else rx = -0.3 - 0.1 * ((p - 0.72) / 0.28);                    // zurück
        armR.rotation.x = rx;
        armR.rotation.z = -0.15;
        armL.rotation.x = -0.9;
        armL.rotation.z = 0.35;
        const strike = p > 0.55 && p < 0.8 ? 1 : 0;
        this.body.rotation.y = p < 0.55 ? 0.25 * (p / 0.55) : 0.25 - 0.5 * Math.min(1, (p - 0.55) / 0.2);
        this.body.rotation.x = strike * 0.12;
        legL.rotation.x = -0.35;
        legR.rotation.x = 0.25;
        this.body.position.y = -0.1;
        face = face === 'happy' ? 'happy' : 'grumpy';
        break;
      }
      case 'kneel': {
        legL.rotation.x = -1.55;
        legR.rotation.x = 0.25;
        this.body.position.y = -0.95;
        this.body.rotation.x = 0.1;
        this.neck.rotation.x = 0.3 + Math.sin(T * 1.2) * 0.03;
        armL.rotation.x = armR.rotation.x = -0.35;
        face = face === 'grumpy' ? 'sad' : face;
        break;
      }
      case 'six_seven': { // Handflächen nach oben, abwechselnd hoch und runter ("sechs ... sieben")
        const w = Math.sin(T * 9);
        armL.rotation.x = -1.25 + w * 0.38;
        armR.rotation.x = -1.25 - w * 0.38;
        armL.rotation.z = 0.25; armR.rotation.z = -0.25;
        armL.rotation.y = 0.35; armR.rotation.y = -0.35;
        this.body.position.y = Math.abs(Math.sin(T * 9)) * 0.14;
        this.body.rotation.z = w * 0.06;
        this.neck.rotation.z = -w * 0.14;
        this.neck.rotation.y = Math.sin(T * 4.5) * 0.18;
        legL.rotation.x = Math.max(0, w) * 0.25;
        legR.rotation.x = Math.max(0, -w) * 0.25;
        if (face === 'neutral' || face === 'grumpy') face = 'derp';
        break;
      }
      case 'rizz': { // Hüftschwung, Fingerpistolen, kleiner Hüpfer auf jedem Schlag
        const beat = T * 2.6 * Math.PI;
        const sway = Math.sin(beat);
        this.body.rotation.z = sway * 0.16;
        this.body.rotation.y = Math.sin(beat / 2) * 0.35;
        this.body.position.x = sway * 0.25;
        this.body.position.y = Math.max(0, Math.sin(beat * 2)) * 0.22;
        armR.rotation.x = -1.5 + Math.abs(Math.sin(beat)) * 0.4;
        armR.rotation.z = -0.15;
        armL.rotation.x = -1.2 - Math.abs(Math.cos(beat)) * 0.4;
        armL.rotation.z = 0.5;
        legL.rotation.x = Math.max(0, sway) * 0.55;
        legR.rotation.x = Math.max(0, -sway) * 0.55;
        legL.rotation.z = 0.08; legR.rotation.z = -0.08;
        this.neck.rotation.z = -sway * 0.2;
        this.neck.rotation.x = -0.12;
        face = 'smug';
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
      case 'high_five': { // Ausholen (Arm hoch-hinten), dann Klatsch nach vorn-oben, kurz halten
        const up = easeOut(clamp(t / 0.3));
        const hit = easeOut(clamp((t - 0.3) / 0.14));
        const back = clamp((t - 0.9) / 0.5);
        // Doppel-High-Five: beide Hände hoch, dann nach vorn klatschen (trifft auch frontal gegenüber)
        const ax = (-2.95 + 0.75 * hit) * (1 - 0.55 * back);
        armR.rotation.x = ax; armL.rotation.x = ax;
        armR.rotation.z = -0.12 * up; armL.rotation.z = 0.12 * up;
        this.body.rotation.x = -0.08 * up * (1 - hit) + 0.14 * hit * (1 - back);
        this.body.position.y = Math.max(0, Math.sin(clamp(t / 0.45) * Math.PI)) * 0.18;
        legL.rotation.x = -0.35 * hit * (1 - back);
        legR.rotation.x = 0.25 * hit * (1 - back);
        face = face === 'neutral' ? 'happy' : face;
        break;
      }
      case 'touch': { // Hand ausstrecken und berühren
        const k = easeOut(clamp(t / 0.4));
        armR.rotation.x = -1.45 * k;
        armR.rotation.y = 0.15;
        armL.rotation.x = 0.35 * k;
        armL.rotation.z = 0.15;
        this.body.rotation.x = 0.14 * k;
        this.body.position.z = 0.25 * k;
        legL.rotation.x = -0.3 * k;
        legR.rotation.x = 0.2 * k;
        this.neck.rotation.x = -0.05;
        if (this.cape) this.cape.rotation.x += 0.2 * k;
        face = 'mog';
        break;
      }
      case 'mog': { // zurücklehnen, Kinn hoch, Arme verschränkt
        const k = easeOut(clamp(t / 0.35));
        this.body.rotation.x = -0.14 * k;
        this.neck.rotation.x = -0.22 * k + Math.sin(T * 1.4) * 0.02;
        armL.rotation.x = armR.rotation.x = -1.35 * k;
        armL.rotation.z = -0.95 * k;
        armR.rotation.z = 0.95 * k;
        this.neck.rotation.y = Math.sin(T * 0.8) * 0.06;
        this.body.position.y = Math.sin(T * 2) * 0.02;
        face = t < 0.15 ? 'smug' : 'mog';
        break;
      }
      case 'mogged': { // schrumpfen, zurückweichen, erst geschockt, dann traurig
        const k = easeOut(clamp(t / 0.6));
        const sc = 1 - 0.2 * k;
        this.body.scale.set(sc + Math.sin(T * 30) * 0.01 * (1 - k), sc, sc);
        this.body.position.z = -0.6 * k;
        this.body.rotation.x = 0.12 * k;
        this.neck.rotation.x = t < 0.7 ? -0.15 : 0.32;
        if (t < 0.7) { armL.rotation.z = 1.6; armR.rotation.z = -1.6; armL.rotation.x = armR.rotation.x = -0.5; }
        else { armL.rotation.z = 0.02; armR.rotation.z = -0.02; }
        face = t < 0.7 ? 'shocked' : 'sad';
        break;
      }
      case 'flex': { // Arme hoch, Bizeps, wippen
        const b = Math.abs(Math.sin(T * 5));
        this.body.position.y = b * 0.18;
        // Arme schräg nach oben (kein T): abwechselnd pumpen, leicht nach vorne
        const fl = Math.sin(T * 5 + this.seed) * 0.5 + 0.5;
        armL.rotation.z = 2.25 + fl * 0.3; armR.rotation.z = -2.25 - (1 - fl) * 0.3;
        armL.rotation.y = armR.rotation.y = 0;
        armL.rotation.x = -0.35 - fl * 0.2; armR.rotation.x = -0.35 - (1 - fl) * 0.2;
        this.neck.rotation.x = -0.12;
        this.body.rotation.y = Math.sin(T * 2.5) * 0.12;
        face = face === 'mog' ? 'mog' : 'smug';
        break;
      }
      case 'evil': { // Arme ausbreiten, nach vorne lehnen
        const k = easeOut(clamp(t / 0.5));
        armL.rotation.z = 1.1 * k + Math.sin(T * 3) * 0.08;
        armR.rotation.z = -1.1 * k - Math.sin(T * 3) * 0.08;
        armL.rotation.x = armR.rotation.x = -0.6 * k;
        this.body.rotation.x = 0.12 * k;
        this.neck.rotation.x = 0.12 * k;
        this.body.position.y = Math.abs(Math.sin(T * 9)) * 0.04;
        face = 'evil';
        break;
      }
      default: { // idle: atmen, Gewicht verlagern, gelegentliche kleine Gesten, umschauen
        const gs = gesture(T * 0.6, this.seed + 3, 0.3, 1.1);
        this.body.position.y = Math.sin(T * 2.2) * 0.03;
        this.body.rotation.z = Math.sin(T * 0.7) * 0.03;
        this.body.rotation.y = gs.rot;
        armL.rotation.x = gs.lx; armL.rotation.z = gs.lz + Math.sin(T * 1.7) * 0.03;
        armR.rotation.x = gs.rx; armR.rotation.z = gs.rz - Math.sin(T * 1.9) * 0.03;
        legL.rotation.x = Math.sin(T * 0.7) * 0.04; legR.rotation.x = -Math.sin(T * 0.7) * 0.04;
        this.neck.rotation.y = Math.sin(T * 0.6) * 0.18;
        this.neck.rotation.x = gs.nod;
      }
    }
    if (this.look.face === 'admin') face = 'admin'; // der Admin verzieht nie eine Miene
    this.setFace(face, t);
  }
}
