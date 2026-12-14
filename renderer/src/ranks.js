// Geheime Ränge: schwebende Hologramm-Abzeichen über den Köpfen, Rangwechsel mit Pop-Effekt,
// Rang-Diebstahl (Lichtstrahl von Figur zu Figur) und die glitchende Enthüllung "SYSTEM OWNER".
import * as THREE from 'three';
import { rng, clamp, easeOut } from './util.js';

export const RANKS = {
  unranked: { label: 'UNRANKED', color: '#9aa0a6', shape: 'none' },
  bronze: { label: 'BRONZE', color: '#e08a4a', shape: 'shield' },
  silver: { label: 'SILVER', color: '#d6e2ee', shape: 'shield' },
  gold: { label: 'GOLD', color: '#ffcc33', shape: 'star' },
  diamond: { label: 'DIAMOND', color: '#5ff4ff', shape: 'diamond' },
  admin: { label: 'ADMIN', color: '#ff3355', shape: 'eye' },
  system_owner: { label: 'SYSTEM OWNER', color: '#ff2a2a', accent: '#ffd23f', shape: 'crown' },
  unknown: { label: '? ? ?', color: '#b388ff', shape: 'none' },
  level67: { label: 'LEVEL 67', color: '#ff2bd6', accent: '#ffe14d', shape: 'star', caption: 'BOSS' },
  infinite_rizz: { label: '∞ RIZZ', color: '#ff6ad5', accent: '#ffd23f', shape: 'heart', caption: 'POWER' },
  brainrot: { label: 'BRAINROT', color: '#7cff4f', shape: 'none', caption: 'STATUS' },
};
const GLITCH_POOL = ['bronze', 'silver', 'gold', 'diamond', 'admin', 'unknown'];

const texCache = new Map();
/** Zeichnet ein Hologramm-Abzeichen (R: label, color, shape, accent, caption) in die Leinwand. */
export function drawBadge(c, R) {
  const W = c.width, H = c.height;
  const g = c.getContext('2d');
  g.clearRect(0, 0, W, H);
  const r = 46;
  const box = () => {
    g.beginPath();
    g.moveTo(r + 10, 10); g.lineTo(W - r - 10, 10); g.quadraticCurveTo(W - 10, 10, W - 10, r + 10);
    g.lineTo(W - 10, H - r - 10); g.quadraticCurveTo(W - 10, H - 10, W - r - 10, H - 10);
    g.lineTo(r + 10, H - 10); g.quadraticCurveTo(10, H - 10, 10, H - r - 10);
    g.lineTo(10, r + 10); g.quadraticCurveTo(10, 10, r + 10, 10); g.closePath();
  };
  // Hintergrund mit Scanlines
  box();
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, 'rgba(14,20,44,0.88)');
  bg.addColorStop(1, 'rgba(6,8,22,0.88)');
  g.fillStyle = bg; g.fill();
  g.save(); box(); g.clip();
  g.fillStyle = 'rgba(255,255,255,0.05)';
  for (let y = 12; y < H; y += 8) g.fillRect(0, y, W, 3);
  g.restore();
  g.save();
  g.shadowColor = R.color; g.shadowBlur = 28;
  g.lineWidth = 9; g.strokeStyle = R.color; box(); g.stroke();
  g.restore();

  // Symbol links
  const cx = 118, cy = H / 2;
  g.save();
  g.shadowColor = R.color; g.shadowBlur = 24;
  g.fillStyle = R.color;
  g.beginPath();
  if (R.shape === 'shield') {
    g.moveTo(cx, cy - 62); g.lineTo(cx + 52, cy - 40); g.lineTo(cx + 44, cy + 22); g.lineTo(cx, cy + 64); g.lineTo(cx - 44, cy + 22); g.lineTo(cx - 52, cy - 40);
  } else if (R.shape === 'star') {
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 28 : 64; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
  } else if (R.shape === 'diamond') {
    g.moveTo(cx - 56, cy - 18); g.lineTo(cx - 30, cy - 52); g.lineTo(cx + 30, cy - 52); g.lineTo(cx + 56, cy - 18); g.lineTo(cx, cy + 62);
  } else if (R.shape === 'eye') {
    g.ellipse(cx, cy, 60, 34, 0, 0, Math.PI * 2);
  } else if (R.shape === 'heart') {
    g.moveTo(cx, cy + 56); g.bezierCurveTo(cx - 90, cy - 6, cx - 40, cy - 72, cx, cy - 26); g.bezierCurveTo(cx + 40, cy - 72, cx + 90, cy - 6, cx, cy + 56);
  } else if (R.shape === 'crown') {
    g.moveTo(cx - 60, cy + 44); g.lineTo(cx - 60, cy - 36); g.lineTo(cx - 30, cy); g.lineTo(cx, cy - 58); g.lineTo(cx + 30, cy); g.lineTo(cx + 60, cy - 36); g.lineTo(cx + 60, cy + 44);
  } else {
    g.arc(cx, cy, 52, 0, Math.PI * 2);
  }
  g.closePath();
  g.fill();
  g.restore();
  if (R.shape === 'coin') {
    g.fillStyle = '#3b2a00'; g.font = 'bold 84px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$', cx, cy + 4);
  } else if (R.shape === 'none') {
    g.fillStyle = '#0b1030'; g.font = 'bold 80px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', cx, cy + 4);
  } else if (R.shape === 'eye') {
    g.fillStyle = '#0b1030'; g.beginPath(); g.arc(cx, cy, 20, 0, Math.PI * 2); g.fill();
  } else {
    g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.moveTo(cx - 20, cy - 30); g.lineTo(cx + 6, cy - 40); g.lineTo(cx - 8, cy + 6); g.closePath(); g.fill();
  }

  // Text
  const label = R.label;
  g.textAlign = 'left'; g.textBaseline = 'middle';
  g.fillStyle = 'rgba(255,255,255,0.65)';
  g.font = 'bold 34px sans-serif';
  g.fillText(R.caption || 'RANK', 210, 64);
  let size = 92;
  g.font = `900 ${size}px sans-serif`;
  while (g.measureText(label).width > W - 250 && size > 40) { size -= 4; g.font = `900 ${size}px sans-serif`; }
  g.save();
  g.shadowColor = R.color; g.shadowBlur = 20;
  if (R.accent) {
    const tg = g.createLinearGradient(210, 0, W - 40, 0);
    tg.addColorStop(0, R.color); tg.addColorStop(1, R.accent);
    g.fillStyle = tg;
  } else g.fillStyle = R.color;
  g.fillText(label, 208, 136);
  g.restore();

}

function badgeTexture(key) {
  if (texCache.has(key)) return texCache.get(key);
  const R = RANKS[key] || { label: String(key).toUpperCase(), color: '#ffffff', shape: 'none' };
  const W = 768, H = 224;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  drawBadge(c, R);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  texCache.set(key, t);
  return t;
}

/** Schwebendes Rang-Hologramm über einer Figur; Rang wechselt zeitgesteuert. */
export class RankBadge {
  constructor(actor, initial, { scale = 1, seed = 'b' } = {}) {
    this.actor = actor;
    this.timeline = [{ t: -1e9, rank: initial || null }];
    this.size = scale;
    this.seed = rng(seed)() * 10;
    this.mat = new THREE.SpriteMaterial({ map: badgeTexture(initial || 'unranked'), transparent: true, depthWrite: false, fog: false });
    this.mat.toneMapped = false;
    this.sprite = new THREE.Sprite(this.mat);
    this.sprite.renderOrder = 10;
    this.sprite.center.set(0.5, 0);
    // Projektor-Lichtkegel vom Kopf zum Abzeichen
    this.beamMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.12, 1.3, 20, 1, true), this.beamMat);
    this.group = new THREE.Group();
    this.group.add(this.sprite, this.beam);
    actor.c.root.add(this.group);
  }

  set(t, rank) {
    this.timeline.push({ t, rank });
    this.timeline.sort((a, b) => a.t - b.t);
  }

  update(t) {
    let cur = this.timeline[0], idx = 0;
    this.timeline.forEach((e, i) => { if (t >= e.t) { cur = e; idx = i; } });
    const prev = idx > 0 ? this.timeline[idx - 1].rank : null;
    const since = t - cur.t;
    let rank = cur.rank;
    let k = 1, flash = 0, jitter = 0;
    if (idx > 0 && since < 0.45) {
      // alter Rang schrumpft weg, neuer springt mit Überschwingen auf
      if (since < 0.12 && prev) { rank = prev; k = 1 - since / 0.12; }
      else { const p = (since - 0.12) / 0.33; k = Math.max(0.05, easeOut(clamp(p * 2.2)) + 0.4 * Math.sin(Math.PI * clamp(p))); flash = 1 - clamp(p); }
    }
    if (rank === 'system_owner' && since < 1.6) {
      // Glitch: wild zwischen Rängen springen, dann einrasten
      const step = Math.floor(t * 16);
      const r = rng(`g${step}`);
      if (since < 1.25) { rank = r.pick(GLITCH_POOL); jitter = 0.35; }
      flash = Math.max(flash, since < 1.25 ? r.range(0.2, 0.9) : 1 - (since - 1.25) / 0.35);
      k = since < 1.25 ? r.range(0.85, 1.15) : 1 + 0.35 * (1 - (since - 1.25) / 0.35);
    } else if (rank === 'system_owner' && Math.sin(t * 2.3) > 0.97) {
      jitter = 0.12;
    }
    this.group.visible = !!rank;
    if (!rank) return;
    this.mat.map = badgeTexture(rank);
    const R = RANKS[rank] || { color: '#ffffff' };
    this.mat.color.setScalar(1 + flash * 1.4);
    const w = 3.3 * this.size * k;
    this.sprite.scale.set(w, w * 224 / 768, 1);
    const c = this.actor.c;
    const top = c.headHeight / c.look.scale + 1.15 + (c.look.accessory === 'crown' || c.look.accessory === 'top_hat' ? 0.9 : 0);
    const bob = Math.sin(t * 2.1 + this.seed) * 0.08;
    const jr = rng(`j${Math.floor(t * 20)}`);
    this.sprite.position.set(jitter ? jr.range(-jitter, jitter) : 0, top + 0.55 + bob, 0);
    this.beam.position.set(0, top - 0.05 + bob * 0.5, 0);
    this.beam.scale.set(this.size, 1, this.size);
    this.beamMat.color.set(R.color);
    this.beamMat.opacity = 0.16 + 0.06 * Math.sin(t * 7 + this.seed) + flash * 0.3;
  }
}

/** Rang springt als Lichtstrahl von einer Figur zur anderen. */
export class RankBeam {
  constructor(e, ctx) {
    this.from = ctx.actor(e.from);
    this.to = ctx.actor(e.to);
    if (!this.from || !this.to) return;
    this.t0 = e.t; this.dur = e.duration || 0.6;
    const color = new THREE.Color((RANKS[e.rank] || {}).color || '#ffffff');
    const r = rng(`beam:${e.from}:${e.to}:${e.t}`);
    const geo = new THREE.BoxGeometry(0.22, 0.22, 0.22);
    this.parts = Array.from({ length: 40 }, () => {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: r.chance(0.3) ? '#ffffff' : color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      m.userData = { delay: r() * this.dur * 0.5, side: r.range(-0.8, 0.8), up: r.range(0.6, 2.2), spin: r.range(4, 12) };
      m.visible = false;
      ctx.scene.add(m);
      return m;
    });
    this.wave = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.0, 64), new THREE.MeshBasicMaterial({ color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    this.wave.rotation.x = -Math.PI / 2;
    this.wave.visible = false;
    ctx.scene.add(this.wave);
    this.light = new THREE.PointLight(color, 0, 16, 1.4);
    ctx.scene.add(this.light);
  }

  update(t) {
    if (!this.parts) return;
    const head = (a) => a.c.root.position.clone().setY(a.c.headHeight + 1.3);
    const a = head(this.from), b = head(this.to);
    for (const m of this.parts) {
      const d = m.userData;
      const p = (t - this.t0 - d.delay) / (this.dur * 0.5);
      m.visible = p > 0 && p < 1;
      if (!m.visible) continue;
      const q = easeOut(p);
      m.position.lerpVectors(a, b, q);
      m.position.y += Math.sin(Math.PI * q) * d.up;
      m.position.z += Math.sin(Math.PI * q) * d.side;
      m.rotation.set(t * d.spin, t * d.spin, 0);
    }
    const w = clamp((t - this.t0 - this.dur * 0.6) / 0.6);
    this.wave.visible = w > 0 && w < 1;
    if (this.wave.visible) {
      const s = 1 + easeOut(w) * 8;
      this.wave.scale.set(s, s, 1);
      this.wave.position.copy(this.to.c.root.position).setY(0.12);
      this.wave.material.opacity = 1 - w;
    }
    const lt = t - this.t0;
    this.light.position.copy(b);
    this.light.intensity = lt > 0 && lt < this.dur + 0.6 ? 45 * Math.sin(Math.PI * clamp(lt / (this.dur + 0.6))) : 0;
  }
}

/** Figur erscheint aus dem Nichts (Teleport): vorher unsichtbar, dann wächst sie mit Lichtsäule. */
export class Appear {
  constructor(e, ctx) {
    this.actor = ctx.actor(e.target);
    if (!this.actor) return;
    this.t0 = e.t;
    this.scene0 = ctx.sceneStart;
  }

  update(t) {
    if (!this.actor) return;
    const root = this.actor.c.root;
    const s = this.actor.c.look.scale;
    const lt = t - this.t0;
    root.visible = lt >= 0;
    const k = clamp(lt / 0.35);
    const flicker = lt < 0.35 ? (Math.floor(t * 30) % 2 ? 1 : 0.6) : 1;
    root.scale.set(s * (0.3 + 0.7 * easeOut(k)), s * easeOut(k) * flicker, s * (0.3 + 0.7 * easeOut(k)));
  }
}
