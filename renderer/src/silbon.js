// Horror-Legende "El Silbón" (venezolanisch-kolumbianische Volkssage, gemeinfrei):
// Set night_field (hohes Gras im Wind, langer Weidezaun, dunkler Waldrand, Farmhaus mit einem Licht, Mond),
// Figur silbon (dürrer Riese mit Strohhut und Knochensack), farmhouse, und das Intro "legend_roulette".
import * as THREE from 'three';
import { block, cylinder, mat, rng, clamp, easeOut, easeInOut } from './util.js';

const SRGB = THREE.SRGBColorSpace;
const FONT = (w, s) => `${w} ${s}px Inter, "Arial Black", Arial, sans-serif`;

// ---------------- Gras im Wind (ein InstancedMesh, Wind im Vertex-Shader) ----------------
const windTime = { value: 0 };
function grassField({ count = 9000, x = [-60, 60], z = [-170, 40], seed = 'grass', hole = null } = {}) {
  const geo = new THREE.ConeGeometry(0.09, 1, 3, 1);
  geo.translate(0, 0.5, 0);
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = windTime;
    s.vertexShader = 'uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 wpos = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      float bend = position.y * position.y * (0.22 * sin(uTime * 1.7 + wpos.x * 0.35 + wpos.z * 0.22) + 0.08 * sin(uTime * 4.1 + wpos.z));
      transformed.x += bend; transformed.z += bend * 0.4;`);
  };
  const mesh = new THREE.InstancedMesh(geo, m, count);
  const r = rng(seed), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), col = new THREE.Color();
  const greens = ['#2f5a3a', '#3b6b44', '#27503a', '#4a7a4c', '#355f3d'];
  let n = 0;
  while (n < count) {
    const px = r.range(x[0], x[1]), pz = r.range(z[0], z[1]);
    if (hole && px > hole[0] && px < hole[1] && pz > hole[2] && pz < hole[3]) continue;
    const h = r.range(1.0, 2.6);
    e.set(r.range(-0.15, 0.15), r() * 6.28, r.range(-0.15, 0.15)); q.setFromEuler(e);
    M.compose(new THREE.Vector3(px, 0, pz), q, new THREE.Vector3(r.range(0.8, 1.4), h, r.range(0.8, 1.4)));
    mesh.setMatrixAt(n, M);
    col.set(r.pick(greens)).multiplyScalar(r.range(0.75, 1.15)); mesh.setColorAt(n, col);
    n++;
  }
  mesh.castShadow = false; mesh.receiveShadow = true;
  return mesh;
}

function pine(r) {
  const g = new THREE.Group();
  const s = r.range(1.1, 1.9);
  g.add(cylinder(0.35 * s, 0.5 * s, 4 * s, '#2a1d14', { y: 2 * s, seg: 6 }));
  const c = ['#14241b', '#182c20', '#1b3024'];
  for (let i = 0; i < 3; i++) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry((3.4 - i * 0.8) * s, 4.2 * s, 7), mat(r.pick(c), { roughness: 1 }));
    cone.position.y = (4 + i * 2.6) * s; cone.castShadow = true; g.add(cone);
  }
  return g;
}

/** Bauernhaus mit erleuchtetem Fenster, Veranda und Tür. */
export function farmhouse({ lit = true } = {}) {
  const g = new THREE.Group();
  const wood = '#5b4636', roofC = '#2b1f1a';
  g.add(block(12, 7, 9, wood, { y: 3.5 }));
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 7.6, 4.2, 4, 1), mat(roofC, { roughness: 1 }));
  roof.rotation.y = Math.PI / 4; roof.scale.set(1.15, 1, 0.85); roof.position.y = 9.1; roof.castShadow = true; g.add(roof);
  g.add(block(13, 0.4, 3, '#4a382b', { y: 0.2, z: 6 })); // Veranda
  for (const x of [-6, 6]) g.add(block(0.35, 4.4, 0.35, '#3d2e24', { x, y: 2.4, z: 7.3 }));
  g.add(block(13.4, 0.4, 3.4, roofC, { y: 4.7, z: 6.1 }));
  g.add(block(2, 4, 0.3, '#2a1d14', { x: -2.5, y: 2.2, z: 4.55 })); // Tür
  const glowM = new THREE.MeshStandardMaterial({ color: '#ffcf6b', emissive: lit ? '#ffb347' : '#111111', emissiveIntensity: lit ? 2.6 : 0.2 });
  for (const [x, y] of [[2.6, 4.2]]) {
    g.add(block(2.6, 2.2, 0.3, null, { x, y, z: 4.56, r: 0, material: glowM }));
    g.add(block(0.18, 2.2, 0.35, '#2a1d14', { x, y, z: 4.6, r: 0 }));
    g.add(block(2.6, 0.18, 0.35, '#2a1d14', { x, y, z: 4.6, r: 0 }));
  }
  g.add(block(2.2, 1.8, 0.3, null, { x: -4.4, y: 4.3, z: 4.56, r: 0, material: mat('#10131c') }));
  if (lit) {
    const l = new THREE.PointLight('#ffb347', 60, 26, 1.6); l.position.set(2.6, 4.2, 7); g.add(l);
  }
  return g;
}

/** Set "night_field": man steht im hohen Gras neben einem endlosen Weidezaun (x = -3), links der Wald, weit vorn das Farmhaus. */
export function nightField() {
  const g = new THREE.Group();
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), mat('#1e3324', { roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; g.add(ground);
  // Trampelpfad entlang des Zauns (weniger Gras)
  const path = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 220), mat('#2c3a26', { roughness: 1 }));
  path.rotation.x = -Math.PI / 2; path.position.set(0, 0.02, -60); g.add(path);
  g.add(grassField({ hole: [-1.4, 1.4, -170, 40] }));
  g.add(grassField({ count: 900, x: [-1.4, 1.4], z: [-170, 40], seed: 'pathgrass' })); // ein paar Halme auf dem Pfad
  // Zaun
  const r = rng('fence');
  const postM = mat('#4a3a2c', { roughness: 1 });
  for (let z = 36; z > -168; z -= 5) {
    const p = block(0.5, 3.4 + r.range(-0.2, 0.3), 0.5, null, { x: -3, y: 1.7, z, material: postM, r: 0.04 });
    p.rotation.z = r.range(-0.05, 0.05); g.add(p);
  }
  for (const y of [1.3, 2.5]) {
    const wire = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 204), mat('#6e6e6e', { metalness: 0.6, roughness: 0.5 }));
    wire.position.set(-3, y, -66); g.add(wire);
  }
  // Waldrand links
  const tr = rng('woods');
  for (let i = 0; i < 150; i++) {
    const t = pine(tr); t.position.set(tr.range(-48, -9), 0, tr.range(-175, 40)); t.rotation.y = tr() * 6; g.add(t);
  }
  for (let i = 0; i < 40; i++) { // vereinzelte Bäume rechts in der Ferne
    const t = pine(tr); t.position.set(tr.range(18, 70), 0, tr.range(-200, -40)); g.add(t);
  }
  const fh = farmhouse(); fh.position.set(6, 0, -150); g.add(fh);
  // Mond mit Hof
  const moon = new THREE.Mesh(new THREE.SphereGeometry(7, 24, 16), new THREE.MeshBasicMaterial({ color: '#f4f1de', fog: false }));
  moon.position.set(30, 90, -300); g.add(moon);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(16, 24, 16), new THREE.MeshBasicMaterial({ color: '#9fb6ff', transparent: true, opacity: 0.12, fog: false, depthWrite: false }));
  halo.position.copy(moon.position); g.add(halo);
  const moonLight = new THREE.DirectionalLight('#9fb6ff', 0.55); moonLight.position.set(30, 60, -60); g.add(moonLight);
  return {
    group: g, size: 40, fogSize: 16,
    anchors: { porch: [3.5, 0, -141.5], road: [0, 0, 0], treeline: [-10, 0, -10] },
    update: (t) => { windTime.value = t; },
  };
}

// ---------------- El Silbón ----------------
/** Dürrer Riese (~12 hoch): lange Glieder, zerlumptes Hemd, breiter Strohhut, Knochensack über der Schulter. */
export function silbon({ sack = true } = {}) {
  const g = new THREE.Group();
  const skin = mat('#5a4c42', { roughness: 1 });
  const cloth = mat('#5c4d3e', { roughness: 1 });
  const legL = new THREE.Group(), legR = new THREE.Group();
  for (const [leg, x] of [[legL, -0.45], [legR, 0.45]]) {
    leg.position.set(x, 6.6, 0);
    leg.add(block(0.42, 6.6, 0.42, null, { y: -3.3, material: cloth, r: 0.05 }));
    leg.add(block(0.5, 0.3, 0.9, null, { y: -6.55, z: 0.2, material: skin, r: 0.05 }));
    g.add(leg);
  }
  const torso = new THREE.Group(); torso.position.y = 6.6; g.add(torso);
  torso.add(block(1.5, 3.6, 0.8, null, { y: 1.8, material: cloth, r: 0.08 }));
  // Fetzen am Hemdsaum
  const r = rng('silbon');
  for (let i = 0; i < 7; i++) torso.add(block(0.2, r.range(0.6, 1.3), 0.82, null, { x: -0.65 + i * 0.22, y: r.range(-0.3, 0), material: cloth, r: 0.02 }));
  const neck = block(0.3, 0.7, 0.3, null, { y: 3.9, material: skin }); torso.add(neck);
  const head = new THREE.Group(); head.position.y = 4.6; torso.add(head);
  head.add(block(0.8, 1.0, 0.8, null, { material: skin, r: 0.1 }));
  for (const x of [-0.17, 0.17]) { // fahle Augenpunkte im Hutschatten
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: '#f2efe4', fog: false }));
    eye.position.set(x, 0.05, 0.42); head.add(eye);
  }
  const straw = mat('#a8895a', { roughness: 1 });
  const brim = cylinder(1.9, 1.9, 0.12, null, { y: 0.55, seg: 24, material: straw }); brim.rotation.x = 0.12; head.add(brim);
  head.add(cylinder(0.6, 0.75, 0.8, null, { y: 0.95, seg: 16, material: straw }));
  const armL = new THREE.Group(), armR = new THREE.Group();
  for (const [arm, x] of [[armL, -0.95], [armR, 0.95]]) {
    arm.position.set(x, 3.4, 0);
    arm.add(block(0.3, 5.4, 0.3, null, { y: -2.7, material: skin, r: 0.05 }));
    for (let f = 0; f < 3; f++) arm.add(block(0.07, 0.8, 0.07, null, { x: -0.1 + f * 0.1, y: -5.7, material: skin, r: 0.01 })); // lange Finger
    torso.add(arm);
  }
  if (sack) { // Sack über der rechten Schulter, Knochen ragen heraus
    const bag = new THREE.Mesh(new THREE.SphereGeometry(1.25, 12, 10), mat('#6b5b45', { roughness: 1 }));
    bag.scale.set(1, 1.3, 0.9); bag.position.set(1.4, 2.0, -0.7); bag.castShadow = true; torso.add(bag);
    for (let i = 0; i < 4; i++) {
      const bone = cylinder(0.07, 0.07, 1.1, '#e9e4d4', { seg: 6 });
      bone.position.set(1.1 + i * 0.2, 3.4, -0.6 + (i % 2) * 0.2); bone.rotation.z = -0.4 + i * 0.25; torso.add(bone);
    }
  }
  const rim = new THREE.PointLight('#8fb0ff', 40, 18, 1.4); rim.position.set(0, 10, -4); g.add(rim);
  const front = new THREE.PointLight('#c9d6ff', 18, 14, 1.6); front.position.set(0, 9, 5); g.add(front);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  g.userData.update = (t) => {
    const s = Math.sin(t * 1.6);
    legL.rotation.x = s * 0.22; legR.rotation.x = -s * 0.22;
    armL.rotation.x = -s * 0.18 + 0.05; armR.rotation.x = s * 0.12 - 0.1;
    torso.rotation.z = Math.sin(t * 0.8) * 0.03; head.rotation.y = Math.sin(t * 0.5) * 0.25; head.rotation.z = 0.12;
  };
  return g;
}

// ---------------- Intro: Legenden-Roulette ----------------
const NAMES = ['LA LLORONA', 'THE WENDIGO', 'EL CUCO', 'BLOODY MARY', 'LA SAYONA', 'THE BOGEYMAN', 'EL SILBÓN'];
/** {type:"legend_roulette", at, duration, name, sub} – dunkle Karte "LEGEND ROULETTE", Namen rollen und bleiben auf name stehen. */
export class LegendRoulette {
  constructor(e, ctx) {
    this.t0 = e.t; this.dur = e.duration || 4; this.camera = ctx.camera; this.screenFx = true;
    this.name = e.name || 'EL SILBÓN'; this.sub = e.sub || 'THE WHISTLER';
    this.c = document.createElement('canvas'); this.c.width = 1080; this.c.height = 1920;
    this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = SRGB;
    this.mat = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.mat);
    this.mesh.renderOrder = 119; this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.userData.screenFx = true;
    this.camera.add(this.mesh);
    this.last = -1;
  }

  draw(u) {
    const g = this.c.getContext('2d'), W = 1080, H = 1920;
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#07070c'); bg.addColorStop(1, '#14080a');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    // Warnstreifen
    for (const y of [560, 1300]) {
      g.save(); g.beginPath(); g.rect(0, y, W, 34); g.clip();
      for (let x = -60; x < W + 60; x += 60) { g.fillStyle = '#f2c14e'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 30, y); g.lineTo(x + 64, y + 34); g.lineTo(x + 34, y + 34); g.fill(); }
      g.restore();
    }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = FONT(900, 96); g.textAlign = 'right'; g.fillStyle = '#ffffff'; g.fillText('LEGEND', 520, 330); g.textAlign = 'left';
    g.fillStyle = '#ff2b3a'; g.shadowColor = '#ff2b3a'; g.shadowBlur = 30; g.fillText('ROULETTE', 548, 330); g.shadowBlur = 0; g.textAlign = 'center';
    g.font = FONT(800, 44); g.fillStyle = '#9aa0b5'; g.fillText("WHO'S OUT THERE TONIGHT?", 540, 430);
    // Walze: Position fährt mit Abbremsen bis zum Zielnamen
    const target = NAMES.length * 3 - 1; // drei Runden, Ende auf letztem Namen (EL SILBÓN)
    const spin = Math.min(1, u / (this.dur * 0.62));
    const pos = target * (1 - Math.pow(1 - spin, 3));
    const ROW = 210;
    g.save(); g.beginPath(); g.rect(0, 610, W, 680); g.clip();
    for (let i = Math.floor(pos) - 3; i <= Math.floor(pos) + 3; i++) {
      const y = 950 + (i - pos) * ROW;
      const nm = i === target ? this.name : NAMES[((i % NAMES.length) + NAMES.length) % NAMES.length];
      const d = Math.abs(i - pos);
      g.globalAlpha = Math.max(0.12, 1 - d * 0.45);
      g.font = FONT(900, i === target && spin >= 1 ? 130 : 108);
      g.fillStyle = i === target && spin >= 1 ? '#ff2b3a' : '#e9e9ef';
      if (i === target && spin >= 1) { g.shadowColor = '#ff2b3a'; g.shadowBlur = 40; }
      g.fillText(nm, 540, y); g.shadowBlur = 0;
    }
    g.restore(); g.globalAlpha = 1;
    g.strokeStyle = '#ff2b3a'; g.lineWidth = 6; g.strokeRect(70, 840, 940, 220);
    if (spin >= 1) {
      const k = clamp((u - this.dur * 0.62) / 0.4);
      g.globalAlpha = k; g.font = FONT(800, 64); g.fillStyle = '#ffffff'; g.fillText(this.sub, 540, 1130); g.globalAlpha = 1;
    }
    this.tex.needsUpdate = true;
  }

  update(t) {
    const u = t - this.t0;
    const on = u >= 0 && u < this.dur;
    this.mesh.visible = on;
    if (!on) return;
    const f = Math.round(u * 30);
    if (f !== this.last) { this.draw(u); this.last = f; }
    const h = 2 * Math.tan((this.camera.fov * Math.PI) / 360), w = h * this.camera.aspect;
    this.mesh.position.set(0, 0, -1); this.mesh.scale.set(w * 1.02, h * 1.02, 1);
    this.mat.opacity = 1 - clamp((u - (this.dur - 0.3)) / 0.3);
  }
}
