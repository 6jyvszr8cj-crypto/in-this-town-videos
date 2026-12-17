// Atmosphäre & Leben im Bild (nach Referenz 3): treibende Partikel (Blüten, Blätter, Glut, Funken),
// Feuerwerk, Sprechblasen über Köpfen, schwebende Namensschilder ("NPC"), großer roter Knopf.
import * as THREE from 'three';
import { block, cylinder, mat, rng, clamp, easeOut } from './util.js';

const SRGB = THREE.SRGBColorSpace;
const FONT = (w, s) => `${w} ${s}px Inter, "Arial Black", Arial, sans-serif`;
const glow = (color, opacity = 1) => new THREE.MeshBasicMaterial({
  color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide,
});

// ---------------- Treibende Partikel um die Kamera ----------------
const KINDS = {
  petals: { colors: ['#ffc4dd', '#ffd6e7', '#ffb3d1', '#fff0f6'], size: 0.16, fall: 0.55, drift: 0.7, spin: 2.2, glow: false },
  leaves: { colors: ['#f4a261', '#e9c46a', '#e76f51', '#8ab17d'], size: 0.2, fall: 0.7, drift: 0.8, spin: 2.6, glow: false },
  embers: { colors: ['#ffb347', '#ff7b39', '#ffd27a'], size: 0.07, fall: -0.5, drift: 0.5, spin: 0, glow: true },
  sparks: { colors: ['#8ff3ff', '#c18bff', '#ffffff'], size: 0.07, fall: -0.2, drift: 0.4, spin: 0, glow: true },
  dust: { colors: ['#fff6da'], size: 0.05, fall: 0.05, drift: 0.25, spin: 0, glow: true },
  confetti: { colors: ['#ff4fd8', '#4fe3ff', '#ffe14d', '#7cff4f', '#ff8a3d'], size: 0.14, fall: 1.1, drift: 0.6, spin: 6, glow: false },
};

/** {type:"ambient", kind: petals|leaves|embers|sparks|dust|confetti, count, at, duration} */
export class Ambient {
  constructor(e, ctx) {
    const K = KINDS[e.kind] || KINDS.petals;
    this.K = K; this.t0 = e.t; this.dur = e.duration || 999; this.camera = ctx.camera;
    this.n = e.count || 70;
    const r = rng(`amb${e.kind}${e.t}`);
    const geo = new THREE.PlaneGeometry(K.size * (K.glow ? 1 : 1.3), K.size);
    const m = K.glow ? glow('#ffffff', 0.9) : new THREE.MeshStandardMaterial({ roughness: 0.8, side: THREE.DoubleSide });
    this.mesh = new THREE.InstancedMesh(geo, m, this.n);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 4;
    const col = new THREE.Color();
    this.d = Array.from({ length: this.n }, (_, i) => {
      col.set(r.pick(K.colors)); this.mesh.setColorAt(i, col);
      return { x: r.range(-7, 7), y: r.range(-9, 9), z: r.range(-3, -18), ph: r() * 6.28, sp: r.range(0.6, 1.4), rx: r() * 6, ry: r() * 6 };
    });
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    ctx.scene.add(this.mesh);
    this.m4 = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.eu = new THREE.Euler(); this.v = new THREE.Vector3(); this.s = new THREE.Vector3(1, 1, 1);
  }

  update(t) {
    const u = t - this.t0;
    this.mesh.visible = u >= 0 && u < this.dur;
    if (!this.mesh.visible) return;
    this.camera.updateMatrixWorld();
    const K = this.K;
    const fade = clamp(u / 0.4);
    for (let i = 0; i < this.n; i++) {
      const d = this.d[i];
      // im Kamera-Raum treiben, oben/unten umlaufen
      let y = d.y - (K.fall * d.sp * (t + 30));
      y = ((y + 9) % 18 + 18) % 18 - 9;
      const x = d.x + Math.sin(t * 0.7 * d.sp + d.ph) * K.drift * 1.5 + t * 0.25 * K.drift;
      const xx = ((x + 7) % 14 + 14) % 14 - 7;
      this.v.set(xx * (-d.z / 10), y * (-d.z / 10), d.z).applyMatrix4(this.camera.matrixWorld);
      this.eu.set(d.rx + t * K.spin * d.sp, d.ry + t * K.spin * 0.7, t * K.spin * 0.4);
      if (K.glow) this.q.copy(this.camera.quaternion); else this.q.setFromEuler(this.eu);
      const tw = K.glow ? 0.6 + 0.5 * Math.abs(Math.sin(t * 3 + d.ph)) : 1;
      this.s.setScalar(tw * fade);
      this.m4.compose(this.v, this.q, this.s);
      this.mesh.setMatrixAt(i, this.m4);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

// ---------------- Feuerwerk ----------------
/** {type:"fireworks", at, duration, rate (Raketen/s), height} – Raketen steigen hinter der Szene auf und zerplatzen. */
export class Fireworks {
  constructor(e, ctx) {
    this.t0 = e.t; this.dur = e.duration || 4; this.camera = ctx.camera;
    const r = rng(`fw${e.t}`);
    const rate = e.rate || 2.2, n = Math.max(1, Math.round(this.dur * rate));
    const COLORS = ['#ff4fd8', '#4fe3ff', '#ffe14d', '#7cff4f', '#ff8a3d', '#ffffff', '#b388ff'];
    this.parts = 70;
    this.rockets = Array.from({ length: n }, (_, i) => ({
      t: (i / rate) + r.range(0, 0.35), x: r.range(-16, 16), z: r.range(-40, -26), h: (e.height || 22) + r.range(-4, 6),
      c: new THREE.Color(r.pick(COLORS)), c2: new THREE.Color(r.pick(COLORS)), dirs: Array.from({ length: this.parts }, () => new THREE.Vector3(r.range(-1, 1), r.range(-1, 1), r.range(-1, 1)).normalize().multiplyScalar(r.range(5, 8))),
    }));
    this.geo = new THREE.SphereGeometry(0.16, 6, 4);
    this.mesh = new THREE.InstancedMesh(this.geo, glow('#ffffff', 1), n * (this.parts + 1));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
    { const w = new THREE.Color('#ffffff'); for (let i = 0; i < this.mesh.count; i++) this.mesh.setColorAt(i, w); } // Instanzfarben vor dem Kompilieren anlegen
    ctx.scene.add(this.mesh);
    this.flash = new THREE.PointLight('#ffd9a8', 0, 120, 1.2); ctx.scene.add(this.flash);
    this.m4 = new THREE.Matrix4(); this.v = new THREE.Vector3(); this.q = new THREE.Quaternion(); this.s = new THREE.Vector3(); this.col = new THREE.Color();
    // Ursprung: vor der Kamera beim Start (Szene bleibt gleich ausgerichtet)
    this.base = null;
  }

  update(t) {
    const u = t - this.t0;
    this.mesh.visible = u >= 0 && u < this.dur + 2;
    if (!this.mesh.visible) { this.flash.intensity = 0; return; }
    if (!this.base) {
      this.camera.updateMatrixWorld();
      const f = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion).setY(0).normalize();
      const side = new THREE.Vector3(-f.z, 0, f.x);
      this.base = { o: this.camera.position.clone().setY(0), f, side };
    }
    const { o, f, side } = this.base;
    let k = 0, fl = 0;
    for (const rk of this.rockets) {
      const lu = u - rk.t;
      const P = o.clone().addScaledVector(f, -rk.z).addScaledVector(side, rk.x);
      // Rakete (0..0.7 s)
      const up = clamp(lu / 0.7);
      const rocketOn = lu >= 0 && lu < 0.7;
      this.v.copy(P).setY(2 + rk.h * easeOut(up));
      this.s.setScalar(rocketOn ? 1.4 : 0);
      this.m4.compose(this.v, this.q, this.s); this.mesh.setMatrixAt(k, this.m4);
      this.col.set('#fff3c4'); this.mesh.setColorAt(k++, this.col);
      // Explosion
      const bu = lu - 0.7;
      for (let j = 0; j < this.parts; j++) {
        const on = bu >= 0 && bu < 1.8;
        const d = rk.dirs[j];
        const drag = (1 - Math.exp(-bu * 2.2)) / 2.2;
        this.v.copy(P).setY(2 + rk.h).addScaledVector(d, on ? drag * 3.0 : 0);
        this.v.y -= on ? 1.6 * bu * bu : 0;
        const tw = on ? (1 - bu / 1.8) * (0.7 + 0.3 * Math.sin(bu * 40 + j)) : 0;
        this.s.setScalar(tw * 2.6);
        this.m4.compose(this.v, this.q, this.s); this.mesh.setMatrixAt(k, this.m4);
        this.col.copy(j % 2 ? rk.c : rk.c2); this.mesh.setColorAt(k++, this.col);
      }
      if (bu >= 0 && bu < 0.35) fl = Math.max(fl, 1 - bu / 0.35);
    }
    this.mesh.instanceMatrix.needsUpdate = true; if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    this.flash.position.copy(o).addScaledVector(f, 30).setY(22);
    this.flash.intensity = fl * 40;
  }
}

// ---------------- Sprechblase über dem Kopf ----------------
function bubbleTexture(text, { bg = '#ffffff', fg = '#111111' } = {}) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 400;
  const g = c.getContext('2d');
  g.font = FONT(900, 92);
  const w = Math.min(980, g.measureText(text).width + 120), x0 = (1024 - w) / 2;
  g.fillStyle = 'rgba(0,0,0,0.28)'; rr(g, x0 + 8, 38, w, 230, 70); g.fill();
  g.fillStyle = bg; g.strokeStyle = '#111'; g.lineWidth = 12;
  rr(g, x0, 28, w, 230, 70); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(470, 252); g.lineTo(512, 350); g.lineTo(560, 252); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(470, 258); g.lineTo(512, 350); g.lineTo(560, 258); g.stroke();
  g.fillStyle = bg; g.fillRect(476, 240, 78, 24);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 512, 146, 940);
  const t = new THREE.CanvasTexture(c); t.colorSpace = SRGB; return t;
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

/** {type:"speech", target, text, at, duration, color} */
export class Speech {
  constructor(e, ctx) {
    this.a = ctx.actor(e.target); this.t0 = e.t; this.dur = e.duration || 1.6;
    const m = new THREE.SpriteMaterial({ map: bubbleTexture(e.text || '...', { bg: e.color || '#ffffff' }), transparent: true, depthWrite: false, depthTest: false, fog: false });
    m.toneMapped = false;
    this.sp = new THREE.Sprite(m); this.sp.center.set(0.5, 0); this.sp.renderOrder = 50; this.sp.visible = false;
    ctx.scene.add(this.sp);
  }

  update(t) {
    if (!this.a) return;
    const u = t - this.t0, on = u >= 0 && u < this.dur;
    this.sp.visible = on; if (!on) return;
    const c = this.a.c, p = c.root.position;
    const k = easeOut(clamp(u / 0.18)), out = clamp((u - this.dur + 0.15) / 0.15);
    const s = (1 + 0.25 * Math.sin(clamp(u / 0.3) * Math.PI)) * k * (1 - out) * c.look.scale;
    this.sp.position.set(p.x, p.y + c.headHeight + 0.9 * c.look.scale, p.z);
    this.sp.scale.set(4.2 * s, 1.64 * s, 1);
  }
}

// ---------------- Schwebendes Schild über Köpfen ("NPC") ----------------
let tagTex = new Map();
function labelTexture(text, color) {
  const key = text + color;
  if (tagTex.has(key)) return tagTex.get(key);
  const c = document.createElement('canvas'); c.width = 512; c.height = 200;
  const g = c.getContext('2d');
  g.font = FONT(900, 120); g.textAlign = 'center'; g.textBaseline = 'middle';
  g.shadowColor = color; g.shadowBlur = 30;
  g.fillStyle = 'rgba(10,10,20,0.55)'; rr(g, 40, 30, 432, 140, 40); g.fill();
  g.shadowBlur = 0; g.strokeStyle = color; g.lineWidth = 8; rr(g, 40, 30, 432, 140, 40); g.stroke();
  g.shadowBlur = 24; g.fillStyle = color; g.fillText(text, 256, 104);
  const t = new THREE.CanvasTexture(c); t.colorSpace = SRGB; tagTex.set(key, t); return t;
}

/** {type:"tag", target (Figur oder "townsfolk"/"crowd" für alle), text, color, at, duration, glitch_out (s vor Ende glitchend verschwinden)} */
export class Tag {
  constructor(e, ctx) {
    this.t0 = e.t; this.dur = e.duration || 999; this.glitch = e.glitch_out || 0;
    const list = /^(townsfolk|crowd|all)$/.test(e.target || '') ? [...(ctx.crowd || []), ...(e.target === 'all' ? (ctx.others || []) : [])] : [ctx.actor(e.target)].filter(Boolean);
    this.items = [...new Set(list)].map((a, i) => {
      const m = new THREE.SpriteMaterial({ map: labelTexture(e.text || 'NPC', e.color || '#7CFF6B'), transparent: true, depthWrite: false, depthTest: false, fog: false });
      m.toneMapped = false;
      const s = new THREE.Sprite(m); s.center.set(0.5, 0); s.renderOrder = 12; s.visible = false;
      ctx.scene.add(s);
      return { a, s, ph: i * 1.7 };
    });
    this.v = new THREE.Vector3();
  }

  update(t) {
    const u = t - this.t0;
    for (const { a, s, ph } of this.items) {
      let on = u >= 0 && u < this.dur;
      const c = a.c;
      if (on && this.glitch && u > this.dur - this.glitch) on = Math.sin(u * 60 + ph) > 0;
      s.visible = on && c.root.visible; if (!s.visible) continue;
      c.root.updateWorldMatrix(true, false);
      const p = c.root.getWorldPosition(this.v), sc = c.look.scale;
      const pop = easeOut(clamp(u / 0.25));
      s.position.set(p.x, p.y + c.headHeight + 1.35 * sc + Math.sin(t * 2 + ph) * 0.08, p.z);
      s.scale.set(2.1 * sc * pop, 0.82 * sc * pop, 1);
    }
  }
}

// ---------------- Großer roter Knopf ----------------
export function bigButton() {
  const g = new THREE.Group();
  const metal = mat('#3a3f4b', { metalness: 0.6, roughness: 0.35 });
  g.add(cylinder(1.3, 1.6, 2.4, null, { y: 1.2, seg: 24, material: metal }));
  g.add(cylinder(1.45, 1.45, 0.18, '#ffd60a', { y: 2.45, seg: 24 }));
  for (let i = 0; i < 8; i++) { // Warnstreifen
    const b = block(0.25, 0.2, 0.06, '#111111', { r: 0 });
    const a = (i / 8) * Math.PI * 2; b.position.set(Math.sin(a) * 1.46, 2.45, Math.cos(a) * 1.46); b.rotation.y = a; g.add(b);
  }
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.0, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#ff2a2a', emissive: '#ff0000', emissiveIntensity: 0.9, roughness: 0.25 }));
  dome.position.y = 2.5; dome.scale.y = 0.6; g.add(dome);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(1.6, 16, 10), glow('#ff3030', 0.16)); halo.position.y = 2.7; g.add(halo);
  g.userData.update = (t) => { halo.material.opacity = 0.1 + 0.1 * Math.abs(Math.sin(t * 4)); };
  return g;
}

// ---------------- Aura-Zähler über dem Kopf ----------------
const fmtNum = (n) => (n < 0 ? '-' : '+') + Math.abs(Math.round(n)).toLocaleString('en-US');
/** {type:"aura_meter", target (Figur oder "townsfolk"), from, to, at, ramp (Sekunden fürs Hochzählen), duration,
 *   text (fester Text statt Zahl, z.B. "ERROR"), color (sonst grün/rot nach Vorzeichen, gold ab 1 Mio.), scale} */
export class AuraMeter {
  constructor(e, ctx) {
    this.t0 = e.t; this.dur = e.duration || 999; this.cnt = e.ramp ?? 0.9;
    this.from = e.from ?? e.to ?? 0; this.to = e.to ?? this.from; this.fixed = e.text || null; this.col = e.color || null;
    this.sc = e.scale || 1;
    const list = /^(townsfolk|crowd)$/.test(e.target || '') ? (ctx.crowd || []) : [ctx.actor(e.target)].filter(Boolean);
    this.items = list.map((a, i) => {
      const c = document.createElement('canvas'); c.width = 640; c.height = 240;
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = SRGB;
      const m = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, fog: false });
      m.toneMapped = false;
      const s = new THREE.Sprite(m); s.center.set(0.5, 0); s.renderOrder = 13; s.visible = false;
      ctx.scene.add(s);
      // Menge: jede Person eigener Zufallswert um "to"
      const r = rng(`aura${e.t}${i}`);
      const val = list.length > 1 ? Math.round((this.to * r.range(0.3, 1.6)) / 10) * 10 : this.to;
      (a._auras ||= []).push(this); // mehrere Zähler pro Figur: immer nur der zuletzt gestartete ist sichtbar
      return { a, s, c, tex, ph: i * 1.3, val, last: null };
    });
    this.v = new THREE.Vector3();
  }

  draw(it, label, color, glowK) {
    const g = it.c.getContext('2d');
    g.clearRect(0, 0, 640, 240);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(8,8,18,0.62)'; rr(g, 30, 40, 580, 170, 52); g.fill();
    g.shadowColor = color; g.shadowBlur = 18 + 30 * glowK;
    g.strokeStyle = color; g.lineWidth = 9; rr(g, 30, 40, 580, 170, 52); g.stroke();
    g.font = FONT(900, 44); g.fillStyle = '#ffffff'; g.shadowBlur = 0; g.fillText('AURA', 320, 82);
    let fs = 96; g.font = FONT(900, fs);
    while (g.measureText(label).width > 540 && fs > 40) { fs -= 6; g.font = FONT(900, fs); }
    g.shadowBlur = 20 + 30 * glowK; g.fillStyle = color; g.fillText(label, 320, 152);
    it.tex.needsUpdate = true;
  }

  update(t) {
    const u = t - this.t0;
    for (const it of this.items) {
      const { a, s } = it; const c = a.c;
      const newer = a._auras.some((o) => o !== this && o.t0 > this.t0 && o.t0 <= t);
      const on = u >= 0 && u < this.dur && !newer;
      s.visible = on && c.root.visible; if (!s.visible) continue;
      const k = this.cnt > 0 ? easeOut(clamp(u / this.cnt)) : 1;
      const target = this.items.length > 1 ? it.val : this.to;
      const val = this.from + (target - this.from) * k;
      const label = this.fixed ? (k < 1 ? fmtNum(val) : this.fixed) : fmtNum(val);
      const color = this.col || (Math.abs(val) >= 1e6 ? '#ffd23f' : val < 0 ? '#ff3b4f' : '#5cff7a');
      const glowK = k < 1 ? 1 : 0.3 + 0.3 * Math.sin(t * 5 + it.ph);
      const key = label + color + Math.round(glowK * 6);
      if (key !== it.last) { this.draw(it, label, color, glowK); it.last = key; }
      c.root.updateWorldMatrix(true, false);
      const p = c.root.getWorldPosition(this.v), sc = c.look.scale;
      const pop = easeOut(clamp(u / 0.25)) * (1 + (k < 1 ? 0.12 * Math.sin(u * 40) : 0));
      s.position.set(p.x, p.y + c.headHeight + 1.25 * sc + Math.sin(t * 2 + it.ph) * 0.08, p.z);
      s.scale.set(2.6 * sc * pop * this.sc, 0.975 * sc * pop * this.sc, 1);
    }
  }
}
