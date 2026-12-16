// Schatzsuche: Requisiten (Schatzkarte, Truhe, goldener Schlüssel) und Effekte
// (map_card: Karte bildschirmfüllend mit sich zeichnendem Weg zum X, chest_open: Deckel auf + Goldlicht,
//  sparkle: Funkeln um ein Requisit oder eine Figur).
import * as THREE from 'three';
import { block, cylinder, mat, rng, clamp, easeOut, easeInOut } from './util.js';

const SRGB = THREE.SRGBColorSpace;
const FONT = (w, s) => `${w} ${s}px Inter, "Arial Black", Arial, sans-serif`;
const glow = (color, opacity = 1) => new THREE.MeshBasicMaterial({
  color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
});

// ---------------- Kartenzeichnung (für Requisit und Vollbild) ----------------
const STOPS = [[150, 860], [330, 600], [620, 640], [800, 330]]; // Haus → Uhrturm → Brunnen → X
function drawMap(g, W, H, k = 1) {
  const sx = W / 1000, sy = H / 1000;
  g.save(); g.scale(sx, sy);
  // Pergament mit dunklen, ausgefransten Rändern
  const pg = g.createRadialGradient(500, 500, 120, 500, 500, 700);
  pg.addColorStop(0, '#f3e2b3'); pg.addColorStop(0.7, '#e2c27f'); pg.addColorStop(1, '#a8783c');
  g.fillStyle = pg;
  g.beginPath();
  const r = rng('map-edge');
  for (let i = 0; i <= 40; i++) { const x = i * 25; g.lineTo(x, 18 + r() * 22); }
  for (let i = 0; i <= 40; i++) { const y = i * 25; g.lineTo(982 - r() * 22, y); }
  for (let i = 40; i >= 0; i--) { const x = i * 25; g.lineTo(x, 982 - r() * 22); }
  for (let i = 40; i >= 0; i--) { const y = i * 25; g.lineTo(18 + r() * 22, y); }
  g.closePath(); g.fill();
  g.strokeStyle = 'rgba(90,55,20,0.5)'; g.lineWidth = 6; g.stroke();
  // Fluss
  g.strokeStyle = 'rgba(70,140,200,0.55)'; g.lineWidth = 34; g.lineCap = 'round';
  g.beginPath(); g.moveTo(40, 420); g.bezierCurveTo(300, 330, 420, 520, 980, 470); g.stroke();
  // Bäume
  g.fillStyle = 'rgba(60,110,50,0.8)';
  for (const [x, y] of [[560, 760], [600, 820], [680, 780], [720, 850], [880, 640], [900, 720], [120, 250], [190, 190]]) {
    g.beginPath(); g.arc(x, y, 26, 0, Math.PI * 2); g.fill();
  }
  // Symbole
  const ink = '#4a2a12';
  g.fillStyle = ink; g.strokeStyle = ink; g.lineWidth = 6;
  // Haus
  g.beginPath(); g.moveTo(110, 860); g.lineTo(150, 815); g.lineTo(190, 860); g.closePath(); g.fill(); g.fillRect(122, 860, 56, 44);
  // Uhrturm
  g.fillRect(310, 520, 40, 90); g.beginPath(); g.moveTo(300, 520); g.lineTo(330, 470); g.lineTo(360, 520); g.closePath(); g.fill();
  g.fillStyle = '#f3e2b3'; g.beginPath(); g.arc(330, 548, 13, 0, Math.PI * 2); g.fill(); g.fillStyle = ink;
  // Brunnen
  g.beginPath(); g.arc(620, 650, 34, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(620, 650, 12, 0, Math.PI * 2); g.fill();
  // Kompass
  g.save(); g.translate(840, 860); g.lineWidth = 4;
  g.beginPath(); g.arc(0, 0, 58, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.moveTo(0, -70); g.lineTo(14, 0); g.lineTo(0, 70); g.lineTo(-14, 0); g.closePath(); g.fill();
  g.font = FONT(900, 34); g.textAlign = 'center'; g.fillText('N', 0, -80); g.restore();
  // Weg (gestrichelt, wird schrittweise gezeichnet)
  g.setLineDash([26, 20]); g.lineWidth = 10; g.strokeStyle = '#b3261e';
  let total = 0; const seg = [];
  for (let i = 1; i < STOPS.length; i++) { const d = Math.hypot(STOPS[i][0] - STOPS[i - 1][0], STOPS[i][1] - STOPS[i - 1][1]); seg.push(d); total += d; }
  let left = total * k;
  g.beginPath(); g.moveTo(...STOPS[0]);
  for (let i = 1; i < STOPS.length && left > 0; i++) {
    const f = Math.min(1, left / seg[i - 1]);
    g.lineTo(STOPS[i - 1][0] + (STOPS[i][0] - STOPS[i - 1][0]) * f, STOPS[i - 1][1] + (STOPS[i][1] - STOPS[i - 1][1]) * f);
    left -= seg[i - 1];
  }
  g.stroke(); g.setLineDash([]);
  // X
  if (k > 0.96) {
    g.strokeStyle = '#d62828'; g.lineWidth = 22; const [x, y] = STOPS[3];
    g.beginPath(); g.moveTo(x - 40, y - 40); g.lineTo(x + 40, y + 40); g.moveTo(x + 40, y - 40); g.lineTo(x - 40, y + 40); g.stroke();
  }
  g.restore();
}

// ---------------- Requisiten ----------------
export function treasureMap() {
  const g = new THREE.Group();
  const c = document.createElement('canvas'); c.width = c.height = 512;
  drawMap(c.getContext('2d'), 512, 512, 1);
  const t = new THREE.CanvasTexture(c); t.colorSpace = SRGB;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.8), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, side: THREE.DoubleSide }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.16; // über Teppichen
  // leicht eingerollte Enden
  for (const s of [-1, 1]) {
    const roll = cylinder(0.08, 0.08, 1.8, '#d8b26a', { seg: 10 });
    roll.rotation.x = Math.PI / 2; roll.position.set(s * 0.92, 0.2, 0);
    g.add(roll);
  }
  m.receiveShadow = true; g.add(m);
  return g;
}

export function chest({ color } = {}) {
  const g = new THREE.Group();
  const wood = mat(color || '#7a4a22', { roughness: 0.8 });
  const iron = mat('#3b3b40', { metalness: 0.7, roughness: 0.35 });
  const gold = mat('#ffcc33', { metalness: 0.85, roughness: 0.25, emissive: '#5a3c00', emissiveIntensity: 0.3 });
  g.add(block(2.6, 1.3, 1.6, null, { y: 0.65, r: 0.08, material: wood }));
  for (const x of [-0.9, 0.9]) g.add(block(0.18, 1.34, 1.66, null, { x, y: 0.65, r: 0.03, material: iron }));
  // Goldfüllung (sichtbar, wenn offen)
  const fill = new THREE.Group();
  fill.add(block(2.3, 0.2, 1.3, null, { y: 1.18, r: 0.05, material: gold }));
  const r = rng('chestfill');
  for (let i = 0; i < 26; i++) {
    const coin = cylinder(0.16, 0.16, 0.05, null, { seg: 14, material: gold });
    coin.position.set(r.range(-1.0, 1.0), 1.3 + r() * 0.25, r.range(-0.5, 0.5)); coin.rotation.set(r() * 1.5, 0, r() * 1.5);
    fill.add(coin);
  }
  fill.visible = false; g.add(fill);
  // Deckel mit Scharnier hinten
  const lid = new THREE.Group(); lid.position.set(0, 1.3, -0.8);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 2.6, 20, 1, false, 0, Math.PI), wood);
  top.rotation.z = Math.PI / 2; top.position.set(0, 0, 0.8); top.scale.set(0.55, 1, 1); // Halbzylinder als gewölbter Deckel
  top.castShadow = true;
  lid.add(top);
  for (const x of [-0.9, 0.9]) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.83, 0.83, 0.18, 20, 1, false, 0, Math.PI), iron);
    band.rotation.z = Math.PI / 2; band.position.set(x, 0, 0.8); band.scale.set(0.58, 1, 1.02);
    lid.add(band);
  }
  const lock = block(0.36, 0.42, 0.12, null, { y: 0.05, z: 1.64, r: 0.04, material: gold });
  lid.add(lock);
  g.add(lid);
  g.userData.lid = lid; g.userData.fill = fill;
  return g;
}

export function goldenKey() {
  const g = new THREE.Group();
  const gold = mat('#ffd54a', { metalness: 0.9, roughness: 0.2, emissive: '#7a5200', emissiveIntensity: 0.5 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.09, 10, 24), gold); ring.position.y = 0.95; g.add(ring);
  g.add(block(0.14, 0.9, 0.12, null, { y: 0.3, r: 0.03, material: gold }));
  g.add(block(0.32, 0.12, 0.12, null, { x: 0.12, y: -0.05, r: 0.02, material: gold }));
  g.add(block(0.22, 0.12, 0.12, null, { x: 0.08, y: 0.13, r: 0.02, material: gold }));
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.9, 16, 12), glow('#ffd54a', 0.18)); halo.position.y = 0.5; g.add(halo);
  g.userData.spin = true;
  g.userData.update = (t) => { g.rotation.y = t * 1.6; g.position.y = (g.userData.y0 ??= g.position.y) + Math.sin(t * 2.4) * 0.12; };
  return g;
}

// ---------------- Effekte ----------------
/** Schatzkarte bildschirmfüllend, der rote Weg zeichnet sich bis zum X. {at, duration, from (0..1), to (0..1)} */
export class MapCard {
  constructor(e, ctx) {
    this.t0 = e.t; this.dur = e.duration || 2.5; this.camera = ctx.camera;
    this.k0 = e.from ?? 0; this.k1 = e.to ?? 1;
    this.c = document.createElement('canvas'); this.c.width = this.c.height = 1024;
    this.g = this.c.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = SRGB;
    this.mat = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.mat);
    this.mesh.renderOrder = 117; this.mesh.frustumCulled = false; this.mesh.visible = false;
    this.mesh.userData.screenFx = true;
    this.camera.add(this.mesh);
    this.lastK = -1;
    this.y = e.y ?? 0.06;
  }

  update(t) {
    const u = t - this.t0;
    const on = u >= 0 && u < this.dur;
    this.mesh.visible = on;
    if (!on) return;
    const k = this.k0 + (this.k1 - this.k0) * easeInOut(clamp((u - 0.35) / Math.max(0.3, this.dur - 0.9)));
    if (Math.abs(k - this.lastK) > 0.004) {
      this.g.clearRect(0, 0, 1024, 1024); drawMap(this.g, 1024, 1024, k); this.tex.needsUpdate = true; this.lastK = k;
    }
    const h = 2 * Math.tan((this.camera.fov * Math.PI) / 360), w = h * this.camera.aspect;
    const inK = easeOut(clamp(u / 0.3)), outK = clamp((u - (this.dur - 0.25)) / 0.25);
    const s = w * 0.94 * (0.6 + 0.4 * inK);
    this.mesh.position.set(0, this.y * h - outK * h * 1.2, -1);
    this.mesh.rotation.z = (1 - inK) * 0.5 - 0.03;
    this.mesh.scale.set(s, s, 1);
    this.mat.opacity = inK;
  }
}

/** Truhe öffnen: Deckel klappt auf, goldenes Licht strahlt nach oben. {prop, at, gold (Füllung zeigen), duration} */
export class ChestOpen {
  constructor(e, ctx) {
    this.p = ctx.prop(e.prop); this.t0 = e.t; this.dur = e.duration || 0.9; this.gold = e.gold !== false;
    if (!this.p) return;
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.55, 7, 24, 1, true), glow('#ffd76a', 0.0));
    this.beam.material.side = THREE.DoubleSide;
    this.light = new THREE.PointLight('#ffcc55', 0, 14, 1.6);
    ctx.scene.add(this.beam, this.light);
    const r = rng(`chest${e.t}`);
    this.sp = Array.from({ length: 30 }, () => {
      const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.09), glow('#fff3b0', 1));
      m.userData.o = [r.range(-1.1, 1.1), r.range(0, 4.5), r.range(-0.6, 0.6), r() * 6, r.range(0.6, 1.4)];
      m.visible = false; ctx.scene.add(m); return m;
    });
  }

  update(t) {
    if (!this.p) return;
    const u = t - this.t0, lid = this.p.userData.lid, fill = this.p.userData.fill;
    const k = easeOut(clamp(u / this.dur));
    if (lid) lid.rotation.x = u < 0 ? 0 : -1.9 * k + (u > 0 && u < this.dur ? Math.sin(u * 30) * 0.03 * (1 - k) : 0);
    if (fill) fill.visible = u >= 0 && this.gold;
    const on = u >= 0;
    this.beam.visible = on; this.light.intensity = on ? 9 * clamp(u / 0.4) : 0;
    if (!on) { this.sp.forEach((m) => { m.visible = false; }); return; }
    const p = this.p.getWorldPosition(new THREE.Vector3()), s = this.p.scale.x;
    this.beam.position.set(p.x, p.y + (1.3 + 3.5) * s, p.z);
    this.beam.scale.setScalar(s);
    this.beam.material.opacity = 0.32 * clamp(u / 0.5) * (0.85 + 0.15 * Math.sin(u * 7));
    this.light.position.set(p.x, p.y + 2.2 * s, p.z + 0.5);
    for (const m of this.sp) {
      const [x, y, z, ph, sp] = m.userData.o;
      const yy = (y + u * sp) % 4.8;
      m.visible = true;
      m.position.set(p.x + x * s, p.y + (1.3 + yy) * s, p.z + z * s);
      m.scale.setScalar(0.6 + 0.6 * Math.abs(Math.sin(u * 5 + ph)));
      m.rotation.set(u * 3, u * 2 + ph, 0);
    }
  }
}

/** Funkeln: kleine Sterne blitzen um ein Requisit oder eine Figur. {prop | target, at, duration, color, radius, height} */
export class Sparkle {
  constructor(e, ctx) {
    this.p = e.prop ? ctx.prop(e.prop) : null; this.a = e.target ? ctx.actor(e.target) : null;
    this.t0 = e.t; this.dur = e.duration || 2; this.R = e.radius || 1.2; this.H = e.height ?? 1;
    const r = rng(`spark${e.t}${e.prop || e.target}`);
    this.st = Array.from({ length: 16 }, () => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), new THREE.MeshBasicMaterial({ map: starTex(), color: e.color || '#fff2a8', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      m.userData.o = [r.range(0, Math.PI * 2), r.range(0.4, 1), r.range(-0.6, 0.9), r() * 6];
      m.visible = false; ctx.scene.add(m); return m;
    });
    this.camera = ctx.camera;
  }

  update(t) {
    const u = t - this.t0;
    const on = u >= 0 && u < this.dur && (this.p || this.a);
    for (const m of this.st) {
      m.visible = !!on; if (!on) continue;
      const base = this.p ? this.p.getWorldPosition(new THREE.Vector3()) : this.a.c.root.position.clone().setY(this.a.c.root.position.y + this.a.c.headHeight * 0.5);
      const [a, rr, y, ph] = m.userData.o;
      m.position.set(base.x + Math.cos(a + u * 0.6) * this.R * rr, base.y + this.H + y, base.z + Math.sin(a + u * 0.6) * this.R * rr);
      const tw = Math.max(0, Math.sin(u * 6 + ph));
      m.scale.setScalar(0.3 + tw * 1.4);
      m.material.opacity = tw;
      if (this.camera) m.quaternion.copy(this.camera.quaternion);
    }
  }
}

let _star;
function starTex() {
  if (_star) return _star;
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,240,180,0.7)'); gr.addColorStop(1, 'rgba(255,220,120,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#ffffff';
  g.beginPath(); g.moveTo(64, 0); g.lineTo(70, 58); g.lineTo(128, 64); g.lineTo(70, 70); g.lineTo(64, 128); g.lineTo(58, 70); g.lineTo(0, 64); g.lineTo(58, 58); g.closePath(); g.fill();
  _star = new THREE.CanvasTexture(c); _star.colorSpace = SRGB;
  return _star;
}

/** Requisit steigt aus dem Boden (mit Wackeln). {prop, at, duration, depth} */
export class PropRise {
  constructor(e, ctx) {
    this.p = ctx.prop(e.prop); this.t0 = e.t; this.dur = e.duration || 1.5; this.depth = e.depth ?? 2.5;
    if (this.p) this.y0 = this.p.position.y;
  }

  update(t) {
    if (!this.p) return;
    const u = t - this.t0, k = easeOut(clamp(u / this.dur));
    this.p.position.y = this.y0 - this.depth * (1 - k);
    this.p.rotation.z = u > 0 && u < this.dur ? Math.sin(u * 28) * 0.025 * (1 - k) : 0;
  }
}
