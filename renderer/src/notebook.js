// Bildschirm-Overlays für die Episode "Inshallah means no":
//  - note_card: liniertes Notizbuch-Blatt, Zeilen erscheinen nacheinander, letzte Zeile rot eingekreist
//  - title_card: großer schräger Titel mit Untertitel-Banner (Abspann)
import * as THREE from 'three';
import { clamp, easeOut } from './util.js';

const SRGB = THREE.SRGBColorSpace;
const FONT = (w, s) => `${w} ${s}px Inter, "Arial Black", Arial, sans-serif`;
const HAND = (s) => `italic 700 ${s}px "Comic Sans MS", "Segoe Print", Inter, sans-serif`;

function overlay(ctx, w, h, order) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = SRGB;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  mesh.renderOrder = order; mesh.frustumCulled = false; mesh.visible = false; mesh.userData.screenFx = true; mesh.userData.noAO = true;
  ctx.camera.add(mesh);
  return { c, tex, mat, mesh };
}

/** {type:"note_card", at, duration, title, lines:[..], highlight (Index, Standard letzte), y} */
export class NoteCard {
  constructor(e, ctx) {
    this.t0 = e.t; this.dur = e.duration || 4; this.camera = ctx.camera; this.screenFx = true;
    this.title = e.title || 'STREET DICTIONARY';
    this.lines = e.lines || [];
    this.hi = e.highlight ?? this.lines.length - 1;
    this.y = e.y ?? 0.02;
    Object.assign(this, overlay(ctx, 900, 1100, 117));
    this.mat.color.setScalar(0.78);
    this.last = -1;
  }

  draw(u) {
    const g = this.c.getContext('2d'), W = 900, H = 1100;
    g.clearRect(0, 0, W, H);
    g.save(); g.translate(W / 2, H / 2); g.rotate(-0.035); g.translate(-W / 2, -H / 2);
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(34, 40, W - 50, H - 60);
    g.fillStyle = '#f3ecd8'; g.fillRect(20, 20, W - 50, H - 60);
    g.strokeStyle = '#9ec5ff'; g.lineWidth = 3;
    for (let y = 230; y < H - 60; y += 92) { g.beginPath(); g.moveTo(20, y); g.lineTo(W - 30, y); g.stroke(); }
    g.strokeStyle = '#ff8a8a'; g.beginPath(); g.moveTo(120, 20); g.lineTo(120, H - 40); g.stroke();
    for (let y = 90; y < H - 60; y += 150) { g.fillStyle = '#d9d3c2'; g.beginPath(); g.arc(62, y, 16, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#1b1b1b'; g.font = FONT(900, 62); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.fillText(this.title, 150, 140);
    g.fillStyle = '#ff2b3a'; g.fillRect(150, 160, Math.min(660, g.measureText(this.title).width), 8);
    const per = (this.dur * 0.6) / Math.max(1, this.lines.length);
    this.lines.forEach((ln, i) => {
      const k = clamp((u - 0.25 - i * per) / 0.25);
      if (k <= 0) return;
      const y = 215 + (i + 1) * 92 - 18;
      g.globalAlpha = k;
      const hot = i === this.hi;
      g.font = hot ? HAND(66) : HAND(52);
      g.fillStyle = hot ? '#e01e2d' : '#1d3b8a';
      g.fillText(ln, 150, y);
      if (hot) {
        const w = g.measureText(ln).width;
        g.strokeStyle = '#e01e2d'; g.lineWidth = 6;
        g.beginPath(); g.ellipse(150 + w / 2, y - 22, w / 2 + 34, 58, -0.03, 0, Math.PI * 2 * Math.min(1, k * 1.3)); g.stroke();
        g.font = FONT(900, 60); g.fillText('!!', 150 + w + 60, y - 50);
      }
      g.globalAlpha = 1;
    });
    g.restore();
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
    const k = easeOut(clamp(u / 0.3)), out = clamp((u - (this.dur - 0.25)) / 0.25);
    const s = w * 0.86 * (0.85 + 0.15 * k);
    this.mesh.position.set(0, this.y * h - (1 - k) * h * 0.6 - out * h, -1);
    this.mesh.scale.set(s, s * (1100 / 900), 1);
    this.mat.opacity = k * (1 - out);
  }
}

/** {type:"title_card", at, duration, text, sub, color, y} – großer Titel oben, Banner darunter. */
export class TitleCard {
  constructor(e, ctx) {
    this.t0 = e.t; this.dur = e.duration || 3; this.camera = ctx.camera; this.screenFx = true;
    this.y = e.y ?? 0.3;
    Object.assign(this, overlay(ctx, 1080, 560, 118));
    const g = this.c.getContext('2d');
    g.translate(540, 260); g.rotate(-0.06);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    let size = 170; g.font = FONT(900, size);
    while (g.measureText(e.text || '').width > 980 && size > 60) { size -= 6; g.font = FONT(900, size); }
    g.lineWidth = 26; g.strokeStyle = '#3a1a00'; g.strokeText(e.text || '', 0, -60);
    const gr = g.createLinearGradient(0, -140, 0, 20); gr.addColorStop(0, '#fff3a0'); gr.addColorStop(1, e.color || '#ffb300');
    g.fillStyle = gr; g.fillText(e.text || '', 0, -60);
    if (e.sub) {
      g.font = FONT(900, 84); const w = g.measureText(e.sub).width + 80;
      g.fillStyle = '#e01e2d'; g.fillRect(-w / 2, 60, w, 120);
      g.strokeStyle = '#ffffff'; g.lineWidth = 8; g.strokeRect(-w / 2, 60, w, 120);
      g.fillStyle = '#ffffff'; g.fillText(e.sub, 0, 122);
    }
    this.tex.needsUpdate = true;
  }

  update(t) {
    const u = t - this.t0;
    const on = u >= 0 && u < this.dur;
    this.mesh.visible = on;
    if (!on) return;
    const h = 2 * Math.tan((this.camera.fov * Math.PI) / 360), w = h * this.camera.aspect;
    const k = clamp(u / 0.25);
    const pop = k < 1 ? 0.4 + 0.75 * easeOut(k) : 1 + 0.03 * Math.sin((u - 0.25) * 6);
    this.mesh.position.set(0, this.y * h, -1);
    this.mesh.scale.set(w * pop, w * (560 / 1080) * pop, 1);
    this.mat.opacity = 1 - clamp((u - (this.dur - 0.2)) / 0.2);
  }
}
