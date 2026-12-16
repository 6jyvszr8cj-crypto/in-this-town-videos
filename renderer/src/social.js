// Social-Media-Effekte: Follower-/Geld-Anzeige (HUD), Push-Benachrichtigungen, Profilbild-Rahmen,
// Tränenfontänen, Fahren mit Mitfahrer und "Puff"-Verschwinden.
import * as THREE from 'three';
import { rng, clamp, easeOut, easeInOut, lerp } from './util.js';

const FONT = (w, s) => `${w} ${s}px Inter, Arial, sans-serif`;
const num = (v) => Math.max(0, Math.round(v)).toLocaleString('en-US');

function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

function heart(g, cx, cy, s) {
  g.beginPath();
  g.moveTo(cx, cy + s * 0.9);
  g.bezierCurveTo(cx - s * 1.6, cy - s * 0.1, cx - s * 0.6, cy - s * 1.3, cx, cy - s * 0.45);
  g.bezierCurveTo(cx + s * 0.6, cy - s * 1.3, cx + s * 1.6, cy - s * 0.1, cx, cy + s * 0.9);
  g.fill();
}

/** Symbol in einem farbigen Quadrat: follow (+Person), unfollow (−Person), money ($), heart, comment, upload, fire. */
function icon(g, kind, x, y, s, color) {
  g.fillStyle = color; rr(g, x, y, s, s, s * 0.24); g.fill();
  g.fillStyle = '#ffffff'; g.strokeStyle = '#ffffff';
  const cx = x + s / 2, cy = y + s / 2;
  if (kind === 'follow' || kind === 'unfollow') {
    g.beginPath(); g.arc(cx - s * 0.08, cy - s * 0.12, s * 0.14, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(cx - s * 0.08, cy + s * 0.22, s * 0.24, s * 0.15, 0, Math.PI, 0); g.fill();
    g.fillRect(cx + s * 0.16, cy - s * 0.05, s * 0.2, s * 0.07);
    if (kind === 'follow') g.fillRect(cx + s * 0.225, cy - s * 0.115, s * 0.07, s * 0.2);
  } else if (kind === 'money') {
    g.font = FONT(900, s * 0.62); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$', cx, cy + s * 0.03);
  } else if (kind === 'heart') {
    heart(g, cx, cy, s * 0.26);
  } else if (kind === 'comment') {
    rr(g, cx - s * 0.3, cy - s * 0.24, s * 0.6, s * 0.4, s * 0.12); g.fill();
    g.beginPath(); g.moveTo(cx - s * 0.12, cy + s * 0.14); g.lineTo(cx - s * 0.2, cy + s * 0.32); g.lineTo(cx + s * 0.04, cy + s * 0.14); g.fill();
  } else if (kind === 'upload') {
    g.beginPath(); g.moveTo(cx, cy - s * 0.3); g.lineTo(cx + s * 0.24, cy - s * 0.04); g.lineTo(cx - s * 0.24, cy - s * 0.04); g.fill();
    g.fillRect(cx - s * 0.07, cy - s * 0.06, s * 0.14, s * 0.3);
    g.fillRect(cx - s * 0.28, cy + s * 0.26, s * 0.56, s * 0.06);
  } else if (kind === 'fire') {
    g.beginPath(); g.moveTo(cx, cy - s * 0.34);
    g.quadraticCurveTo(cx + s * 0.34, cy, cx + s * 0.18, cy + s * 0.28);
    g.quadraticCurveTo(cx, cy + s * 0.36, cx - s * 0.18, cy + s * 0.28);
    g.quadraticCurveTo(cx - s * 0.34, cy, cx, cy - s * 0.34); g.fill();
  }
}

/** Ebene vor der Kamera (Abstand 1), Größe relativ zur Bildbreite. */
function screenPlane(camera, canvas, order = 115) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, fog: false });
  m.toneMapped = false;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m);
  mesh.renderOrder = order;
  mesh.frustumCulled = false;
  mesh.userData.screenFx = true;
  mesh.visible = false;
  camera.add(mesh);
  return { mesh, tex, mat: m };
}
function frameSize(camera) {
  const h = 2 * Math.tan((camera.fov * Math.PI) / 360);
  return { w: h * camera.aspect, h };
}

// ---------------- Follower-/Geld-Anzeige ----------------
/**
 * Zwei Pillen oben im Bild: Follower und Kontostand (Follower × per).
 * Ereignisse: {t, followers?, followers_to?, duration?, money?, money_to?, hidden?}
 */
export class SocialHud {
  constructor(camera, { per = 100, y = 0.74 } = {}) {
    this.camera = camera; this.per = per; this.y = y;
    this.events = [];
    this.canvas = document.createElement('canvas');
    this.canvas.width = 1024; this.canvas.height = 300;
    Object.assign(this, screenPlane(camera, this.canvas, 112));
    this.shown = null;
    this.screenFx = true;
  }

  set(t, ev) { this.events.push({ t, ...ev }); this.events.sort((a, b) => a.t - b.t); }

  value(t, key) {
    let v = 0, tw = null, since = 1e9, dir = 0;
    for (const e of this.events) {
      if (e.t > t) break;
      const cur = tw ? lerp(tw.from, tw.to, easeInOut(clamp((e.t - tw.t0) / tw.dur))) : v;
      if (e[key] != null) { v = e[key]; tw = null; since = t - e.t; dir = 0; }
      else if (e[`${key}_to`] != null) { tw = { from: cur, to: e[`${key}_to`], t0: e.t, dur: e.duration || 1.2 }; v = cur; since = t - e.t; dir = Math.sign(tw.to - tw.from); }
    }
    const counting = tw && t - tw.t0 < tw.dur;
    if (tw) v = lerp(tw.from, tw.to, easeInOut(clamp((t - tw.t0) / tw.dur)));
    return { v, since, counting, dir };
  }

  update(t) {
    const live = this.events.filter((e) => e.t <= t);
    if (!live.length || live[live.length - 1].hidden) { this.mesh.visible = false; return; }
    const f = this.value(t, 'followers');
    const hasMoney = this.events.some((e) => e.money != null || e.money_to != null);
    const m = hasMoney ? this.value(t, 'money') : { ...f, v: f.v * this.per };
    const fCol = f.counting ? (f.dir < 0 ? '#ff3b3b' : '#3dff7a') : '#ffffff';
    const mCol = m.counting ? (m.dir < 0 ? '#ff3b3b' : '#3dff7a') : (m.v < this.per * 2 ? '#ff6b6b' : '#ffd60a');
    const key = `${Math.round(f.v)}|${Math.round(m.v)}|${fCol}|${mCol}`;
    if (key !== this.shown) {
      const g = this.canvas.getContext('2d');
      g.clearRect(0, 0, 1024, 300);
      const pill = (x, w, kind, accent, label, caption, col) => {
        g.save();
        g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 18; g.shadowOffsetY = 6;
        g.fillStyle = 'rgba(17,17,24,0.88)'; rr(g, x, 40, w, 200, 46); g.fill();
        g.restore();
        g.lineWidth = 6; g.strokeStyle = accent; rr(g, x + 3, 43, w - 6, 194, 44); g.stroke();
        icon(g, kind, x + 24, 72, 136, accent);
        g.textAlign = 'left'; g.textBaseline = 'alphabetic';
        g.fillStyle = '#c9c9d6'; g.font = FONT(800, 34); g.fillText(caption, x + 180, 104);
        let s = 92; g.font = FONT(900, s);
        while (g.measureText(label).width > w - 200 && s > 30) { s -= 4; g.font = FONT(900, s); }
        g.fillStyle = col; g.fillText(label, x + 178, 200);
      };
      if (this.events.some((e) => e.only === 'money')) pill(192, 640, 'money', '#25c26e', '$' + num(m.v), 'BANK', mCol); // nur Kontostand
      else {
        pill(8, 496, 'follow', '#fe2c55', num(f.v), 'FOLLOWERS', fCol);
        pill(520, 496, 'money', '#25c26e', '$' + num(m.v), 'BANK', mCol);
      }
      this.tex.needsUpdate = true;
      this.shown = key;
    }
    const { w, h } = frameSize(this.camera);
    const recent = Math.min(f.since, m.since);
    const pop = (recent < 0.3 ? 1 + 0.12 * Math.sin(Math.PI * recent / 0.3) : 1) * (f.counting || m.counting ? 1.03 + Math.sin(t * 38) * 0.015 : 1);
    const W = w * 0.94 * pop;
    this.mesh.scale.set(W, W * 300 / 1024, 1);
    this.mesh.position.set(0, this.y * h / 2, -1);
    this.mesh.visible = true;
  }
}

// ---------------- Push-Benachrichtigung ----------------
const notifCache = new Map();
function notifTexture(title, text, kind, accent) {
  const key = [title, text, kind, accent].join('|');
  if (notifCache.has(key)) return notifCache.get(key);
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 240;
  const g = c.getContext('2d');
  g.save(); g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 22; g.shadowOffsetY = 8;
  g.fillStyle = '#f2f2f5'; rr(g, 14, 14, 996, 206, 40); g.fill(); g.restore();
  icon(g, kind, 40, 46, 142, accent);
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  let s = 64; g.font = FONT(900, s);
  while (g.measureText(title).width > 780 && s > 28) { s -= 3; g.font = FONT(900, s); }
  g.fillStyle = kind === 'unfollow' ? '#e0002a' : '#111111'; g.fillText(title, 208, text ? 112 : 150);
  if (text) {
    let s2 = 46; g.font = FONT(700, s2);
    while (g.measureText(text).width > 780 && s2 > 22) { s2 -= 2; g.font = FONT(700, s2); }
    g.fillStyle = '#555566'; g.fillText(text, 208, 178);
    if (kind === 'heart' || kind === 'comment') { // rotes Herz am Ende des Kommentars
      g.fillStyle = '#ff2d55'; heart(g, 208 + g.measureText(text).width + 34, 162, 18);
    }
  }
  g.fillStyle = '#9a9aa8'; g.font = FONT(700, 32); g.textAlign = 'right'; g.fillText('now', 984, 70);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  notifCache.set(key, t);
  return t;
}

/**
 * Benachrichtigung rutscht von oben ins Bild.
 * {title, text, icon, color, duration, count, interval, y} – count > 1: viele gestapelte Karten (Spam).
 */
export class Notify {
  constructor(e, ctx) {
    this.t0 = e.t; this.dur = e.duration || 1.6;
    this.camera = ctx.camera;
    this.y = e.y ?? 0.5;
    const n = Math.max(1, e.count || 1);
    this.interval = e.interval || 0.18;
    this.screenFx = true;
    const r = rng(`notif${e.t}`);
    const kind = e.icon || 'follow';
    const accent = e.color || { follow: '#fe2c55', unfollow: '#e0002a', money: '#25c26e', heart: '#ff2d55', comment: '#3a86ff', upload: '#7b2cbf', fire: '#ff7b00' }[kind] || '#fe2c55';
    const tex = notifTexture(e.title || 'New follower', e.text || '', kind, accent);
    this.cards = Array.from({ length: n }, (_, i) => {
      const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, fog: false });
      m.toneMapped = false;
      m.color.setScalar(0.9); // unter der Bloom-Schwelle bleiben → keine Überstrahlung
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m);
      mesh.renderOrder = 116 + i;
      mesh.frustumCulled = false;
      mesh.userData.screenFx = true;
      mesh.visible = false;
      ctx.camera.add(mesh);
      return { mesh, m, dt: i * this.interval, dx: n > 1 ? r.range(-0.1, 0.1) : 0, dy: n > 1 ? r.range(-0.55, 0.45) : 0, rot: n > 1 ? r.range(-0.12, 0.12) : 0 };
    });
  }

  update(t) {
    const { w, h } = frameSize(this.camera);
    for (const c of this.cards) {
      const u = t - this.t0 - c.dt;
      const life = this.cards.length > 1 ? this.dur - c.dt * 0.5 : this.dur;
      c.mesh.visible = u >= 0 && u < life;
      if (!c.mesh.visible) continue;
      const kin = easeOut(clamp(u / 0.22));
      const out = clamp((u - (life - 0.25)) / 0.25);
      const W = w * 0.9 * (this.cards.length > 1 ? 0.92 : 1);
      c.mesh.scale.set(W, W * 240 / 1024, 1);
      const y = (this.y + c.dy) * h / 2 + (1 - kin) * h * 0.25 + out * h * 0.1;
      c.mesh.position.set(c.dx * w, y, -1);
      c.mesh.rotation.z = c.rot;
      c.m.opacity = kin * (1 - out);
    }
  }
}

// ---------------- Profilbild-Rahmen ----------------
/** Abgedunkeltes Bild mit kreisrundem Ausschnitt (Profilbild), Ring und Name. {name, text, duration, radius} */
export class ProfileFrame {
  constructor(e, ctx) {
    this.t0 = e.t; this.dur = e.duration || 3;
    this.camera = ctx.camera;
    const c = document.createElement('canvas');
    c.width = 1080; c.height = 1920;
    const g = c.getContext('2d');
    const R = (e.radius || 0.36) * 1080, cx = 540, cy = 860;
    g.fillStyle = 'rgba(12,12,20,0.94)'; g.fillRect(0, 0, 1080, 1920);
    g.globalCompositeOperation = 'destination-out';
    g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill();
    g.globalCompositeOperation = 'source-over';
    const grad = g.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
    grad.addColorStop(0, '#25f4ee'); grad.addColorStop(1, '#fe2c55');
    g.lineWidth = 22; g.strokeStyle = grad;
    g.beginPath(); g.arc(cx, cy, R + 14, 0, Math.PI * 2); g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.fillStyle = '#ffffff'; g.font = FONT(900, 84); g.fillText(e.name || '@user', cx, cy + R + 140);
    if (e.text) { g.fillStyle = '#b8b8c8'; g.font = FONT(700, 50); g.fillText(e.text, cx, cy + R + 215); }
    // "Follows you"-Knopf
    g.fillStyle = '#fe2c55'; rr(g, cx - 210, cy + R + 255, 420, 96, 22); g.fill();
    g.fillStyle = '#ffffff'; g.font = FONT(900, 48); g.fillText(e.button || 'Follows you', cx, cy + R + 320);
    Object.assign(this, screenPlane(ctx.camera, c, 111));
    this.screenFx = true;
    this.tex.needsUpdate = true;
  }

  update(t) {
    const u = t - this.t0;
    this.mesh.visible = u >= 0 && u < this.dur;
    if (!this.mesh.visible) return;
    const { w, h } = frameSize(this.camera);
    const k = easeOut(clamp(u / 0.35));
    const s = 1 + (1 - k) * 1.8; // Ausschnitt zieht sich zusammen
    this.mesh.scale.set(w * s, h * s, 1);
    this.mesh.position.set(0, 0, -1);
    this.mat.opacity = Math.min(1, k * 1.4) * (u > this.dur - 0.2 ? clamp((this.dur - u) / 0.2) : 1);
  }
}

// ---------------- Tränenfontäne ----------------
/** Cartoon-Tränen spritzen aus beiden Augen. {target, duration} */
export class Tears {
  constructor(e, ctx) {
    this.a = ctx.actor(e.target);
    this.t0 = e.t; this.dur = e.duration || 3;
    const n = 70;
    this.mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 8, 6),
      new THREE.MeshStandardMaterial({ color: '#7fd3ff', emissive: '#4cc9f0', emissiveIntensity: 0.5, roughness: 0.1, transparent: true, opacity: 0.9 }), n);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = false;
    this.mesh.visible = false;
    const r = rng(`tears${e.t}`);
    this.d = Array.from({ length: n }, (_, i) => ({ side: i % 2 ? 1 : -1, ph: r.range(0, 1), v: r.range(3.2, 4.6), up: r.range(2, 3.4) }));
    this.m4 = new THREE.Matrix4();
    ctx.scene.add(this.mesh);
  }

  update(t) {
    const u = t - this.t0;
    this.mesh.visible = !!this.a && u >= 0 && u < this.dur;
    if (!this.mesh.visible) return;
    const c = this.a.c;
    const head = this.a.headWorld();
    const yaw = c.root.rotation.y;
    const fwd = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
    const per = 0.7;
    this.d.forEach((d, i) => {
      const lt = ((u / per + d.ph) % 1) * per;
      const p = head.clone().add(new THREE.Vector3(0, -0.55, 0)).addScaledVector(fwd, 0.85).addScaledVector(right, d.side * 0.42)
        .addScaledVector(right, d.side * d.v * lt).addScaledVector(fwd, 0.6 * lt);
      p.y += d.up * lt - 6 * lt * lt;
      const s = u < 0.2 ? u / 0.2 : 1;
      this.m4.makeScale(s, s * 1.3, s).setPosition(p);
      this.mesh.setMatrixAt(i, this.m4);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

// ---------------- Puff: verschwinden ----------------
function puffGroup(scene, color) {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color, roughness: 1, transparent: true, opacity: 0.95 });
  const r = rng(`vpuff${color}${scene.children.length}`);
  for (let i = 0; i < 12; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(r.range(0.6, 1.1), 10, 8), m);
    b.position.set(r.range(-1, 1), r.range(-0.6, 1), r.range(-1, 1));
    b.userData.v = b.position.clone().normalize();
    g.add(b);
  }
  g.userData.mat = m;
  g.visible = false;
  scene.add(g);
  return g;
}

/** Figur oder Requisit verschwindet mit einer Rauchwolke. {target, scale} */
export class Vanish {
  constructor(e, ctx) {
    const a = ctx.actor(e.target);
    this.obj = a ? a.c.root : (e.target === 'villa' && ctx.set && ctx.set.villa) || ctx.prop(e.target);
    this.isActor = !!a;
    this.t0 = e.t;
    this.scale = e.scale || (a ? 1.4 : 3);
    this.puff = puffGroup(ctx.scene, e.color || '#f4f4f4');
    this.s0 = null;
  }

  update(t) {
    if (!this.obj) return;
    if (!this.s0) this.s0 = this.obj.scale.clone();
    const u = t - this.t0;
    if (u < 0) { this.obj.visible = true; this.obj.scale.copy(this.s0); this.puff.visible = false; return; }
    const k = clamp(u / 0.18);
    this.obj.visible = k < 1;
    this.obj.scale.set(this.s0.x * (1 + k * 0.2), this.s0.y * (1 - k), this.s0.z * (1 + k * 0.2));
    const p = this.obj.getWorldPosition(new THREE.Vector3());
    this.puff.position.copy(p).add(new THREE.Vector3(0, (this.isActor ? 2.4 : 1.6), 0));
    this.puff.visible = u < 1.2;
    const q = easeOut(clamp(u / 0.8));
    this.puff.children.forEach((b) => { b.scale.setScalar((0.4 + q * 1.5) * this.scale * 0.6); b.position.copy(b.userData.v).multiplyScalar(q * 1.6 * this.scale); });
    this.puff.userData.mat.opacity = 0.95 * (1 - clamp((u - 0.4) / 0.8));
  }
}

// ---------------- Fahren ----------------
/** Requisit (Auto) fährt von `from` nach `to`; `rider` sitzt darin. {target, from, to, duration, rider, seat} */
export class Drive {
  constructor(e, ctx) {
    this.car = ctx.prop(e.target);
    this.rider = e.rider ? ctx.actor(e.rider) : null;
    this.t0 = e.t; this.dur = e.duration || 3;
    this.from = new THREE.Vector3(...(e.from || [0, 0, -30]));
    this.to = new THREE.Vector3(...(e.to || [0, 0, 0]));
    this.seat = new THREE.Vector3(...(e.seat || [-0.6, 0.25, 0]));
    this.bounce = e.bounce ?? 0.06;
    this.faceZ = e.face === 'z';
  }

  update(t) {
    if (!this.car) return;
    const u = clamp((t - this.t0) / this.dur);
    const k = easeInOut(u);
    const pos = this.from.clone().lerp(this.to, k);
    const d = this.to.clone().sub(this.from);
    // Autos schauen in +x (Bug bei x = +4): Drehung so, dass +x in Fahrtrichtung zeigt
    const yaw = this.faceZ ? Math.atan2(d.x, d.z) : Math.atan2(-d.z, d.x);
    this.car.position.copy(pos);
    this.car.rotation.y = yaw;
    this.car.position.y += Math.abs(Math.sin(t * 17)) * this.bounce * (u > 0 && u < 1 ? 1 : 0);
    if (this.rider) {
      const seat = this.seat.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
      this.rider.c.root.position.copy(this.car.position).add(seat);
      this.rider.c.root.rotation.y = yaw + Math.PI / 2;
    }
  }
}
