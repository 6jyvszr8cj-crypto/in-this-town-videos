// Kameraeinstellungen für das Hochformat. Jede Einstellung ist eine Funktion des Szenenfortschritts u ∈ [0,1].
import * as THREE from 'three';
import { easeInOut, easeOut, lerp, clamp } from './util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

/**
 * @param {string} type   Einstellung (wide, medium, close_up, dolly_in, dolly_out, orbit, pan, top_down, low_angle, tracking, over_shoulder)
 * @param {object} c      { u, t, dur, focus, head, spread, interior, seed }
 * @returns {{pos: THREE.Vector3, look: THREE.Vector3, fov: number}}
 */
export function cameraShot(type, c) {
  const { u, focus, head, spread } = c;
  const sz = Math.max(1, c.size || 1); // Riesen: Nahaufnahmen weiter weg
  const e = easeInOut(u);
  // Abstand so wählen, dass alle Figuren ins schmale Hochformat passen
  const fit = Math.max(0, spread - 4) * 1.8 * (c.interior ? 0.85 : 1);
  const f = focus;
  let pos, look, fov = 50, roll = 0;

  switch (type) {
    case 'close_up': {
      const d = lerp(9.0, 7.8, e) * sz;
      pos = V(head.x + lerp(1.0, 0.4, e), head.y + 0.3 * sz, head.z + d);
      look = V(head.x, head.y - 1.1 * sz, head.z);
      fov = 40;
      break;
    }
    case 'medium':
      pos = V(f.x + lerp(-1, 1, e), 5.2, f.z + 13 + fit);
      look = V(f.x, 2.6, f.z);
      break;
    case 'dolly_in': {
      const d = lerp(28 + fit, 11 + fit * 0.8, easeOut(u));
      pos = V(f.x, lerp(9, 4.8, easeOut(u)), f.z + d);
      look = V(f.x, lerp(3.4, 2.9, e), f.z);
      break;
    }
    case 'dolly_out': {
      const d = lerp(13 + fit * 0.85, 26 + fit, e);
      pos = V(f.x, lerp(4.5, 9, e), f.z + d);
      look = V(f.x, 3.0, f.z);
      break;
    }
    case 'orbit': {
      const span = c.interior ? 0.55 : 0.8;
      const a = lerp(-span, span, e);
      const r = 17 + fit;
      pos = V(f.x + Math.sin(a) * r, 6.5, f.z + Math.cos(a) * r);
      look = V(f.x, 2.8, f.z);
      break;
    }
    case 'pan': {
      const x = lerp(-5, 5, e);
      pos = V(f.x + x, 5.2, f.z + 16 + fit);
      look = V(f.x + x * 0.55, 2.8, f.z);
      break;
    }
    case 'top_down': {
      const a = lerp(0, 0.6, e);
      const h = lerp(34, 28, e);
      pos = V(f.x + Math.sin(a) * 5, h, f.z + Math.cos(a) * 5 + 2);
      look = V(f.x, 0, f.z);
      fov = 55;
      break;
    }
    case 'low_angle':
      pos = V(f.x + 1.5, 0.9, f.z + lerp(9.5, 8.5, e) + fit * 0.5);
      look = V(f.x, 4.2, f.z);
      fov = 55;
      break;
    case 'tracking':
      pos = V(f.x - 2, 4.8, f.z + 12 + fit);
      look = V(f.x + 0.8, 2.8, f.z);
      break;
    case 'over_shoulder':
      pos = V(head.x - 2.2, head.y + 0.6, head.z + 3.5);
      look = V(f.x + 2, 3.5, f.z - 3);
      break;
    case 'punch_in': { // schneller Ruck von halbnah auf das Gesicht (0,3 s), dann langsames Weiterziehen
      const k = easeOut(clamp(c.t / 0.3));
      const d = (lerp(13 + fit * 0.6, 7.2, k) - 0.6 * e) * sz;
      pos = V(head.x + lerp(0.8, 0.3, k), lerp(5.0 * sz, head.y + 0.4 * sz, k), head.z + d);
      look = V(head.x, lerp(2.8 * sz, head.y - 0.9 * sz, k), head.z);
      fov = lerp(48, 38, k);
      break;
    }
    case 'dutch': { // schräge Kamera, leicht untersicht, langsam heranfahren
      pos = V(f.x + 2.5, 3.2, f.z + lerp(12, 10, e) + fit * 0.8);
      look = V(f.x, 3.6, f.z);
      roll = lerp(0.16, 0.24, e);
      fov = 46;
      break;
    }
    case 'drone': { // hoher, schwungvoller Anflug über das Gelände
      const a = lerp(-0.7, 0.35, e);
      const r = lerp(46, 30, e) + fit;
      pos = V(f.x + Math.sin(a) * r, lerp(26, 13, e), f.z + Math.cos(a) * r);
      look = V(f.x, lerp(1.5, 3.5, e), f.z - 3);
      roll = lerp(-0.06, 0, e);
      fov = 52;
      break;
    }
    case 'rank_shot': { // Gesicht + schwebender Rang darüber, langsames Heranfahren
      pos = V(head.x + lerp(1.2, 0.5, e), head.y + 1.0 * sz, head.z + lerp(12.5, 10.5, e) * sz);
      look = V(head.x, head.y + 0.35 * sz, head.z);
      fov = 42;
      break;
    }
    case 'path': { // feste Kamerafahrt: {from, to, look, look_to, fov, fov_to, ease}
      const P = c.path || {};
      const k = P.ease === 'linear' ? u : P.ease === 'out' ? easeOut(u) : e;
      const A = V(...(P.from || [0, 8, 30])), B = V(...(P.to || P.from || [0, 8, 30]));
      const L0 = V(...(P.look || [0, 3, 0])), L1 = V(...(P.look_to || P.look || [0, 3, 0]));
      pos = A.lerp(B, k);
      look = L0.lerp(L1, k);
      fov = lerp(P.fov || 50, P.fov_to || P.fov || 50, k);
      roll = lerp(P.roll || 0, P.roll_to ?? P.roll ?? 0, k);
      break;
    }
    case 'wide':
    default: {
      const d = (c.interior ? lerp(17, 15, e) : lerp(24, 21.5, e)) + fit;
      pos = V(f.x + lerp(-1.5, 1.5, e), 7.5, f.z + d);
      look = V(f.x, 3.0, f.z);
    }
  }

  // Figuren etwas höher ins Bild setzen: die Untertitel (≈ 65 % Bildhöhe) liegen dann auf Fußhöhe
  if (type === 'close_up') look.y -= 0.25;
  else if (!['top_down', 'low_angle', 'over_shoulder', 'punch_in', 'drone', 'rank_shot', 'path'].includes(type)) look.y -= 1.1;

  // leichte "Handkamera"-Bewegung für Lebendigkeit
  const t = c.t + c.seed;
  pos.x += Math.sin(t * 0.9) * 0.06 + Math.sin(t * 2.3) * 0.02;
  pos.y += Math.sin(t * 1.3) * 0.05;
  // Schnitt-Impuls: die ersten 0.35 s ein Hauch Zoom
  fov *= 1 - 0.05 * (1 - easeOut(clamp(c.t / 0.35)));
  if (c.interior) {
    pos.x = clamp(pos.x, -13, 13);
    pos.y = Math.min(pos.y, 11.5);
  }
  return { pos, look, fov, roll };
}

export const CAMERA_TYPES = ['path', 'wide', 'medium', 'close_up', 'dolly_in', 'dolly_out', 'orbit', 'pan', 'top_down', 'low_angle', 'tracking', 'over_shoulder', 'punch_in', 'dutch', 'drone', 'rank_shot'];
