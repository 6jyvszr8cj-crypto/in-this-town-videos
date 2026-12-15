// Spielzeug-Baukasten: Teddy, Roboter (im Mini-Rennauto), Dino, Spielzeugsoldat, Zuhörer-Spielzeug, Decke,
// Überwachungskamera, Spielzeug-Verpackung, Flohmarkt-Kulisse und die Effekte "toy" (Bewegungen) und "cctv".
// Alle Spielzeuge schauen in +z, Boden bei y=0. userData.animate(mode, u, params) setzt die komplette Pose.
import * as THREE from 'three';
import { block, cylinder, mat, rng, clamp, easeOut, easeInOut, lerp, textTexture } from './util.js';
import * as P from './props.js';
import { patternMat } from './textures.js';
import { analogClock } from './midnight.js';
import { mergeStatic } from './town.js';

const G = () => new THREE.Group();
const DEG = Math.PI / 180;
const glow = (color, k = 2.2) => { const m = new THREE.MeshBasicMaterial({ color, toneMapped: false }); m.color.multiplyScalar(k); return m; };
const pivot = (x, y, z, parent) => { const p = G(); p.position.set(x, y, z); parent.add(p); return p; };
const sphere = (r, material, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), material); m.position.set(x, y, z); m.castShadow = true; return m; };

/** Gemeinsame Hülle: Standard-Modus aus den Requisiten-Parametern, Blickrichtung (look in Grad). */
function rig(g, animate, { mode = 'idle', look = 0 } = {}) {
  g.userData.animate = animate;
  g.userData.mode = mode;
  g.userData.look = look;
  g.userData.update = (t) => animate(g.userData.mode, t, { look: g.userData.look, loop: true });
  animate(mode, 0, { look });
  return g;
}

// ---------------- Teddy ----------------
export function teddy({ color = '#a0673c', mode = 'idle', pose = 'sit', look = 0, seed = 'teddy' } = {}) {
  const g = G();
  const fur = patternMat('carpet', color, [1, 1], { roughness: 1, bumpScale: 0.6 });
  const light = mat('#e8c39a', { roughness: 0.95 });
  const dark = mat('#2a1a10', { roughness: 0.4 });
  const body = pivot(0, 0, 0, g);
  body.add(block(1.45, 1.5, 1.15, null, { y: 1.35, r: 0.35, material: fur }));
  body.add(block(0.95, 0.95, 0.12, null, { y: 1.3, z: 0.56, r: 0.3, material: light }));
  // Flicken mit Stichen (alt und geliebt)
  body.add(block(0.32, 0.32, 0.06, '#3a86ff', { x: -0.35, y: 1.75, z: 0.6, r: 0.03 }));
  for (const d of [-0.12, 0, 0.12]) body.add(block(0.04, 0.12, 0.05, '#f1f1f1', { x: -0.35 + d, y: 1.93, z: 0.62, r: 0 }));
  // Fliege
  const bow = mat('#d62828', { roughness: 0.5 });
  for (const s of [-1, 1]) body.add(block(0.34, 0.3, 0.14, null, { x: s * 0.2, y: 2.0, z: 0.58, r: 0.08, material: bow }));
  body.add(block(0.14, 0.16, 0.16, null, { y: 2.0, z: 0.62, r: 0.04, material: bow }));
  const legs = [-1, 1].map((s) => {
    const p = pivot(s * 0.42, 0.75, 0, body);
    p.add(block(0.62, 1.0, 0.66, null, { y: -0.45, r: 0.25, material: fur }));
    p.add(block(0.5, 0.14, 0.5, null, { y: -0.92, z: 0.05, r: 0.06, material: light }));
    return p;
  });
  const arms = [-1, 1].map((s) => {
    const p = pivot(s * 0.86, 1.92, 0, body);
    p.add(block(0.5, 1.05, 0.52, null, { y: -0.45, r: 0.22, material: fur }));
    p.add(block(0.4, 0.3, 0.44, null, { y: -0.95, r: 0.15, material: light }));
    return p;
  });
  const pizza = G();
  const slice = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.08, 3, 1, false), mat('#f4c56b'));
  slice.scale.set(1, 1, 1.6);
  pizza.add(slice);
  for (const [x, z] of [[0.05, 0.1], [-0.12, -0.2], [0.15, -0.35]]) pizza.add(cylinder(0.08, 0.08, 0.05, '#c1121f', { x, y: 0.06, z }));
  pizza.add(block(0.6, 0.12, 0.16, '#c98a3a', { z: 0.55, r: 0.05 }));
  pizza.position.set(0, -1.05, 0.35);
  pizza.rotation.set(-1.1, 0, 0);
  pizza.visible = false;
  arms[0].add(pizza);
  const neck = pivot(0, 2.08, 0, body);
  const head = pivot(0, 0, 0, neck);
  head.add(block(1.55, 1.35, 1.35, null, { y: 0.66, r: 0.45, material: fur }));
  for (const s of [-1, 1]) {
    const ear = cylinder(0.34, 0.34, 0.26, null, { x: s * 0.62, y: 1.32, z: -0.1, seg: 18, material: fur });
    ear.rotation.x = Math.PI / 2; head.add(ear);
    const inner = cylinder(0.2, 0.2, 0.06, null, { x: s * 0.62, y: 1.32, z: 0.05, seg: 14, material: light });
    inner.rotation.x = Math.PI / 2; head.add(inner);
  }
  head.add(block(0.78, 0.52, 0.36, null, { y: 0.42, z: 0.66, r: 0.2, material: light }));
  head.add(block(0.28, 0.2, 0.14, null, { y: 0.58, z: 0.86, r: 0.08, material: dark }));
  const jaw = pivot(0, 0.28, 0.7, head);
  jaw.add(block(0.42, 0.1, 0.24, null, { y: -0.02, z: 0.05, r: 0.03, material: mat('#5a1a1a') }));
  const eyeMat = mat('#0b0b0b', { roughness: 0.1, metalness: 0.3 });
  const red = glow('#ff2020', 2.4);
  const eyes = [], reds = [], lids = [];
  for (const s of [-1, 1]) {
    const e = sphere(0.15, eyeMat, s * 0.34, 0.86, 0.62); head.add(e); eyes.push(e);
    head.add(sphere(0.045, mat('#ffffff'), s * 0.34 + 0.05, 0.92, 0.76));
    const r = sphere(0.16, red, s * 0.34, 0.86, 0.63); r.visible = false; head.add(r); reds.push(r);
    const lid = pivot(s * 0.34, 1.03, 0.66, head);
    lid.add(block(0.38, 0.34, 0.16, null, { y: -0.17, r: 0.06, material: fur }));
    lid.scale.y = 0.001;
    lids.push(lid);
  }
  const [armL, armR] = arms;
  const [legL, legR] = legs;
  const animate = (mode, u, e = {}) => {
    const T = u;
    const sitting = (e.pose || pose) === 'sit' && !/walk|run|dance/.test(mode);
    body.position.set(0, sitting ? -0.62 : 0.08, 0); body.rotation.set(0, 0, 0); body.scale.set(1, 1, 1);
    for (const p of [armL, armR, legL, legR, neck, head, jaw]) p.rotation.set(0, 0, 0);
    legL.rotation.x = legR.rotation.x = sitting ? -1.45 : 0;
    legL.rotation.z = sitting ? -0.15 : 0; legR.rotation.z = sitting ? 0.15 : 0;
    armL.rotation.z = 0.25; armR.rotation.z = -0.25;
    const baseLook = (e.look || 0) * DEG;
    head.rotation.y = baseLook;
    let lid = 0, redOn = false;
    switch (mode) {
      case 'still': break;
      case 'look': { // Kopf dreht sich ruckartig
        const k = easeOut(clamp(u / 0.35));
        head.rotation.y = lerp(baseLook, (e.angle ?? -40) * DEG, k);
        head.rotation.z = Math.sin(clamp(u / 0.35) * Math.PI) * 0.1;
        break;
      }
      case 'blink': { // langsames, bewusstes Blinzeln
        head.rotation.y = (e.angle ?? 0) * DEG;
        lid = Math.sin(clamp((u - 0.15) / 1.0) * Math.PI);
        head.rotation.z = 0.12 * clamp(u / 0.6);
        break;
      }
      case 'talk': {
        jaw.rotation.x = 0.4 * Math.abs(Math.sin(T * 11));
        head.rotation.z = Math.sin(T * 3) * 0.12;
        neck.rotation.x = -Math.abs(Math.sin(T * 5.5)) * 0.12;
        armR.rotation.x = -1.2 + Math.sin(T * 6) * 0.45; armR.rotation.z = -0.4;
        armL.rotation.x = -0.6 + Math.sin(T * 5 + 1) * 0.3;
        body.rotation.y = Math.sin(T * 2) * 0.1;
        redOn = !!e.red;
        break;
      }
      case 'eat': { // Pizza mampfen
        pizza.visible = true;
        const chew = Math.sin(T * 9);
        armL.rotation.x = -2.0 + chew * 0.25; armL.rotation.z = -0.55;
        jaw.rotation.x = 0.25 + 0.25 * chew;
        head.rotation.x = -0.1 + chew * 0.05;
        body.rotation.z = Math.sin(T * 2.4) * 0.08;
        armR.rotation.z = -0.5 - Math.abs(Math.sin(T * 4)) * 0.3; // patscht sich auf den Bauch
        break;
      }
      case 'walk': case 'run': {
        const f = mode === 'run' ? 13 : 8;
        legL.rotation.x = Math.sin(T * f) * 0.8; legR.rotation.x = -Math.sin(T * f) * 0.8;
        armL.rotation.x = -Math.sin(T * f) * 0.9 - (mode === 'run' ? 0.6 : 0); armR.rotation.x = Math.sin(T * f) * 0.9 - (mode === 'run' ? 0.6 : 0);
        body.position.y += Math.abs(Math.sin(T * f)) * 0.18;
        body.rotation.x = mode === 'run' ? 0.25 : 0.05;
        redOn = !!e.red;
        jaw.rotation.x = mode === 'run' ? 0.35 : 0;
        break;
      }
      case 'creepy': { // Kopf schief, rote Augen, offenes Grinsen
        const k = easeOut(clamp(u / 0.6));
        head.rotation.z = 0.35 * k; neck.rotation.x = 0.12 * k;
        jaw.rotation.x = 0.3 * k;
        redOn = true;
        break;
      }
      case 'point': {
        armR.rotation.x = -1.55; armR.rotation.z = 0.1;
        head.rotation.z = 0.15; jaw.rotation.x = 0.2;
        redOn = !!e.red;
        break;
      }
      case 'dance': {
        body.position.y += Math.abs(Math.sin(T * 7)) * 0.3;
        body.rotation.y = Math.sin(T * 3.5) * 0.5;
        armL.rotation.z = 1.2 + Math.sin(T * 7) * 0.6; armR.rotation.z = -1.2 - Math.sin(T * 7) * 0.6;
        legL.rotation.x = Math.max(0, Math.sin(T * 7)) * -0.6; legR.rotation.x = Math.max(0, -Math.sin(T * 7)) * -0.6;
        break;
      }
      default: // idle: atmen, leicht schwanken
        body.scale.y = 1 + Math.sin(T * 2) * 0.012;
        head.rotation.z = Math.sin(T * 0.8) * 0.05;
        redOn = !!e.red;
    }
    if (mode !== 'blink' && e.lid != null) lid = e.lid;
    for (const l of lids) l.scale.y = Math.max(0.001, lid);
    for (let i = 0; i < 2; i++) { reds[i].visible = redOn; eyes[i].visible = !redOn; }
    if (mode !== 'eat') pizza.visible = false;
  };
  return rig(g, animate, { mode, look });
}

// ---------------- Roboter ----------------
export function robot({ color = '#7d8fa3', mode = 'idle', look = 0, seated = false } = {}) {
  const g = G();
  const metal = mat(color, { metalness: 0.6, roughness: 0.32 });
  const darkM = mat('#2b2f38', { metalness: 0.5, roughness: 0.4 });
  const accent = mat('#ff6b35', { roughness: 0.5 });
  const body = pivot(0, 0, 0, g);
  // Kettenantrieb
  for (const s of [-1, 1]) {
    body.add(block(0.5, 0.55, 1.3, null, { x: s * 0.5, y: 0.28, r: 0.2, material: darkM }));
    for (const z of [-0.4, 0, 0.4]) { const w = cylinder(0.18, 0.18, 0.52, '#9aa3ab', { x: s * 0.5, y: 0.28, z, seg: 10 }); w.rotation.z = Math.PI / 2; body.add(w); }
  }
  body.add(block(1.45, 1.35, 1.05, null, { y: 1.3, r: 0.12, material: metal }));
  body.add(block(0.95, 0.6, 0.08, null, { y: 1.35, z: 0.54, r: 0.04, material: darkM }));
  const leds = ['#ff3b3b', '#3dff7a', '#ffd60a'].map((c, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.05), glow(c, 2.0)); m.position.set(-0.27 + i * 0.27, 1.42, 0.6); body.add(m); return m; });
  body.add(block(0.6, 0.1, 0.05, '#9aa3ab', { y: 1.15, z: 0.59, r: 0 }));
  const arms = [-1, 1].map((s) => {
    const p = pivot(s * 0.88, 1.8, 0, body);
    p.add(cylinder(0.12, 0.12, 0.9, '#9aa3ab', { y: -0.4, seg: 10 }));
    p.add(block(0.36, 0.36, 0.36, null, { y: 0, r: 0.12, material: accent }));
    const claw = block(0.34, 0.22, 0.3, null, { y: -0.92, r: 0.06, material: darkM });
    p.add(claw);
    return p;
  });
  const neck = pivot(0, 2.0, 0, body);
  const head = pivot(0, 0, 0, neck);
  head.add(block(1.15, 0.9, 0.95, null, { y: 0.5, r: 0.14, material: metal }));
  head.add(block(0.95, 0.42, 0.06, null, { y: 0.52, z: 0.48, r: 0.06, material: mat('#0b0d12', { roughness: 0.1, metalness: 0.4 }) }));
  const cyan = glow('#38f6ff', 2.4), redE = glow('#ff2020', 2.6);
  const eyes = [-1, 1].map((s) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 0.04), cyan); m.position.set(s * 0.22, 0.53, 0.52); head.add(m); return m; });
  head.add(cylinder(0.04, 0.04, 0.5, '#9aa3ab', { y: 1.18 }));
  const ant = sphere(0.12, glow('#ff3b3b', 2.2), 0, 1.47, 0); head.add(ant);
  for (const s of [-1, 1]) { const ear = cylinder(0.16, 0.16, 0.12, '#ff6b35', { x: s * 0.62, y: 0.5, seg: 12 }); ear.rotation.z = Math.PI / 2; head.add(ear); }
  const [armL, armR] = arms;
  const animate = (mode, u, e = {}) => {
    const T = u;
    body.position.set(0, seated ? -0.3 : 0, 0); body.rotation.set(0, 0, 0);
    for (const p of [armL, armR, neck, head]) p.rotation.set(0, 0, 0);
    armL.rotation.z = 0.15; armR.rotation.z = -0.15;
    head.rotation.y = (e.look || 0) * DEG;
    let red = !!e.red;
    switch (mode) {
      case 'drive': // Lenkrad fest im Griff, wackelt bei Kurven
        armL.rotation.x = armR.rotation.x = -1.2;
        armL.rotation.z = -0.25; armR.rotation.z = 0.25;
        head.rotation.z = Math.sin(T * 3) * 0.15;
        body.rotation.z = Math.sin(T * 2.2) * 0.06;
        break;
      case 'point': {
        const k = easeOut(clamp(u / 0.25));
        armR.rotation.x = -1.6 * k; armR.rotation.z = -0.15 + 0.25 * k;
        head.rotation.x = -0.1 * k; body.rotation.x = 0.08 * k;
        red = true;
        break;
      }
      case 'dance': { // Roboter-Tanz: ruckartige 90°-Posen im Takt
        const beat = Math.floor(T * 4) % 4;
        armL.rotation.x = [-1.57, 0, -3.0, -1.57][beat]; armR.rotation.x = [0, -1.57, -1.57, -3.0][beat];
        head.rotation.y = [0.4, -0.4, 0.4, -0.4][beat];
        body.position.y += beat % 2 ? 0.12 : 0;
        break;
      }
      case 'run':
        armL.rotation.x = Math.sin(T * 14) * 1.0; armR.rotation.x = -Math.sin(T * 14) * 1.0;
        body.position.y += Math.abs(Math.sin(T * 14)) * 0.12; body.rotation.x = 0.15;
        red = !!e.red;
        break;
      case 'creepy': red = true; head.rotation.z = 0.2 * clamp(u / 0.4); break;
      case 'still': break;
      default:
        head.rotation.z = Math.sin(T * 1.3) * 0.06;
        armR.rotation.x = Math.sin(T * 1.1) * 0.15;
    }
    for (const m of eyes) m.material = red ? redE : cyan;
    const blink = (T * 1.7) % 3 < 0.12;
    for (const m of eyes) m.scale.y = blink ? 0.15 : 1;
    leds.forEach((m, i) => { m.visible = Math.sin(T * 5 + i * 2) > -0.3; });
    ant.scale.setScalar(0.8 + 0.3 * Math.abs(Math.sin(T * 4)));
  };
  return rig(g, animate, { mode, look });
}

/** Mini-Rennauto (Bug in +x wie alle Autos) mit Roboter am Steuer. */
export function robotCar({ color = '#e63946', mode = 'drive' } = {}) {
  const g = G();
  const paint = mat(color, { metalness: 0.35, roughness: 0.25 });
  g.add(block(3.4, 0.7, 1.9, null, { y: 0.65, r: 0.25, material: paint }));
  g.add(block(1.2, 0.5, 1.7, null, { x: 1.3, y: 1.0, r: 0.2, material: paint }));
  g.add(block(0.4, 0.12, 2.0, '#111', { x: -1.7, y: 1.55, r: 0.04 }));
  for (const s of [-1, 1]) g.add(block(0.15, 0.55, 0.12, '#111', { x: -1.6, y: 1.2, z: s * 0.8, r: 0 }));
  g.add(new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.5), new THREE.MeshStandardMaterial({ map: textTexture('7', { w: 128, h: 72, bg: '#ffffff', fg: '#111', font: 'bold 60px sans-serif' }) })).translateY(0.75).translateZ(0.96));
  g.add(block(0.3, 0.25, 1.3, null, { x: 1.75, y: 0.75, r: 0.06, material: glow('#fff6d0', 1.3) }));
  const wheels = [];
  for (const x of [-1.1, 1.1]) for (const s of [-1, 1]) {
    const w = G(); w.position.set(x, 0.42, s * 1.0);
    const tire = cylinder(0.42, 0.42, 0.35, '#151515', { seg: 16 }); tire.rotation.x = Math.PI / 2; w.add(tire);
    const hub = cylinder(0.2, 0.2, 0.37, '#d9d9d9', { seg: 8 }); hub.rotation.x = Math.PI / 2; w.add(hub);
    g.add(w); wheels.push(w);
  }
  const bot = robot({ seated: true, mode: 'drive' });
  bot.scale.setScalar(0.62);
  bot.position.set(-0.2, 0.75, 0);
  bot.rotation.y = Math.PI / 2;
  delete bot.userData.update;
  g.add(bot);
  const animate = (m, u, e = {}) => {
    for (const w of wheels) w.rotation.z = -u * 12;
    bot.userData.animate(m === 'point' ? 'point' : 'drive', u, e);
    g.children[0].rotation.z = Math.sin(u * 9) * 0.02;
  };
  return rig(g, animate, { mode });
}

// ---------------- Dino ----------------
export function dino({ color = '#43aa8b', mode = 'idle', look = 0 } = {}) {
  const g = G();
  const skin = mat(color, { roughness: 0.55 });
  const belly = mat('#c7f9cc', { roughness: 0.7 });
  const spikeM = mat('#ff9f1c');
  const body = pivot(0, 0, 0, g);
  const torso = pivot(0, 1.6, 0, body);
  torso.add(block(1.4, 1.5, 1.9, null, { r: 0.4, material: skin }));
  torso.add(block(1.0, 1.1, 0.2, null, { y: -0.1, z: 0.9, r: 0.3, material: belly }));
  for (let i = 0; i < 4; i++) { const s = block(0.12, 0.42, 0.42, null, { y: 0.8, z: 0.6 - i * 0.45, r: 0.04, material: spikeM }); s.rotation.x = Math.PI / 4; torso.add(s); }
  const tail = [];
  let parent = torso, z = -0.9;
  for (let i = 0; i < 3; i++) {
    const p = pivot(0, -0.1 - i * 0.08, z, parent);
    const sz = 0.9 - i * 0.25;
    p.add(block(sz, sz, 0.9, null, { z: -0.4, r: 0.2, material: skin }));
    const sp = block(0.1, 0.3, 0.3, null, { y: sz / 2, z: -0.4, r: 0.03, material: spikeM }); sp.rotation.x = Math.PI / 4; p.add(sp);
    tail.push(p); parent = p; z = -0.8;
  }
  const legs = [-1, 1].map((s) => {
    const p = pivot(s * 0.5, 1.1, -0.1, body);
    p.add(block(0.6, 1.1, 0.75, null, { y: -0.5, r: 0.2, material: skin }));
    p.add(block(0.7, 0.2, 0.95, null, { y: -1.0, z: 0.1, r: 0.06, material: skin }));
    for (const d of [-0.2, 0, 0.2]) p.add(block(0.12, 0.12, 0.14, '#ffffff', { x: d, y: -1.0, z: 0.6, r: 0.03 }));
    return p;
  });
  const arms = [-1, 1].map((s) => { const p = pivot(s * 0.72, 1.95, 0.75, body); p.add(block(0.22, 0.5, 0.22, null, { y: -0.2, z: 0.1, r: 0.08, material: skin })); return p; });
  const neck = pivot(0, 2.25, 0.55, body);
  const head = pivot(0, 0, 0, neck);
  head.add(block(1.25, 0.95, 1.5, null, { y: 0.45, z: 0.45, r: 0.3, material: skin }));
  const jaw = pivot(0, 0.12, 0.0, head);
  jaw.add(block(1.1, 0.32, 1.35, null, { y: -0.12, z: 0.55, r: 0.14, material: skin }));
  jaw.add(block(0.9, 0.06, 1.05, null, { y: 0.05, z: 0.6, r: 0.02, material: mat('#b23a48') }));
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) head.add(block(0.1, 0.16, 0.1, '#ffffff', { x: s * (0.44 - i * 0.02), y: 0.02, z: 0.75 + i * 0.12, r: 0.02 }));
  for (const s of [-1, 1]) {
    head.add(sphere(0.17, mat('#ffffff'), s * 0.45, 0.78, 0.75));
    head.add(sphere(0.09, mat('#111', { roughness: 0.1 }), s * 0.47, 0.8, 0.88));
    head.add(block(0.08, 0.08, 0.05, '#111', { x: s * 0.2, y: 0.55, z: 1.21, r: 0 }));
  }
  const [legL, legR] = legs;
  const animate = (mode, u, e = {}) => {
    const T = u;
    body.position.set(0, 0, 0); body.rotation.set(0, 0, 0);
    for (const p of [...tail, legL, legR, ...arms, neck, head, jaw]) p.rotation.set(0, 0, 0);
    head.rotation.y = (e.look || 0) * DEG;
    for (const [i, p] of tail.entries()) p.rotation.y = Math.sin(T * 2 - i * 0.6) * 0.12;
    switch (mode) {
      case 'dance': { // hüpfen, Hüftschwung, Schwanzwedeln, Ärmchen hoch
        const b = Math.abs(Math.sin(T * 6.5));
        body.position.y = b * 0.55;
        body.rotation.y = Math.sin(T * 3.25) * 0.6;
        body.rotation.z = Math.sin(T * 6.5) * 0.12;
        for (const [i, p] of tail.entries()) p.rotation.y = Math.sin(T * 9 - i * 0.7) * 0.6;
        for (const [i, a] of arms.entries()) a.rotation.x = -1.6 + Math.sin(T * 13 + i * Math.PI) * 0.5;
        legL.rotation.x = -b * 0.5; legR.rotation.x = -(1 - b) * 0.5;
        head.rotation.x = -Math.sin(T * 13) * 0.12;
        jaw.rotation.x = 0.25 + Math.sin(T * 6.5) * 0.15;
        break;
      }
      case 'roar': {
        const k = easeOut(clamp(u / 0.3));
        head.rotation.x = -0.45 * k; jaw.rotation.x = 0.75 * k + Math.sin(T * 40) * 0.04 * k;
        body.rotation.x = -0.1 * k;
        for (const a of arms) a.rotation.x = -1.2 * k;
        break;
      }
      case 'run': {
        legL.rotation.x = Math.sin(T * 13) * 0.9; legR.rotation.x = -Math.sin(T * 13) * 0.9;
        body.position.y = Math.abs(Math.sin(T * 13)) * 0.25; body.rotation.x = 0.15;
        jaw.rotation.x = 0.45 + Math.sin(T * 13) * 0.1;
        for (const [i, p] of tail.entries()) p.rotation.y = Math.sin(T * 13 - i * 0.6) * 0.35;
        break;
      }
      case 'point': head.rotation.x = -0.1; jaw.rotation.x = 0.3; break;
      case 'still': break;
      default:
        head.rotation.x = Math.sin(T * 1.6) * 0.05;
        jaw.rotation.x = Math.max(0, Math.sin(T * 0.9)) * 0.08;
    }
  };
  return rig(g, animate, { mode, look });
}

// ---------------- Spielzeugsoldat ----------------
export function toySoldier({ mode = 'idle', look = 0 } = {}) {
  const g = G();
  const red = mat('#c1121f', { roughness: 0.4 }), blue = mat('#1d3557', { roughness: 0.4 }), gold = mat('#ffcc33', { metalness: 0.8, roughness: 0.25 });
  const white = mat('#f8f9fa'), skin = mat('#f6d7b0', { roughness: 0.35 });
  const body = pivot(0, 0, 0, g);
  body.add(block(1.1, 0.25, 0.9, '#2b2d42', { y: 0.12, r: 0.05 }));
  const legs = [-1, 1].map((s) => { const p = pivot(s * 0.25, 1.3, 0, body); p.add(block(0.42, 1.05, 0.5, null, { y: -0.55, r: 0.06, material: blue })); p.add(block(0.08, 1.0, 0.52, null, { x: s * 0.2, y: -0.55, r: 0, material: white })); p.add(block(0.44, 0.22, 0.6, '#111', { y: -1.08, z: 0.05, r: 0.05 })); return p; });
  body.add(block(1.0, 1.1, 0.65, null, { y: 1.85, r: 0.1, material: red }));
  for (const s of [-1, 1]) { const b = block(0.12, 1.25, 0.05, null, { y: 1.85, z: 0.34, r: 0, material: white }); b.rotation.z = s * 0.7; body.add(b); }
  for (const y of [1.55, 1.85, 2.15]) body.add(sphere(0.06, gold, 0, y, 0.35));
  for (const s of [-1, 1]) body.add(block(0.35, 0.12, 0.45, null, { x: s * 0.55, y: 2.42, r: 0.04, material: gold }));
  const arms = [-1, 1].map((s) => { const p = pivot(s * 0.62, 2.3, 0, body); p.add(block(0.32, 0.95, 0.36, null, { y: -0.42, r: 0.08, material: red })); p.add(block(0.3, 0.25, 0.3, null, { y: -0.98, r: 0.08, material: white })); return p; });
  const stick = block(0.07, 0.07, 1.6, '#6b3e26', { y: -1.0, z: 0.75, r: 0 });
  arms[0].add(stick);
  const neck = pivot(0, 2.45, 0, body);
  const head = pivot(0, 0, 0, neck);
  head.add(block(0.72, 0.72, 0.68, null, { y: 0.36, r: 0.14, material: skin }));
  for (const s of [-1, 1]) { head.add(sphere(0.07, mat('#111'), s * 0.15, 0.45, 0.33)); head.add(sphere(0.08, mat('#ff8fab'), s * 0.24, 0.27, 0.3)); }
  head.add(block(0.35, 0.08, 0.05, '#5a1a1a', { y: 0.22, z: 0.35, r: 0 }));
  head.add(block(0.4, 0.08, 0.08, '#2b1b10', { y: 0.32, z: 0.35, r: 0.03 }));
  head.add(cylinder(0.4, 0.38, 0.95, '#111111', { y: 1.15, seg: 16 }));
  head.add(block(0.32, 0.3, 0.06, null, { y: 1.05, z: 0.39, r: 0.04, material: gold }));
  head.add(block(0.14, 0.45, 0.14, null, { y: 1.8, r: 0.06, material: red }));
  const [armL, armR] = arms, [legL, legR] = legs;
  const animate = (mode, u, e = {}) => {
    const T = u;
    body.position.set(0, 0, 0); body.rotation.set(0, 0, 0);
    for (const p of [armL, armR, legL, legR, neck, head]) p.rotation.set(0, 0, 0);
    head.rotation.y = (e.look || 0) * DEG;
    stick.visible = mode === 'speech';
    switch (mode) {
      case 'speech': { // auf die Tafel zeigen, aufgeregt hüpfen, Faust in die Luft
        const tap = Math.sin(T * 6);
        armL.rotation.x = -1.2 + tap * 0.35; armL.rotation.z = 0.3;
        armR.rotation.x = -2.6 + Math.abs(Math.sin(T * 3)) * 0.8;
        body.position.y = Math.abs(Math.sin(T * 6)) * 0.15;
        body.rotation.y = Math.sin(T * 1.5) * 0.4;
        neck.rotation.x = -0.1 + tap * 0.05;
        break;
      }
      case 'march': case 'run': {
        const f = mode === 'run' ? 14 : 7;
        legL.rotation.x = Math.sin(T * f) * 0.7; legR.rotation.x = -Math.sin(T * f) * 0.7;
        armL.rotation.x = -Math.sin(T * f) * 0.8; armR.rotation.x = Math.sin(T * f) * 0.8;
        body.position.y = Math.abs(Math.sin(T * f)) * 0.1;
        break;
      }
      case 'salute': armR.rotation.x = -2.6; armR.rotation.z = 0.6; break;
      case 'point': armR.rotation.x = -1.6; break;
      case 'still': break;
      default: armL.rotation.z = 0.05; armR.rotation.z = -0.05; body.position.y = Math.sin(T * 2) * 0.01;
    }
  };
  return rig(g, animate, { mode, look });
}

/** Geheimes Treffen: Tafel "OPERATION: MAX" + Zuhörer (Ente, Bauklotz-Roboter, Mini-Teddy, Hase). */
export function meetingBoard() {
  const g = G();
  for (const s of [-1, 1]) { const leg = block(0.15, 3.4, 0.15, '#8d5a3b', { x: s * 1.1, y: 1.7, r: 0.02 }); leg.rotation.x = -0.15; g.add(leg); }
  const tex = (() => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 360;
    const x = c.getContext('2d');
    x.fillStyle = '#2f4f3e'; x.fillRect(0, 0, 512, 360);
    x.strokeStyle = '#8d5a3b'; x.lineWidth = 18; x.strokeRect(0, 0, 512, 360);
    x.fillStyle = '#f1f1f1'; x.font = 'bold 50px sans-serif'; x.textAlign = 'center';
    x.fillText('OPERATION:', 256, 70); x.fillStyle = '#ffd60a'; x.font = 'bold 70px sans-serif'; x.fillText('MAX', 256, 140);
    x.strokeStyle = '#f1f1f1'; x.lineWidth = 6;
    x.strokeRect(80, 180, 60, 60); x.beginPath(); x.moveTo(110, 240); x.lineTo(110, 310); x.moveTo(80, 270); x.lineTo(140, 270); x.moveTo(110, 310); x.lineTo(85, 345); x.moveTo(110, 310); x.lineTo(135, 345); x.stroke();
    x.strokeStyle = '#ff3b3b'; x.lineWidth = 10; x.beginPath(); x.moveTo(60, 170); x.lineTo(160, 350); x.moveTo(160, 170); x.lineTo(60, 350); x.stroke();
    x.strokeStyle = '#f1f1f1'; x.lineWidth = 6; x.strokeRect(300, 230, 120, 90); x.beginPath(); x.moveTo(170, 270); x.lineTo(290, 270); x.lineTo(275, 255); x.moveTo(290, 270); x.lineTo(275, 285); x.stroke();
    x.fillStyle = '#f1f1f1'; x.font = 'bold 30px sans-serif'; x.fillText('BOX', 360, 285);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  g.add(block(2.8, 2.0, 0.12, '#8d5a3b', { y: 2.6, r: 0.02 }));
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.82), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
  m.position.set(0, 2.6, 0.07); g.add(m);
  return g;
}

export function toyAudience({ seed = 'audience' } = {}) {
  const g = G();
  const duck = G();
  duck.add(block(0.9, 0.7, 1.1, '#ffd60a', { y: 0.35, r: 0.3 }));
  duck.add(block(0.65, 0.6, 0.6, '#ffd60a', { y: 0.95, z: 0.25, r: 0.25 }));
  duck.add(block(0.35, 0.14, 0.3, '#ff8c00', { y: 0.9, z: 0.65, r: 0.05 }));
  for (const s of [-1, 1]) duck.add(sphere(0.06, mat('#111'), s * 0.18, 1.08, 0.54));
  duck.position.set(-1.6, 0, 0); g.add(duck);
  const blockBot = G();
  ['#3a86ff', '#ff006e', '#ffbe0b'].forEach((c, i) => blockBot.add(block(0.8 - i * 0.1, 0.55, 0.7, c, { y: 0.28 + i * 0.55, r: 0.05 })));
  for (const s of [-1, 1]) blockBot.add(sphere(0.07, mat('#111'), s * 0.15, 1.45, 0.33));
  blockBot.position.set(-0.5, 0, 0.3); g.add(blockBot);
  const mini = teddy({ color: '#d4a373', mode: 'idle' }); mini.scale.setScalar(0.55); mini.position.set(0.6, 0, 0.1); g.add(mini);
  const bunny = G();
  bunny.add(block(0.75, 0.85, 0.65, '#f1f1f1', { y: 0.42, r: 0.25 }));
  bunny.add(block(0.7, 0.6, 0.6, '#f1f1f1', { y: 1.1, r: 0.25 }));
  for (const s of [-1, 1]) { bunny.add(block(0.16, 0.65, 0.1, '#ffb3c6', { x: s * 0.18, y: 1.7, r: 0.05 })); bunny.add(sphere(0.06, mat('#111'), s * 0.15, 1.18, 0.3)); }
  bunny.position.set(1.6, 0, 0); g.add(bunny);
  const all = [duck, blockBot, mini, bunny];
  g.userData.update = (t) => {
    all.forEach((o, i) => { o.position.y = Math.abs(Math.sin(t * 5 + i)) * 0.1; o.rotation.z = Math.sin(t * 3 + i) * 0.08; });
    mini.userData.animate('idle', t, {});
  };
  return g;
}

// ---------------- Requisiten fürs Zimmer ----------------
/** Zitternder Hügel unter der Bettdecke (Max versteckt sich). */
export function blanketLump({ color = '#5e548e', mode = 'shiver' } = {}) {
  const g = G();
  const m = patternMat('carpet', color, [1, 1], { roughness: 1 });
  const lump = G();
  lump.add(block(3.9, 1.5, 5.6, null, { y: 0.55, r: 0.6, material: m }));
  lump.add(block(2.6, 1.3, 2.0, null, { y: 1.1, z: -1.6, r: 0.6, material: m }));
  g.add(lump);
  g.userData.mode = mode;
  g.userData.animate = (mm, u) => {
    const s = mm === 'shiver' ? 1 : 0;
    lump.position.x = Math.sin(u * 47) * 0.05 * s;
    lump.scale.y = 1 + Math.sin(u * 31) * 0.03 * s;
  };
  g.userData.update = (t) => g.userData.animate(g.userData.mode, t);
  return g;
}

export function securityCam() {
  const g = G();
  g.add(block(0.5, 0.5, 0.5, '#e9ecef', { y: 0.25, r: 0.08 }));
  const head = G(); head.position.y = 0.7; g.add(head);
  head.add(block(0.9, 0.6, 1.2, '#f8f9fa', { r: 0.2 }));
  const lens = cylinder(0.24, 0.24, 0.2, '#111', { z: 0.62, seg: 16 }); lens.rotation.x = Math.PI / 2; head.add(lens);
  head.add(sphere(0.12, mat('#1d3557', { metalness: 0.6, roughness: 0.05 }), 0, 0, 0.72));
  const led = sphere(0.06, glow('#ff2020', 3), 0.3, 0.2, 0.6); head.add(led);
  g.userData.update = (t) => { led.visible = Math.sin(t * 6) > 0; head.rotation.y = Math.sin(t * 0.5) * 0.15; };
  return g;
}

/** Spielzeug-Verpackung (Blister) um eine Figur, Vorderseite +z. {title, subtitle} */
export function toyPackage({ title = 'MAX', subtitle = 'LIMITED EDITION' } = {}) {
  const g = G();
  const W = 7.6, H = 12.6;
  const card = (() => {
    const c = document.createElement('canvas'); c.width = 608; c.height = 1008;
    const x = c.getContext('2d');
    const gr = x.createLinearGradient(0, 0, 0, 1008); gr.addColorStop(0, '#ff006e'); gr.addColorStop(0.5, '#8338ec'); gr.addColorStop(1, '#3a86ff');
    x.fillStyle = gr; x.fillRect(0, 0, 608, 1008);
    x.fillStyle = 'rgba(255,255,255,0.12)';
    for (let i = -10; i < 20; i++) { x.save(); x.translate(304, 504); x.rotate(i * 0.21); x.fillRect(0, -6, 900, 12); x.restore(); }
    x.fillStyle = '#111'; x.beginPath(); x.ellipse(304, 34, 50, 14, 0, 0, Math.PI * 2); x.fill();
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineJoin = 'round'; x.strokeStyle = '#111'; x.lineWidth = 18; x.font = '900 150px Inter, Arial, sans-serif';
    x.strokeText(title, 304, 140); x.fillStyle = '#ffd60a'; x.fillText(title, 304, 140);
    x.fillStyle = '#e01e37'; x.fillRect(0, 214, 608, 74);
    x.fillStyle = '#ffffff'; x.font = '900 52px Inter, Arial, sans-serif'; x.fillText(subtitle, 304, 252);
    x.fillStyle = '#ffd60a'; x.beginPath();
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, r = i % 2 ? 46 : 70; x.lineTo(520 + Math.cos(a) * r, 380 + Math.sin(a) * r); }
    x.fill(); x.fillStyle = '#e01e37'; x.font = '900 34px Inter, Arial, sans-serif'; x.fillText('NEW!', 520, 382);
    x.fillStyle = '#ffffff'; x.font = '800 30px Inter, Arial, sans-serif'; x.fillText('ACTION FIGURE · AGES 3+', 304, 960);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  g.add(block(W + 0.2, H + 0.2, 0.3, '#ffffff', { y: H / 2, z: -1.25, r: 0.05 }));
  const front = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ map: card, roughness: 0.55 }));
  front.position.set(0, H / 2, -1.08); g.add(front);
  g.add(block(W, 0.5, 2.6, '#e9ecef', { y: 0.25, z: 0.0, r: 0.05 }));
  const plastic = new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0, transmission: 0, depthWrite: false, side: THREE.DoubleSide });
  const bubble = new THREE.Mesh(new THREE.BoxGeometry(6.6, 8.6, 2.4), plastic);
  bubble.position.set(0, 4.7, 0.1); g.add(bubble);
  for (const x of [-2.6, 2.2]) { const s = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 8.4), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, depthWrite: false })); s.position.set(x, 4.7, 1.32); s.rotation.z = 0.1; g.add(s); }
  return g;
}

/** Pappkarton "TOYS" mit offenen Klappen. */
export function toyBox() {
  const g = G();
  const card = mat('#c8a165', { roughness: 0.95 });
  g.add(block(5, 3, 3.6, null, { y: 1.5, r: 0.05, material: card }));
  g.add(block(4.7, 0.1, 3.3, '#3b2a1a', { y: 2.95, r: 0 }));
  for (const s of [-1, 1]) { const f = block(5, 0.08, 1.6, null, { y: 3.0, z: s * 2.5, r: 0, material: card }); f.rotation.x = s * 0.5; g.add(f); }
  g.add(new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.1), new THREE.MeshStandardMaterial({ map: textTexture('TOYS', { w: 512, h: 176, bg: '#c8a165', fg: '#1b1b1b', font: 'bold 150px sans-serif' }), roughness: 0.95 })).translateY(1.6).translateZ(1.81));
  for (let i = 0; i < 8; i++) g.add(block(0.4, 0.05, 0.4, '#d9d2c3', { x: -2 + i * 0.55, y: 3.06, z: (i % 3) - 1, r: 0 }));
  return g;
}

// ---------------- Flohmarkt ----------------
export function fleaMarket() {
  const g = G();
  const r = rng('flea');
  const floor = (w, d, material, { x = 0, y = 0, z = 0 } = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), material); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; g.add(m); };
  floor(600, 600, patternMat('grass', '#6dbb5a', [60, 60]));
  floor(40, 140, patternMat('asphalt', '#5b5e66', [4, 14], { roughness: 0.95 }), { y: 0.02, z: -40 });
  for (let z = 20; z > -110; z -= 5) floor(0.2, 2.2, mat('#f5f5f5'), { x: 0, y: 0.03, z });
  const CLOTH = ['#e63946', '#2a9d8f', '#f4a261', '#9b5de5', '#3a86ff', '#ffbe0b', '#43aa8b', '#f15bb5'];
  const ITEMS = [
    () => P.bookStack(), () => P.boxes({ seed: `fb${r()}`, count: 2 }), () => P.tv({}), () => P.plant(), () => P.ball({ color: r.pick(CLOTH) }),
    () => { const c = analogClock({ radius: 0.6, glow: false }); c.position.y = 0.7; const w = G(); w.add(c); w.add(block(1.4, 0.2, 0.6, '#6b3e26', { y: 0.1 })); return w; },
    () => { const v = G(); v.add(cylinder(0.35, 0.5, 1.2, r.pick(['#1d3557', '#e9c46a', '#b23a48']), { y: 0.6, seg: 14 })); return v; },
    () => { const l = G(); l.add(cylinder(0.08, 0.3, 1.2, '#444', { y: 0.6 })); l.add(cylinder(0.25, 0.55, 0.6, '#f4f1de', { y: 1.4, seg: 14 })); return l; },
    () => { const d = G(); d.add(block(1.0, 0.7, 0.8, '#ff006e', { y: 0.35, r: 0.15 })); d.add(block(0.5, 0.5, 0.5, '#ffd60a', { y: 0.95, r: 0.15 })); return d; },
  ];
  const stall = (x, z, rot, cloth, items = true) => {
    const s = G();
    const tab = P.table({ w: 5, d: 2.6, color: '#8d6748' }); s.add(tab);
    s.add(block(5.2, 0.1, 2.8, cloth, { y: 2.38, r: 0.02 }));
    s.add(block(5.2, 1.6, 0.06, cloth, { y: 1.6, z: 1.42, r: 0 }));
    for (const px of [-2.6, 2.6]) for (const pz of [-1.6, 1.6]) s.add(cylinder(0.08, 0.08, 6.2, '#dddddd', { x: px, y: 3.1, z: pz, seg: 8 }));
    const roof = block(6, 0.25, 4, null, { y: 6.3, r: 0.05, material: patternMat('stripes', `${cloth}/#ffffff`, [3, 1]) });
    roof.rotation.x = -0.12; s.add(roof);
    for (let i = 0; i < 7; i++) s.add(block(0.86, 0.5, 0.06, null, { x: -2.6 + i * 0.86, y: 5.95, z: 2.05, r: 0, material: mat(i % 2 ? '#ffffff' : cloth) }));
    if (items) for (let i = 0; i < 4; i++) { const it = r.pick(ITEMS)(); it.position.set(-1.9 + i * 1.25 + r.range(-0.15, 0.15), 2.43, r.range(-0.6, 0.3)); it.scale.multiplyScalar(r.range(0.6, 0.8)); s.add(it); }
    s.position.set(x, 0, z); s.rotation.y = rot;
    g.add(s);
    return s;
  };
  for (const side of [-1, 1]) for (let z = 4; z > -80; z -= 8) {
    if (side > 0 && z === 4) continue; // Platz für den Teddy-Stand
    stall(side * 7.5, z, -side * Math.PI / 2, r.pick(CLOTH));
  }
  const teddyStall = stall(7.5, 4, -Math.PI / 2, '#b23a48', false);
  // Preisschild "$5" am Teddy-Stand
  const tag = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.9), new THREE.MeshStandardMaterial({ map: textTexture('$5', { w: 256, h: 160, bg: '#fff3b0', fg: '#d62828', font: 'bold 120px sans-serif' }) }));
  tag.position.set(-1.0, 2.9, 1.0); tag.rotation.y = 0; teddyStall.add(tag);
  for (const [px, pz] of [[1.6, -0.6], [2.2, 0.4]]) { const b = P.boxes({ seed: `tb${px}`, count: 1 }); b.position.set(px, 2.43, pz); b.scale.setScalar(0.7); teddyStall.add(b); }
  // Lichterketten, Bäume, Zaun, parkende Autos
  for (let z = 4; z > -80; z -= 8) for (let k = 0; k < 9; k++) {
    const x = -6.5 + k * 1.6;
    const bulb = sphere(0.14, new THREE.MeshBasicMaterial({ color: r.pick(['#ffd166', '#ff6b6b', '#4cc9f0', '#80ed99']), toneMapped: false }), x, 7.6 - Math.sin((k / 8) * Math.PI) * 0.9, z);
    bulb.castShadow = false; g.add(bulb);
  }
  for (let z = 10; z > -90; z -= 11) for (const s of [-1, 1]) { const t = P.tree({ seed: `fleat${s}${z}`, scale: 1.3 }); t.position.set(s * 16, 0, z); g.add(t); }
  for (let z = 15; z > -90; z -= 9) for (const s of [-1, 1]) { const c = P.car({ color: r.pick(CLOTH) }); c.position.set(s * 22, 0, z); c.rotation.y = s > 0 ? Math.PI : 0; g.add(c); }
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(14, 2.2), new THREE.MeshStandardMaterial({ map: textTexture('FLEA MARKET', { w: 1024, h: 160, bg: '#ffbe0b', fg: '#3b2a1a', font: 'bold 120px sans-serif' }), side: THREE.DoubleSide }));
  banner.position.set(0, 9.5, -30); g.add(banner);
  for (const s of [-1, 1]) g.add(cylinder(0.15, 0.15, 10.5, '#6b3e26', { x: s * 7.2, y: 5.25, z: -30 }));
  mergeStatic(g);
  return { group: g, size: 40, fogSize: 70, crowdArea: { x: [-4.5, 4.5], z: [-26, -6] }, anchors: { teddy_table: [6.2, 2.43, 4], aisle: [0, 0, 2] } };
}

// ---------------- Effekte ----------------
/** Spielzeug bewegt sich: {target, mode, at, duration?, angle?, look?, red?, turn_to?, turn_dur?} */
export class ToyFx {
  constructor(e, ctx) {
    this.obj = ctx.prop(e.target);
    this.e = e; this.t0 = e.t; this.dur = e.duration ?? Infinity;
    this.yaw0 = null;
  }

  update(t) {
    const o = this.obj;
    if (!o || !o.userData.animate || t < this.t0 || t >= this.t0 + this.dur) return;
    const e = this.e, u = t - this.t0;
    o.userData.animate(e.mode || o.userData.mode, u, { look: e.look ?? o.userData.look, angle: e.angle, red: e.red, pose: e.pose, lid: e.lid });
    if (e.turn_to != null) {
      this.yaw0 ??= o.rotation.y;
      o.rotation.y = lerp(this.yaw0, (e.turn_to * Math.PI) / 180, easeOut(clamp(u / (e.turn_dur || 0.3))));
    }
    if (e.hop) o.position.y = (this.y0 ??= o.position.y) + Math.abs(Math.sin(u * 9)) * e.hop;
  }
}

/** Überwachungskamera-Ansicht: REC, Uhrzeit, Ecken, Rauschstreifen. {at, duration, start_time, cam} */
export class Cctv {
  constructor(e, ctx) {
    this.t0 = e.t; this.dur = e.duration || 5; this.camera = ctx.camera; this.screenFx = true;
    this.start = e.start_time || [3, 0, 0];
    this.label = e.cam || 'CAM 01 · BEDROOM';
    this.c = document.createElement('canvas'); this.c.width = 540; this.c.height = 960;
    this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false });
    m.color.setScalar(0.95);
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m);
    this.mesh.renderOrder = 111; this.mesh.frustumCulled = false; this.mesh.userData.screenFx = true; this.mesh.visible = false;
    ctx.camera.add(this.mesh);
    this.last = null;
  }

  draw(u) {
    const sec = Math.floor(u);
    const blink = Math.floor(u * 2) % 2 === 0;
    const key = `${sec}|${blink}|${Math.floor(u * 6)}`;
    if (key === this.last) return;
    this.last = key;
    const x = this.c.getContext('2d');
    x.clearRect(0, 0, 540, 960);
    x.fillStyle = 'rgba(0,0,0,0.18)';
    for (let y = 0; y < 960; y += 4) x.fillRect(0, y, 540, 1.5);
    const r = rng(`cctv${key}`);
    x.fillStyle = 'rgba(255,255,255,0.09)';
    x.fillRect(0, r.range(0, 960), 540, r.range(6, 24));
    x.strokeStyle = 'rgba(255,255,255,0.9)'; x.lineWidth = 5;
    const C = 50, M = 30;
    for (const [cx, cy, sx, sy] of [[M, 110, 1, 1], [540 - M, 110, -1, 1], [M, 930 - 40, 1, -1], [540 - M, 930 - 40, -1, -1]]) { x.beginPath(); x.moveTo(cx, cy + sy * C); x.lineTo(cx, cy); x.lineTo(cx + sx * C, cy); x.stroke(); }
    x.font = '800 30px "DejaVu Sans Mono", monospace'; x.textBaseline = 'middle';
    if (blink) { x.fillStyle = '#ff2020'; x.beginPath(); x.arc(62, 150, 11, 0, Math.PI * 2); x.fill(); }
    x.fillStyle = '#ffffff'; x.fillText('REC', 82, 151);
    const [h, m0, s0] = this.start;
    const tot = h * 3600 + m0 * 60 + s0 + sec;
    const pad = (n) => String(n).padStart(2, '0');
    x.textAlign = 'right'; x.fillText(`0${Math.floor(tot / 3600)}:${pad(Math.floor(tot / 60) % 60)}:${pad(tot % 60)} AM`, 540 - 50, 151);
    x.textAlign = 'left'; x.font = '700 22px "DejaVu Sans Mono", monospace'; x.fillStyle = 'rgba(255,255,255,0.85)'; x.fillText(this.label, 50, 188);
    this.tex.needsUpdate = true;
  }

  update(t) {
    const u = t - this.t0;
    const on = u >= 0 && u < this.dur;
    this.mesh.visible = on;
    if (!on) return;
    this.draw(u);
    const h = 2 * Math.tan((this.camera.fov * Math.PI) / 360);
    this.mesh.scale.set(h * this.camera.aspect, h, 1);
    this.mesh.position.set(0, 0, -1);
  }
}
