// Comic-Effekte: Cartoon-Autounfall, Pop-up-Text ("SOLD!", "CRASH!"), Staubwolken.
import * as THREE from 'three';
import { rng, clamp, easeOut, easeInOut } from './util.js';
import * as P from './props.js';

// ---------------- Comic-Text ----------------
const textCache = new Map();
function comicTexture(text, { color = '#ffd60a', stroke = '#111111', w = 1024, h = 384, star = false } = {}) {
  const key = `${text}|${color}|${stroke}|${star}`;
  if (textCache.has(key)) return textCache.get(key);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  if (star) { // Explosionsstern hinter dem Text
    g.fillStyle = '#ffffff'; g.strokeStyle = stroke; g.lineWidth = 14;
    g.beginPath();
    const n = 14;
    for (let i = 0; i <= n * 2; i++) {
      const a = (i / (n * 2)) * Math.PI * 2;
      const r = i % 2 ? 0.32 : 0.5;
      const x = w / 2 + Math.cos(a) * r * w * 0.95, y = h / 2 + Math.sin(a) * r * h * 1.05;
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.closePath(); g.fill(); g.stroke();
  }
  let size = h * 0.6;
  const font = (s) => `900 ${s}px Inter, Arial Black, sans-serif`;
  g.font = font(size);
  while (g.measureText(text).width > w * (star ? 0.62 : 0.92)) { size *= 0.94; g.font = font(size); }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.lineWidth = size * 0.2; g.strokeStyle = stroke; g.strokeText(text, w / 2, h / 2 + size * 0.04);
  g.fillStyle = color; g.fillText(text, w / 2, h / 2 + size * 0.04);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  textCache.set(key, t);
  return t;
}

/** Pop-up-Text über einer Figur oder an einer Position: {text, target|pos, color, size, duration, tilt}. */
export class ComicText {
  constructor(e, ctx) {
    this.t0 = e.t;
    this.dur = e.duration || 1.4;
    const tex = comicTexture(e.text || 'WOW!', { color: e.color || '#ffd60a', star: !!e.star });
    this.mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, fog: false });
    this.mat.toneMapped = false;
    this.sprite = new THREE.Sprite(this.mat);
    this.sprite.renderOrder = 50;
    this.size = e.size || 5;
    this.tilt = ((e.tilt ?? (rng(`ct${e.t}`)() * 24 - 12)) * Math.PI) / 180;
    const a = e.target && ctx.actor(e.target);
    if (e.screen && ctx.camera) { // fest im Bild (x, y von -1 bis 1), z. B. oben mittig
      this.screen = e.screen;
      this.camera = ctx.camera;
      this.mat.depthTest = false;
      ctx.camera.add(this.sprite);
      this.sprite.userData.screenFx = true;
      this.sprite.renderOrder = 110;
      this.screenFx = true;
    } else if (a) {
      this.sprite.position.set(0, a.c.headHeight / a.c.look.scale + 1.6, 0.5);
      if (e.offset) this.sprite.position.add(new THREE.Vector3(...e.offset));
      a.c.root.add(this.sprite);
      this.size /= a.c.look.scale;
    } else {
      this.sprite.position.set(...(e.pos || [0, 6, 0]));
      ctx.scene.add(this.sprite);
    }
    this.sprite.visible = false;
  }

  update(t) {
    const u = t - this.t0;
    this.sprite.visible = u >= 0 && u < this.dur;
    if (!this.sprite.visible) return;
    let unit = 1;
    if (this.screen) { // auf Abstand 1 vor der Kamera: Größe relativ zur Bildbreite
      const h = 2 * Math.tan((this.camera.fov * Math.PI) / 360);
      const w = h * this.camera.aspect;
      this.sprite.position.set(this.screen[0] * w / 2, this.screen[1] * h / 2, -1);
      unit = w / 10; // size 10 = volle Bildbreite
    }
    const pop = u < 0.22 ? easeOut(u / 0.22) * 1.25 : 1.25 - 0.25 * easeOut(clamp((u - 0.22) / 0.2));
    const s = this.size * unit * pop * (1 + Math.sin(u * 14) * 0.02);
    this.sprite.scale.set(s, s * 0.375, 1);
    this.mat.rotation = this.tilt + Math.sin(u * 9) * 0.03;
    this.mat.opacity = u > this.dur - 0.25 ? clamp((this.dur - u) / 0.25) : 1;
  }
}

// ---------------- Staubwolke ----------------
function puff(scene, color = '#f1f1f1') {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color, roughness: 1, transparent: true, opacity: 0.95 });
  const r = rng(`puff${Math.random()}`);
  for (let i = 0; i < 9; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(r.range(0.6, 1.2), 10, 8), m);
    b.position.set(r.range(-1.5, 1.5), r.range(0, 1.5), r.range(-1.5, 1.5));
    b.userData.v = b.position.clone().normalize().multiplyScalar(r.range(2, 5));
    g.add(b);
  }
  g.userData.mat = m;
  g.visible = false;
  scene.add(g);
  return g;
}
function updatePuff(g, u, scale = 1) {
  g.visible = u >= 0 && u < 1.6;
  if (!g.visible) return;
  const k = easeOut(clamp(u / 1.2));
  g.children.forEach((b) => { b.scale.setScalar((0.4 + k * 1.6) * scale); b.position.copy(b.userData.v).multiplyScalar(k * 0.6 * scale).add(new THREE.Vector3(0, k * 1.2, 0)); });
  g.userData.mat.opacity = 0.95 * (1 - clamp((u - 0.7) / 0.9));
}

// ---------------- Cartoon-Autounfall ----------------
/** Zwei Autos fahren frontal aufeinander zu, prallen ab, hüpfen, drehen sich. {pos, duration, axis, colors} */
export class CarCrash {
  constructor(e, ctx) {
    this.t0 = e.t;
    this.ta = e.duration || 1.4;          // Anfahrt bis zum Aufprall
    this.pos = new THREE.Vector3(...(e.pos || [0, 0, -14]));
    this.axis = e.axis === 'z' ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0);
    const cols = e.colors || ['#e63946', '#3a86ff'];
    this.cars = cols.map((c, i) => {
      const car = i === 0 && e.sports ? P.sportsCar({ color: c }) : P.car({ color: c });
      ctx.scene.add(car);
      return { car, dir: i === 0 ? 1 : -1 };
    });
    this.dist = e.distance || 22;
    this.puff = puff(ctx.scene);
    this.puff.position.copy(this.pos);
    this.stars = Array.from({ length: 6 }, (_, i) => {
      const m = new THREE.SpriteMaterial({ map: comicTexture('★', { color: '#ffd60a', w: 256, h: 256 }), transparent: true, depthWrite: false });
      const s = new THREE.Sprite(m); s.scale.setScalar(1.2); s.visible = false;
      ctx.scene.add(s);
      return s;
    });
  }

  update(t) {
    const u = t - this.t0;
    const yaw = Math.atan2(this.axis.x, this.axis.z) - Math.PI / 2;
    for (const { car, dir } of this.cars) {
      car.visible = true;
      let along, y = 0, spin = 0, roll = 0;
      if (u < this.ta) { // beschleunigt aufeinander zu
        const k = clamp(u / this.ta);
        along = -this.dist * (1 - k * k) - 3.6;
      } else { // Aufprall: zurückprallen, hüpfen, drehen
        const v = u - this.ta;
        const k = easeOut(clamp(v / 1.1));
        along = -3.6 - 5 * k;
        y = Math.max(0, Math.sin(clamp(v / 0.9) * Math.PI) * 3.2);
        spin = dir * k * 2.6;
        roll = dir * Math.sin(clamp(v / 0.9) * Math.PI) * 0.5;
        // plattgedrückte Front (Cartoon-Stauchung)
        car.scale.set(1 - 0.18 * clamp(v / 0.08) * (1 - k * 0.3), 1 + 0.08 * Math.sin(clamp(v / 0.3) * Math.PI), 1);
      }
      const off = this.axis.clone().multiplyScalar(along * dir);
      car.position.copy(this.pos).add(off).setY(y);
      car.rotation.set(0, yaw + (dir > 0 ? 0 : Math.PI) + spin, roll);
    }
    const v = u - this.ta;
    updatePuff(this.puff, v, 1.8);
    this.stars.forEach((s, i) => {
      s.visible = v > 0.1 && v < 2.6;
      if (!s.visible) return;
      const a = v * 5 + (i / this.stars.length) * Math.PI * 2;
      s.position.copy(this.pos).add(new THREE.Vector3(Math.cos(a) * 2.6, 4.5 + Math.sin(v * 7 + i) * 0.3, Math.sin(a) * 2.6));
    });
  }
}
