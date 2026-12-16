// Effekte für Part 3: Verwandlung (Puff!), durch die Luft geschleudert werden, fliegende "67",
// Herzchen (Rizz) und das Portal mit der riesigen Silhouette.
import * as THREE from 'three';
import { rng, clamp, easeOut, easeInOut, lerp } from './util.js';

const glow = (color, opacity = 1) => new THREE.MeshBasicMaterial({
  color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false,
});

function spriteTexture(draw, w = 256, h = 256) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

let tex67, texHeart, texSwirl;
const sixSevenTex = () => tex67 || (tex67 = spriteTexture((g, w, h) => {
  g.font = '900 170px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 18; g.strokeStyle = '#2b0033'; g.strokeText('67', w / 2, h / 2 + 8);
  const gr = g.createLinearGradient(0, 40, 0, 220); gr.addColorStop(0, '#ffe14d'); gr.addColorStop(1, '#ff2bd6');
  g.fillStyle = gr; g.fillText('67', w / 2, h / 2 + 8);
}));
const heartTex = () => texHeart || (texHeart = spriteTexture((g, w) => {
  const cx = w / 2, cy = 120;
  g.shadowColor = '#ff6ad5'; g.shadowBlur = 24; g.fillStyle = '#ff4fb8';
  g.beginPath(); g.moveTo(cx, cy + 80); g.bezierCurveTo(cx - 130, cy - 10, cx - 60, cy - 110, cx, cy - 40); g.bezierCurveTo(cx + 60, cy - 110, cx + 130, cy - 10, cx, cy + 80); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.ellipse(cx - 38, cy - 40, 18, 12, -0.6, 0, Math.PI * 2); g.fill();
}));
const swirlTex = () => texSwirl || (texSwirl = spriteTexture((g, w, h) => {
  const cx = w / 2, cy = h / 2;
  const gr = g.createRadialGradient(cx, cy, 0, cx, cy, w / 2);
  gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.35, 'rgba(40,0,70,1)'); gr.addColorStop(0.8, 'rgba(160,40,255,0.9)'); gr.addColorStop(1, 'rgba(255,80,220,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(255,180,255,0.55)'; g.lineWidth = 6;
  for (let k = 0; k < 6; k++) {
    g.beginPath();
    for (let a = 0; a < Math.PI * 3; a += 0.05) {
      const r = 8 + a * 22;
      g.lineTo(cx + Math.cos(a + k * Math.PI / 3) * r, cy + Math.sin(a + k * Math.PI / 3) * r);
    }
    g.stroke();
  }
}, 512, 512));

/** Puff-Wolke: bunte Würfel fliegen auseinander. */
function confetti(scene, seed, n = 40) {
  const r = rng(seed);
  const geo = new THREE.BoxGeometry(0.3, 0.3, 0.3);
  const COLORS = ['#7cff4f', '#ff4fd8', '#4fe3ff', '#ffe14d', '#ff8a3d', '#ffffff'];
  return Array.from({ length: n }, () => {
    const m = new THREE.Mesh(geo, glow(r.pick(COLORS), 1));
    m.userData.d = new THREE.Vector3(r.range(-1, 1), r.range(0, 1.4), r.range(-1, 1)).normalize().multiplyScalar(r.range(3, 7));
    m.visible = false;
    scene.add(m);
    return m;
  });
}

// ---------------- Verwandlung: Figur A wird zu Figur B ----------------
export class Swap {
  constructor(e, ctx) {
    this.a = ctx.actor(e.from); this.b = ctx.actor(e.to);
    this.t0 = e.t;
    this.quiet = !!e.quiet; // ohne Puff-Wolke: harter Wechsel (z. B. Kapuze runter, mit Kameraschnitt)
    this.bits = this.quiet ? [] : confetti(ctx.scene, `swap:${e.t}`);
    this.cloud = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), glow('#ffffff', 0.9));
    this.cloud.visible = false;
    ctx.scene.add(this.cloud);
  }

  update(t) {
    const lt = t - this.t0;
    if (this.a) this.a.c.root.visible = lt < 0.08;
    if (this.b) {
      this.b.c.root.visible = lt >= 0.08;
      const s = this.b.c.look.scale;
      const k = clamp((lt - 0.08) / 0.4);
      const bounce = lt < 0.08 ? 0 : 1 + 0.35 * Math.sin(Math.PI * k) * (1 - k);
      if (this.quiet) this.b.c.root.scale.setScalar(s);
      else this.b.c.root.scale.setScalar(s * Math.max(0.01, easeOut(clamp((lt - 0.08) / 0.18)) * bounce));
    }
    const p = (this.a || this.b).c.root.position;
    this.cloud.visible = !this.quiet && lt >= 0 && lt < 0.5;
    if (this.cloud.visible) {
      this.cloud.position.copy(p).setY(3);
      this.cloud.scale.setScalar(1 + easeOut(clamp(lt / 0.5)) * 4);
      this.cloud.material.opacity = 0.9 * (1 - clamp(lt / 0.5));
    }
    for (const m of this.bits) {
      m.visible = lt >= 0 && lt < 1.1;
      if (!m.visible) continue;
      m.position.copy(p).setY(3).addScaledVector(m.userData.d, easeOut(clamp(lt / 0.9)));
      m.position.y -= lt * lt * 2;
      m.rotation.set(lt * 9, lt * 7, 0);
    }
  }
}

// ---------------- Durch die Luft geschleudert ----------------
export class Throw {
  constructor(e, ctx) {
    this.a = ctx.actor(e.target);
    if (!this.a) return;
    this.t0 = e.t; this.dur = e.duration || 1.6;
    this.d = new THREE.Vector3(...(e.land_at || [-22, 0, -14]));
    this.h = e.height || 12;
  }

  update(t) {
    if (!this.a) return;
    const lt = t - this.t0;
    if (lt < 0) return;
    const k = clamp(lt / this.dur);
    const root = this.a.c.root;
    const base = this.a.anchor;
    root.position.set(base.x + this.d.x * easeOut(k), base.y + Math.sin(Math.PI * k) * this.h * (1 - k * 0.3), base.z + this.d.z * easeOut(k));
    if (k < 1) root.rotation.x = -k * Math.PI * 4;
    else { // gelandet: flach auf dem Rücken, leicht nachfedernd
      root.rotation.x = -Math.PI / 2 * (1 - Math.exp(-(lt - this.dur) * 10));
      root.position.y = 0.5;
    }
  }
}

// ---------------- Fliegende "67" ----------------
export class SixSevenStream {
  constructor(e, ctx) {
    this.from = ctx.actor(e.from); this.to = ctx.actor(e.to);
    if (!this.from || !this.to) return;
    this.t0 = e.t; this.dur = e.duration || 2;
    const r = rng(`67:${e.t}`);
    this.items = Array.from({ length: e.count || 16 }, () => {
      const m = new THREE.SpriteMaterial({ map: sixSevenTex(), transparent: true, depthWrite: false, fog: false });
      m.toneMapped = false;
      const s = new THREE.Sprite(m);
      s.userData = { delay: r() * this.dur * 0.7, flight: r.range(0.45, 0.75), side: r.range(-2.5, 2.5), up: r.range(1, 4), spin: r.range(-6, 6), size: r.range(1.4, 2.4) };
      s.visible = false;
      ctx.scene.add(s);
      return s;
    });
  }

  update(t) {
    if (!this.items) return;
    const a = this.from.chestWorld().setY(this.from.c.headHeight * 0.7), b = this.to.chestWorld();
    for (const s of this.items) {
      const d = s.userData;
      const p = (t - this.t0 - d.delay) / d.flight;
      s.visible = p > 0 && p < 1;
      if (!s.visible) continue;
      const q = easeInOut(p);
      s.position.lerpVectors(a, b, q);
      s.position.x += Math.sin(Math.PI * q) * d.side;
      s.position.y += Math.sin(Math.PI * q) * d.up;
      s.material.rotation = t * d.spin;
      const sc = d.size * (p > 0.85 ? 1 + (p - 0.85) * 4 : 1);
      s.scale.set(sc, sc, 1);
      s.material.opacity = p > 0.9 ? (1 - p) * 10 : 1;
    }
  }
}

// ---------------- Herzchen ----------------
export class Hearts {
  constructor(e, ctx) {
    this.a = ctx.actor(e.target);
    this.t0 = e.t; this.end = e.t + (e.duration || 4);
    const r = rng(`hearts:${e.t}`);
    this.items = Array.from({ length: 26 }, () => {
      const m = new THREE.SpriteMaterial({ map: heartTex(), transparent: true, depthWrite: false, fog: false });
      m.toneMapped = false;
      const s = new THREE.Sprite(m);
      s.userData = { a: r() * Math.PI * 2, rad: r.range(1.5, 4.5), ph: r(), sp: r.range(0.35, 0.7), size: r.range(0.6, 1.3) };
      s.visible = false;
      ctx.scene.add(s);
      return s;
    });
  }

  update(t) {
    const on = this.a && t >= this.t0 && t < this.end;
    for (const s of this.items) {
      s.visible = !!on;
      if (!on) continue;
      const d = s.userData;
      const p = ((t - this.t0) * d.sp + d.ph) % 1;
      const c = this.a.c.root.position;
      s.position.set(c.x + Math.cos(d.a + t) * d.rad, 1 + p * 9, c.z + Math.sin(d.a + t) * d.rad * 0.6);
      s.scale.setScalar(d.size * Math.sin(Math.PI * p) * 1.3);
    }
  }
}

// ---------------- Portal ----------------
export class Portal {
  constructor(e, ctx) {
    this.t0 = e.t;
    const R = e.radius || 11;
    this.R = R;
    this.group = new THREE.Group();
    const pos = e.pos ? new THREE.Vector3(...e.pos) : new THREE.Vector3(0, R + 1, -16);
    this.group.position.copy(pos);
    this.disc = new THREE.Mesh(new THREE.CircleGeometry(R, 64), new THREE.MeshBasicMaterial({ map: swirlTex(), transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }));
    this.disc.renderOrder = -1;
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(R, 0.55, 12, 96), glow('#c04bff', 1));
    this.ring2 = new THREE.Mesh(new THREE.TorusGeometry(R * 1.08, 0.25, 8, 96), glow('#ff4fd8', 0.7));
    this.group.add(this.disc, this.ring, this.ring2);
    const r = rng(`portal:${e.t}`);
    const geo = new THREE.BoxGeometry(0.4, 0.4, 0.4);
    this.bits = Array.from({ length: 50 }, () => {
      const m = new THREE.Mesh(geo, glow(r.chance(0.5) ? '#c04bff' : '#ff4fd8', 1));
      m.userData = { a: r() * Math.PI * 2, ph: r(), sp: r.range(0.3, 0.8) };
      this.group.add(m);
      return m;
    });
    this.light = new THREE.PointLight('#b04bff', 0, 60, 1.2);
    this.light.position.z = 4;
    this.group.add(this.light);
    this.group.visible = false;
    ctx.scene.add(this.group);
  }

  update(t) {
    const lt = t - this.t0;
    this.group.visible = lt >= 0;
    if (!this.group.visible) return;
    const k = easeOut(clamp(lt / 0.9));
    this.group.scale.setScalar(Math.max(0.01, k * (1 + 0.02 * Math.sin(lt * 9))));
    this.disc.rotation.z = -lt * 2.2;
    this.ring2.rotation.z = lt;
    for (const m of this.bits) {
      const d = m.userData;
      const p = (lt * d.sp + d.ph) % 1;
      const rad = this.R * (1.5 - p);
      m.position.set(Math.cos(d.a + lt * 2) * rad, Math.sin(d.a + lt * 2) * rad, 1);
      m.material.opacity = p;
    }
    this.light.intensity = 220 * k;
  }
}
