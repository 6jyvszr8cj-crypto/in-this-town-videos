// Mitternachts-Baukasten: Schlafzimmer mit Digitaluhr, Rathausplatz mit Uhrturm, Bürgermeister-Büro mit
// Geheimtür, unterirdisches Labor (Glaswand, eingefrorene Bürger, Zeitmaschine, Hebel) und die Effekte dazu.
import * as THREE from 'three';
import { block, cylinder, mat, rng, clamp, easeOut, easeInOut, lerp, textTexture } from './util.js';
import * as P from './props.js';
import { Character } from './character.js';
import { shopBuilding, townHouse, mergeStatic } from './town.js';
import { patternMat } from './textures.js';

const SRGB = THREE.SRGBColorSpace;
const FONT = (w, s, f = 'Inter, Arial, sans-serif') => `${w} ${s}px ${f}`;

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = SRGB;
  t.anisotropy = 4;
  return t;
}

function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

const glowMat = (color, k = 2.6, extra = {}) => {
  const m = new THREE.MeshBasicMaterial({ color, toneMapped: false, ...extra });
  m.color.multiplyScalar(k);
  return m;
};

function floor(w, d, material, { x = 0, y = 0, z = 0 } = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), material);
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, y, z);
  m.receiveShadow = true;
  return m;
}

// ---------------- Uhren ----------------
/** "11:59 PM" → { main: "11:59", suffix: "PM", h, m } */
function parseTime(text) {
  const m = String(text).match(/(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([AP]M)?/i);
  if (!m) return { main: text, suffix: '', h: 12, m: 0 };
  return { main: `${m[1]}:${m[2]}${m[3] ? `:${m[3]}` : ''}`, suffix: (m[4] || '').toUpperCase(), h: +m[1], m: +m[2] };
}

/** Digitale LED-Uhr; Vorderseite +z. userData.clock.set("12:00 AM") zeichnet neu (nur bei Änderung). */
export function digitalClock({ w = 3, h = 1.2, color = '#ff2a2a', text = '11:59 PM', body = '#16161c', depth = 0.8, stand = true } = {}) {
  const g = new THREE.Group();
  if (stand) g.add(block(w + 0.35, h + 0.35, depth, body, { y: (h + 0.35) / 2, r: 0.08 }));
  const c = document.createElement('canvas');
  c.width = 640; c.height = Math.round(640 * h / w);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = SRGB;
  const m = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  m.color.setScalar(2.4); // leuchtende Ziffern (über der Bloom-Schwelle)
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  screen.position.set(0, stand ? (h + 0.35) / 2 : 0, stand ? depth / 2 + 0.01 : 0.01);
  g.add(screen);
  let cur = null;
  const set = (txt, col = color) => {
    const key = `${txt}|${col}`;
    if (key === cur) return;
    cur = key;
    const ctx = c.getContext('2d');
    const W = c.width, H = c.height;
    ctx.fillStyle = '#050506'; ctx.fillRect(0, 0, W, H);
    const { main, suffix } = parseTime(txt);
    const size = Math.min(H * 0.78, W / (main.length * 0.62 + (suffix ? 1.3 : 0.2)));
    ctx.font = FONT(800, size, '"DejaVu Sans Mono", "Courier New", monospace');
    ctx.textBaseline = 'middle';
    const mw = ctx.measureText(main).width;
    ctx.font = FONT(800, size * 0.36, 'Inter, Arial, sans-serif');
    const sw = suffix ? ctx.measureText(suffix).width + size * 0.12 : 0;
    const x0 = (W - mw - sw) / 2;
    // schwache "88:88"-Segmente im Hintergrund wie bei echten LED-Uhren
    ctx.font = FONT(800, size, '"DejaVu Sans Mono", "Courier New", monospace');
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fillText(main.replace(/\d/g, '8'), x0, H / 2);
    ctx.save();
    ctx.shadowColor = col; ctx.shadowBlur = size * 0.25;
    ctx.fillStyle = col;
    ctx.fillText(main, x0, H / 2);
    if (suffix) { ctx.font = FONT(800, size * 0.36); ctx.fillText(suffix, x0 + mw + size * 0.12, H / 2 - size * 0.2); }
    ctx.restore();
    tex.needsUpdate = true;
  };
  set(text);
  g.userData.clock = { set, kind: 'digital' };
  g.userData.keep = true;
  return g;
}

/** Analoges Zifferblatt (leuchtend), Vorderseite +z. userData.clock.set("11:59") stellt die Zeiger. */
export function analogClock({ radius = 4, glow = true } = {}) {
  const g = new THREE.Group();
  const face = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.3, 48),
    glow ? glowMat('#ffe7b0', 1.0) : mat('#fff7e6'));
  face.rotation.x = Math.PI / 2;
  g.add(face);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, radius * 0.07, 8, 48), mat('#2b2b33', { metalness: 0.6, roughness: 0.35 }));
  rim.position.z = 0.1;
  g.add(rim);
  const ink = mat('#1b1b22');
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const len = i % 3 === 0 ? radius * 0.2 : radius * 0.1;
    const tick = block(radius * 0.06, len, 0.08, null, { material: ink, r: 0 });
    tick.position.set(Math.sin(a) * radius * 0.82, Math.cos(a) * radius * 0.82, 0.2);
    tick.rotation.z = -a;
    g.add(tick);
  }
  const hand = (len, wdt) => {
    const p = new THREE.Group();
    const b = block(wdt, len, 0.08, null, { material: ink, r: 0 });
    b.position.y = len / 2 - len * 0.12;
    p.add(b);
    p.position.z = 0.26;
    g.add(p);
    return p;
  };
  const hour = hand(radius * 0.55, radius * 0.08);
  const minute = hand(radius * 0.82, radius * 0.05);
  minute.position.z = 0.3;
  const cap = cylinder(radius * 0.08, radius * 0.08, 0.2, '#1b1b22', { seg: 12 });
  cap.rotation.x = Math.PI / 2; cap.position.z = 0.34;
  g.add(cap);
  let cur = null;
  const set = (txt) => {
    if (txt === cur) return;
    cur = txt;
    const { h, m } = parseTime(txt);
    minute.rotation.z = -(m / 60) * Math.PI * 2;
    hour.rotation.z = -(((h % 12) + m / 60) / 12) * Math.PI * 2;
  };
  set('11:59');
  g.userData.clock = { set, kind: 'analog' };
  g.userData.keep = true;
  return g;
}

/** Alle Uhren einer Szene (Kulisse + Requisiten). */
function clocksOf(ctx) {
  const out = [...(ctx.set.clocks || [])];
  for (const o of ctx.extra || []) o.traverse((c) => { if (c.userData.clock) out.push(c.userData.clock); });
  return out;
}

/** Uhrzeit stellen: {text} ab t, oder {seq: [...], interval} als Abfolge (z. B. rückwärts zählen). */
export class ClockFx {
  constructor(e, ctx) {
    this.t0 = e.t;
    this.seq = e.seq || [e.text || '12:00 AM'];
    this.interval = e.interval || 0.6;
    this.color = e.color || null;
    this.clocks = clocksOf(ctx).filter((c) => !e.kind || c.kind === e.kind);
  }

  update(t) {
    if (t < this.t0) return;
    const i = Math.min(this.seq.length - 1, Math.floor((t - this.t0) / this.interval));
    for (const c of this.clocks) c.set(this.seq[i], this.color || undefined);
  }
}

// ---------------- Stadtkulisse hinter dem Fenster ----------------
function cityBackdrop(seed = 'night-city', day = false) {
  const r = rng(seed);
  return canvasTex(2048, 1024, (g, W, H) => {
    const sky = g.createLinearGradient(0, 0, 0, H);
    if (day) { sky.addColorStop(0, '#4aa3ff'); sky.addColorStop(1, '#d8efff'); } else { sky.addColorStop(0, '#03040c'); sky.addColorStop(0.55, '#0d1740'); sky.addColorStop(1, '#1f2f6b'); }
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    if (day) {
      g.fillStyle = '#fff6c9'; g.beginPath(); g.arc(W * 0.8, H * 0.18, 70, 0, Math.PI * 2); g.fill();
      for (const [base, shade] of [[H * 0.95, '#9fb7d6'], [H, '#7d93b5']]) { let x = -20; while (x < W) { const bw = r.range(90, 200), bh = r.range(0.15, 0.45) * H; g.fillStyle = shade; g.fillRect(x, base - bh, bw, bh); for (let wy = base - bh + 18; wy < base - 20; wy += 34) for (let wx = x + 14; wx < x + bw - 20; wx += 30) { g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(wx, wy, 14, 18); } x += bw + r.range(4, 22); } }
      return;
    }
    for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(255,255,255,${r.range(0.2, 0.8)})`; g.fillRect(r.range(0, W), r.range(0, H * 0.5), 2, 2); }
    // Mond
    g.save(); g.shadowColor = '#cfe0ff'; g.shadowBlur = 60; g.fillStyle = '#eef3ff';
    g.beginPath(); g.arc(W * 0.78, H * 0.2, 62, 0, Math.PI * 2); g.fill(); g.restore();
    // zwei Reihen Häuser mit beleuchteten Fenstern
    for (const [base, shade, hmin, hmax] of [[H * 0.95, '#121a3a', 0.25, 0.5], [H, '#0a0f24', 0.12, 0.34]]) {
      let x = -20;
      while (x < W) {
        const bw = r.range(90, 200), bh = r.range(hmin, hmax) * H;
        g.fillStyle = shade; g.fillRect(x, base - bh, bw, bh);
        for (let wy = base - bh + 18; wy < base - 20; wy += 34) {
          for (let wx = x + 14; wx < x + bw - 20; wx += 30) {
            if (r.chance(0.42)) { g.fillStyle = r.pick(['#ffd27a', '#ffe3a3', '#9fd3ff', '#ffb35c']); g.fillRect(wx, wy, 14, 18); }
          }
        }
        x += bw + r.range(4, 22);
      }
    }
    // Uhrturm in der Ferne mit leuchtendem Zifferblatt
    const tx = W * 0.3;
    g.fillStyle = '#0b1230'; g.fillRect(tx - 45, H * 0.28, 90, H * 0.72);
    g.beginPath(); g.moveTo(tx - 60, H * 0.28); g.lineTo(tx, H * 0.15); g.lineTo(tx + 60, H * 0.28); g.fill();
    g.save(); g.shadowColor = '#fff1c9'; g.shadowBlur = 40; g.fillStyle = '#fff1c9';
    g.beginPath(); g.arc(tx, H * 0.36, 30, 0, Math.PI * 2); g.fill(); g.restore();
    g.strokeStyle = '#1b1b22'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(tx, H * 0.36); g.lineTo(tx, H * 0.36 - 24); g.moveTo(tx, H * 0.36); g.lineTo(tx - 3, H * 0.36 - 16); g.stroke();
  });
}

// ---------------- Schlafzimmer ----------------
export function bedroom({ night = true } = {}) {
  const g = new THREE.Group();
  const W = 30, BACK = -11, H = 20;
  const wall = patternMat('plaster', '#2e3566', [4, 2]);
  g.add(floor(W, 40, patternMat('wood', '#8a5a3a', [6, 8]), { z: 9 }));
  // Rückwand mit Fensteröffnung (x -10.5..-1.5, y 5..12)
  const WX0 = -10.5, WX1 = -1.5, WY0 = 5, WY1 = 12;
  const wb = (x0, x1, y0, y1) => g.add(block(x1 - x0, y1 - y0, 1, null, { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: BACK - 0.5, r: 0, material: wall }));
  wb(-W / 2, WX0, 0, H); wb(WX1, W / 2, 0, H); wb(WX0, WX1, 0, WY0); wb(WX0, WX1, WY1, H);
  for (const s of [-1, 1]) g.add(block(1, H, 40, null, { x: s * (W / 2 + 0.5), y: H / 2, z: 9, r: 0, material: wall }));
  g.add(block(W, 0.8, 0.3, '#1c2147', { y: 0.4, z: BACK + 0.1, r: 0 }));
  // Fensterrahmen, Sprossen, Glas, Fensterbank, Vorhänge
  const frame = mat('#e8e4f0');
  const cx = (WX0 + WX1) / 2, cy = (WY0 + WY1) / 2;
  g.add(block(WX1 - WX0 + 0.6, 0.4, 0.6, null, { x: cx, y: WY0, z: BACK + 0.1, material: frame }));
  g.add(block(WX1 - WX0 + 1.2, 0.3, 1.4, null, { x: cx, y: WY0 - 0.05, z: BACK + 0.5, material: frame }));
  g.add(block(WX1 - WX0 + 0.6, 0.4, 0.6, null, { x: cx, y: WY1, z: BACK + 0.1, material: frame }));
  for (const x of [WX0, cx, WX1]) g.add(block(0.4, WY1 - WY0, 0.6, null, { x, y: cy, z: BACK + 0.1, material: frame }));
  g.add(block(WX1 - WX0, 0.25, 0.5, null, { x: cx, y: cy + 0.6, z: BACK + 0.1, material: frame }));
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(WX1 - WX0, WY1 - WY0), new THREE.MeshStandardMaterial({ color: '#9fc4ff', transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0.3 }));
  glass.position.set(cx, cy, BACK - 0.2);
  g.add(glass);
  const curtain = mat('#6a3d9a', { roughness: 0.95 });
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.add(block(0.9, 9.5, 0.5, null, { x: (s < 0 ? WX0 - 0.6 : WX1 + 0.6) + s * i * 0.75, y: 8.4, z: BACK + 0.6 + (i % 2) * 0.2, material: curtain }));
  g.add(block(WX1 - WX0 + 6, 0.25, 0.25, '#222', { x: cx, y: 13.3, z: BACK + 0.6 }));
  // Blick nach draußen: nahe Dächer + gemalte Skyline
  const outside = new THREE.Group();
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(150, 75), new THREE.MeshBasicMaterial({ map: cityBackdrop('night-city', !night), fog: false }));
  backdrop.position.set(-6, 14, -70);
  outside.add(backdrop);
  const r = rng('bedroom-roofs');
  for (let i = 0; i < 5; i++) {
    const bx = -22 + i * 8 + r.range(-1, 1), bh = r.range(3, 9), bz = -26 - r.range(0, 8);
    outside.add(block(7, bh, 6, '#141a38', { x: bx, y: bh / 2 - 1, z: bz, r: 0 }));
    for (let wy = 1; wy < bh - 2; wy += 2.2) for (const wx of [-2, 0, 2]) if (r.chance(0.5)) outside.add(block(0.9, 1.1, 0.1, null, { x: bx + wx, y: wy, z: bz + 3.05, r: 0, material: glowMat(r.pick(['#ffd27a', '#ffb35c', '#9fd3ff']), 1.2) }));
  }
  g.add(outside);
  // Bett (Kopfteil an der Wand), Nachttisch mit Digitaluhr
  const bed = P.bed({ color: '#5e548e' });
  bed.position.set(6, 0, BACK + 3.6);
  g.add(bed);
  g.add(block(2.6, 2.3, 2.2, '#5b3a26', { x: 10.6, y: 1.15, z: BACK + 1.6 }));
  g.add(block(2.3, 0.15, 0.1, '#3a2416', { x: 10.6, y: 1.6, z: BACK + 2.72 }));
  const clock = digitalClock({ w: 2.4, h: 1.0, text: '11:59 PM' });
  clock.position.set(10.6, 2.3, BACK + 1.6);
  clock.rotation.y = -0.25;
  g.add(clock);
  const clockLight = new THREE.PointLight('#ff2a2a', 6, 7, 1.6);
  clockLight.position.set(10.3, 3.2, BACK + 3.2);
  g.add(clockLight);
  // Schreibtisch mit Monitor und Lampe, Stuhl
  const desk = P.desk(); desk.position.set(-11, 0, BACK + 4.2); desk.rotation.y = Math.PI / 2; g.add(desk);
  g.add(block(0.3, 2.0, 3.2, '#111', { x: -12.2, y: 3.6, z: BACK + 4.2 }));
  g.add(block(0.05, 1.7, 2.9, null, { x: -12.03, y: 3.6, z: BACK + 4.2, r: 0, material: glowMat('#3a86ff', 0.9) }));
  const chair = P.chair({ color: '#c1121f' }); chair.position.set(-8.6, 0, BACK + 4.6); chair.rotation.y = -Math.PI / 2 + 0.4; g.add(chair);
  const lamp = new THREE.Group();
  lamp.add(cylinder(0.08, 0.08, 1.6, '#222', { y: 0.8 }));
  lamp.add(block(0.8, 0.5, 0.8, null, { y: 1.7, material: glowMat('#ffd27a', 1.3) }));
  lamp.position.set(-11.2, 2.3, BACK + 2.6);
  g.add(lamp);
  const deskLight = new THREE.PointLight('#ffb35c', 22, 16, 1.5);
  deskLight.position.set(-10.6, 5, BACK + 3.5);
  g.add(deskLight);
  // Poster, Regal, Teppich
  const poster = (text, x, y, w, h, bg, fg, ry = 0, z = BACK + 0.05) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: textTexture(text, { w: 512, h: Math.round(512 * h / w), bg, fg, font: 'bold 70px sans-serif' }), roughness: 0.9 }));
    m.position.set(x, y, z); m.rotation.y = ry;
    g.add(m);
  };
  poster('GALAXY\nRACERS', 2.2, 11, 3.6, 5, '#ff006e', '#fff3b0');
  poster('LEVEL\nUP!', 13, 11.5, 3, 4, '#3a86ff', '#ffffff');
  poster('NO\nSLEEP', -14.45, 10, 3.2, 4.2, '#ffbe0b', '#1b1b1b', Math.PI / 2, 0);
  const shelf = P.shelf({ seed: 'bedroom' }); shelf.position.set(14.3, 0, -1); shelf.rotation.y = -Math.PI / 2; g.add(shelf);
  g.add(floor(9, 6, mat('#3d348b', { roughness: 1 }), { x: 0, y: 0.03, z: -2 }));
  // Mondlicht durchs Fenster
  const moon = new THREE.DirectionalLight(night ? '#8fb0ff' : '#fff1d6', night ? 1.6 : 2.2);
  moon.position.set(-8, 16, -40);
  moon.target.position.set(0, 0, 0);
  g.add(moon, moon.target);
  mergeStatic(g);
  return {
    group: g, size: 22, interior: true, mood: night ? 'moon' : null, clocks: [clock.userData.clock],
    anchors: { window: [-6, 0, -6.4], bed: [6, 0.75, -3.6], desk: [-7.5, 0, -4], clock: [10.6, 3, BACK + 1.6] },
  };
}

// ---------------- Rathausplatz mit Uhrturm ----------------
export function townHallPlaza({ night = true } = {}) {
  const g = new THREE.Group();
  const r = rng('plaza');
  g.add(floor(700, 700, patternMat('grass', '#3f6f3a', [70, 70])));
  g.add(floor(80, 56, patternMat('slabs', '#9a958a', [10, 7]), { y: 0.02, z: -12 }));
  // Straße vorne quer
  g.add(floor(400, 11, patternMat('asphalt', '#3d4048', [40, 1]), { y: 0.03, z: 22 }));
  for (let x = -190; x < 190; x += 6) g.add(floor(2.6, 0.18, mat('#f5f5f5'), { x, y: 0.04, z: 22 }));
  g.add(block(400, 0.3, 0.6, '#b9b3a5', { y: 0.15, z: 16.3, r: 0 }));
  // Rathaus
  const stone = patternMat('plaster', '#e6dcc6', [6, 3]);
  const hall = new THREE.Group();
  hall.add(block(52, 18, 16, null, { y: 9, material: stone, r: 0 }));
  hall.add(block(54, 1.4, 18, '#cbbf9f', { y: 18.7, r: 0 }));
  for (let i = 0; i < 3; i++) hall.add(block(30 - i * 2, 0.6, 3 - i * 0.6, '#d8ccb0', { y: 0.3 + i * 0.6, z: 9.6 + (2 - i) * 0.6, r: 0 }));
  for (let x = -12; x <= 12; x += 4) hall.add(cylinder(0.85, 0.95, 15.5, '#f4efe4', { x, y: 7.75 + 1.8, z: 9.2 }));
  hall.add(block(28, 1.2, 3.2, '#e9e1cf', { y: 17.6, z: 9.2, r: 0 }));
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(15, 15, 2.6, 3, 1), stone);
  ped.rotation.set(Math.PI / 2, 0, Math.PI / 2); ped.scale.set(1, 1, 0.35); ped.position.set(0, 19.2, 9.4);
  hall.add(ped);
  hall.add(block(5, 8, 0.4, '#2a1a10', { y: 4, z: 8.2, r: 0 }));
  hall.add(block(5.6, 0.5, 0.5, '#c9a227', { y: 8.2, z: 8.3, r: 0 }));
  const winMat = (on) => (on ? glowMat('#ffcf7a', 1.05) : mat('#1a2140', { roughness: 0.2, metalness: 0.4 }));
  for (const s of [-1, 1]) for (let x = 16; x <= 24; x += 4) for (const y of [5, 12]) hall.add(block(2, 3.6, 0.3, null, { x: s * x, y, z: 8.05, r: 0, material: winMat(r.chance(0.3)) }));
  hall.add(new THREE.Mesh(new THREE.PlaneGeometry(9, 1.3), new THREE.MeshStandardMaterial({ map: textTexture('TOWN HALL', { w: 1024, h: 148, bg: '#e6dcc6', fg: '#3b2a1a', font: 'bold 104px serif' }) })).translateY(16.4).translateZ(10.85));
  // Uhrturm
  hall.add(block(13, 30, 13, null, { y: 33, material: stone, r: 0 }));
  hall.add(block(14.2, 1.2, 14.2, '#cbbf9f', { y: 48.4, r: 0 }));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) hall.add(block(2, 8, 2, null, { x: sx * 5.6, y: 53, z: sz * 5.6, material: stone, r: 0 }));
  hall.add(block(14.2, 1.2, 14.2, '#cbbf9f', { y: 57.4, r: 0 }));
  const bellLight = new THREE.PointLight('#ffd27a', 30, 16, 1.4); bellLight.position.set(0, 53, 0); hall.add(bellLight);
  hall.add(block(4, 4, 4, '#b08d2a', { y: 52.5, r: 0.8 }));
  const roof = new THREE.Mesh(new THREE.ConeGeometry(10.5, 14, 4), mat('#23395b'));
  roof.position.y = 65; roof.rotation.y = Math.PI / 4; hall.add(roof);
  hall.add(cylinder(0.15, 0.15, 5, '#222', { y: 74 }));
  hall.add(new THREE.Mesh(new THREE.SphereGeometry(0.6, 12, 8), glowMat('#ff2a2a', 3)).translateY(76.6));
  const tower = analogClock({ radius: 4.6 });
  tower.position.set(0, 40, 6.6);
  hall.add(tower);
  const faceLight = new THREE.PointLight('#ffd98a', 10, 18, 1.6); faceLight.position.set(0, 40, 14); hall.add(faceLight);
  hall.position.set(0, 0, -44);
  g.add(hall);
  // Häuser und Läden links und rechts
  for (const s of [-1, 1]) {
    let z = -26;
    for (let i = 0; i < 4; i++) {
      const b = (i + (s > 0 ? 1 : 0)) % 2 ? shopBuilding({ w: 12, floors: r.int(1, 3), seed: `plaza${s}${i}`, night }) : townHouse({ w: 12, seed: `plazah${s}${i}`, night });
      b.position.set(s * 36, 0, z + 6);
      b.rotation.y = -s * Math.PI / 2;
      g.add(b);
      z += 13;
    }
  }
  // Platz: Brunnen, Bänke, Bäume, Laternen
  const fountain = P.fountain(); fountain.position.set(0, 0, -16); fountain.scale.setScalar(1.2); g.add(fountain);
  for (const s of [-1, 1]) {
    for (const z of [-24, -8, 8]) { const l = P.lampPost({ night }); l.position.set(s * 14, 0, z); g.add(l); }
    for (const z of [-18, 0]) { const b = P.bench(); b.position.set(s * 18, 0, z); b.rotation.y = s * Math.PI / 2 * -1; g.add(b); }
    for (const z of [-28, -4, 12]) { const t = P.tree({ seed: `plazatree${s}${z}` }); t.position.set(s * 24, 0, z); g.add(t); }
  }
  // stehengelassene Autos auf der Straße
  for (const [x, z, col, ry] of [[-9, 20, '#457b9d', 0.15], [12, 23.5, '#e63946', Math.PI - 0.2]]) {
    const c = P.car({ color: col }); c.position.set(x, 0, z); c.rotation.y = ry; g.add(c);
  }
  mergeStatic(g);
  return { group: g, size: 46, fogSize: 48, clocks: [tower.userData.clock], anchors: { plaza: [0, 0, 2], steps: [0, 0, -30] } };
}

// ---------------- Bürgermeister-Büro mit Geheimtür ----------------
export function mayorOffice({ night = true } = {}) {
  const g = new THREE.Group();
  const W = 32, BACK = -10, H = 20;
  const panel = patternMat('wood', '#4a2e1c', [4, 2]);
  g.add(floor(W, 40, patternMat('carpet', '#5a1620', [3, 4]), { z: 10 }));
  // Rückwand mit Öffnung hinter dem Geheimregal (x 2..8, y 0..9)
  const DX0 = 2, DX1 = 8, DH = 9;
  const wb = (x0, x1, y0, y1) => g.add(block(x1 - x0, y1 - y0, 1, null, { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: BACK - 0.5, r: 0, material: panel }));
  wb(-W / 2, DX0, 0, H); wb(DX1, W / 2, 0, H); wb(DX0, DX1, DH, H);
  for (const s of [-1, 1]) g.add(block(1, H, 40, null, { x: s * (W / 2 + 0.5), y: H / 2, z: 10, r: 0, material: panel }));
  g.add(block(W, 1.2, 0.4, '#2e1a0f', { y: 0.6, z: BACK + 0.1, r: 0 }));
  g.add(block(W, 0.5, 0.4, '#c9a227', { y: 13, z: BACK + 0.1, r: 0 }));
  // Geheimgang: dunkler Schacht mit Treppe nach unten und kaltem Licht
  const shaft = new THREE.Group();
  shaft.add(block(7, 0.4, 10, '#15171c', { x: 5, y: -0.2, z: BACK - 5.5, r: 0 }));
  for (const s of [-1, 1]) shaft.add(block(0.5, 12, 12, '#1d2129', { x: 5 + s * 3.4, y: 3, z: BACK - 6, r: 0 }));
  shaft.add(block(7, 12, 0.5, '#1d2129', { x: 5, y: 3, z: BACK - 11.5, r: 0 }));
  for (let i = 0; i < 7; i++) shaft.add(block(5.6, 0.5, 1.2, '#2c3340', { x: 5, y: -0.6 - i * 0.7, z: BACK - 1.4 - i * 1.2, r: 0 }));
  for (const s of [-1, 1]) shaft.add(block(0.15, 0.15, 9, null, { x: 5 + s * 2.6, y: 1.2, z: BACK - 5, r: 0, material: glowMat('#38f6ff', 2.2) }));
  const shaftLight = new THREE.PointLight('#38f6ff', 60, 16, 1.4); shaftLight.position.set(5, 2, BACK - 4);
  shaft.add(shaftLight);
  g.add(shaft);
  // Regale an der Rückwand; das mittlere ist die Tür
  for (const x of [-12, 13]) { const s = P.shelf({ seed: `office${x}` }); s.position.set(x, 0, BACK + 1.1); s.scale.set(1, 1.25, 1); g.add(s); }
  const door = new THREE.Group();
  const ds = P.shelf({ seed: 'secret' }); ds.scale.set(1, 1.25, 1); door.add(ds);
  door.position.set(5, 0, BACK + 1.1);
  door.userData.keep = true;
  g.add(door);
  // Schreibtisch, Sessel, Namensschild, Flaggen, Porträt
  const desk = new THREE.Group();
  desk.add(block(8, 2.8, 3.4, '#5b3a26', { y: 1.4 }));
  desk.add(block(8.4, 0.3, 3.8, '#3a2416', { y: 2.95 }));
  desk.add(new THREE.Mesh(new THREE.PlaneGeometry(3, 0.7), new THREE.MeshStandardMaterial({ map: textTexture('MAYOR', { w: 512, h: 120, bg: '#c9a227', fg: '#2b1a0f', font: 'bold 96px serif' }) })).translateY(3.45).translateZ(1.2));
  desk.add(block(3.1, 0.75, 0.25, '#8a6a12', { y: 3.45, z: 1.05 }));
  desk.add(block(1.4, 0.2, 1, '#e8e4dc', { x: 2.4, y: 3.2, z: 0.3 }));
  desk.position.set(-7, 0, -3);
  g.add(desk);
  const throne = P.chair({ color: '#7a1020' }); throne.position.set(-7, 0, -6.4); throne.scale.set(1.3, 1.6, 1.3); g.add(throne);
  for (const [x, c] of [[-13.5, '#3a86ff'], [-0.5, '#d62828']]) { const f = P.flag({ color: c }); f.position.set(x, 0, BACK + 1.6); g.add(f); }
  const portrait = canvasTex(512, 640, (c, w, h) => {
    c.fillStyle = '#2b1f3a'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#f1c27d'; c.fillRect(146, 190, 220, 220);
    c.fillStyle = '#111'; c.fillRect(176, 90, 160, 110); c.fillRect(130, 186, 252, 18);
    c.fillStyle = '#b91c1c'; c.fillRect(176, 172, 160, 16);
    c.fillStyle = '#1b1b1b'; c.fillRect(196, 270, 30, 36); c.fillRect(286, 270, 30, 36);
    c.lineWidth = 12; c.strokeStyle = '#1b1b1b'; c.beginPath(); c.arc(256, 330, 50, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
    c.fillStyle = '#1d1d2b'; c.fillRect(96, 420, 320, 220);
    c.fillStyle = '#b91c1c'; c.fillRect(240, 420, 32, 140);
    c.strokeStyle = '#c9a227'; c.lineWidth = 26; c.strokeRect(13, 13, w - 26, h - 26);
  });
  const pm = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 5.5), new THREE.MeshStandardMaterial({ map: portrait, roughness: 0.6 }));
  pm.position.set(-7, 10, BACK + 0.06);
  g.add(pm);
  // Fenster links mit Mondlicht-Kegel durch die Jalousie
  g.add(block(0.3, 8, 7, null, { x: -W / 2 + 0.1, y: 9, z: 0, r: 0, material: glowMat('#3d5aa8', 0.8) }));
  for (let y = 5.5; y < 13; y += 0.9) g.add(block(0.4, 0.25, 7.2, '#bfc6d6', { x: -W / 2 + 0.35, y, z: 0, r: 0 }));
  const beam = new THREE.Mesh(new THREE.BoxGeometry(20, 7, 6), new THREE.MeshBasicMaterial({ color: '#6f8fff', transparent: true, opacity: 0.06, depthWrite: false, blending: THREE.AdditiveBlending }));
  beam.position.set(-6, 5, 0); beam.rotation.z = -0.35;
  g.add(beam);
  const moon = new THREE.DirectionalLight('#7f9cff', 1.4); moon.position.set(-30, 18, 4); moon.target.position.set(0, 0, 0); g.add(moon, moon.target);
  const lampL = new THREE.PointLight('#ffb35c', 8, 10, 1.6); lampL.position.set(-9.5, 4.5, -2.5); g.add(lampL);
  g.add(block(0.6, 0.9, 0.6, null, { x: -9.6, y: 3.5, z: -2.6, material: glowMat('#ffd27a', 1.2) }));
  mergeStatic(g);
  return { group: g, size: 24, interior: true, mood: 'dark', door, anchors: { center: [3, 0, 1.5], door: [5, 0, -6.5], desk: [-7, 0, 0.6] } };
}

/** Geheimregal gleitet zur Seite (Staub, Rumpeln). {duration, dx} */
export class SecretDoor {
  constructor(e, ctx) {
    this.door = ctx.set.door;
    this.t0 = e.t; this.dur = e.duration || 1.4; this.dx = e.dx ?? 6.2;
    this.x0 = this.door ? this.door.position.x : 0;
  }

  update(t) {
    if (!this.door) return;
    const k = easeInOut(clamp((t - this.t0) / this.dur));
    this.door.position.x = this.x0 + this.dx * k + (k > 0 && k < 1 ? Math.sin(t * 60) * 0.03 : 0);
  }
}

// ---------------- Unterirdisches Labor ----------------
function screenTexture(state) {
  return canvasTex(1024, 440, (g, W, H) => {
    g.fillStyle = '#04070d'; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(56,246,255,0.08)'; g.lineWidth = 2;
    for (let y = 0; y < H; y += 6) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    const on = state !== 'offline';
    g.strokeStyle = on ? '#38f6ff' : '#3dff7a'; g.lineWidth = 8; g.strokeRect(14, 14, W - 28, H - 28);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#d8faff'; g.font = FONT(900, 74); g.fillText('TIME CONTROL SYSTEM', W / 2, 130);
    g.save();
    g.shadowColor = on ? '#ff2a2a' : '#3dff7a'; g.shadowBlur = 30;
    g.fillStyle = on ? '#ff3b3b' : '#3dff7a'; g.font = FONT(900, 130);
    g.fillText(on ? '● ACTIVE' : 'OFFLINE', W / 2, 290);
    g.restore();
    g.fillStyle = 'rgba(216,250,255,0.6)'; g.font = FONT(700, 34);
    g.fillText(on ? 'TOWN FROZEN  ·  00:00:00' : 'TOWN RELEASED', W / 2, 390);
  });
}

function stripes() {
  return canvasTex(256, 256, (g, W) => {
    g.fillStyle = '#ffcc00'; g.fillRect(0, 0, W, W);
    g.fillStyle = '#111'; for (let i = -W; i < W * 2; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 32, 0); g.lineTo(i + 32 - W, W); g.lineTo(i - W, W); g.fill(); }
  });
}

export function secretLab() {
  const g = new THREE.Group();
  const r = rng('lab');
  const H = 28, GZ = -14, EYE_X = 1.5;
  const metal = patternMat('slabs', '#2a2f38', [30, 22], { roughness: 0.55, metalness: 0.5 });
  g.add(floor(140, 90, metal, { x: 10, z: 0 }));
  const concrete = patternMat('plaster', '#262b36', [10, 4]);
  // Wände + Decke
  g.add(block(140, H, 1, null, { x: 10, y: H / 2, z: -48, r: 0, material: concrete }));
  for (const x of [-40, 60]) g.add(block(1, H, 90, null, { x, y: H / 2, z: 0, r: 0, material: concrete }));
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(140, 90), mat('#151821'));
  ceil.rotation.x = Math.PI / 2; ceil.position.set(10, H, 0); g.add(ceil);
  for (let x = -36; x < 60; x += 12) g.add(block(1.2, 1.6, 90, '#1d222c', { x, y: H - 0.8, z: 0, r: 0 }));
  for (let x = -30; x < 56; x += 12) for (const z of [-4, 14]) {
    g.add(block(5, 0.3, 1, null, { x, y: H - 1.8, z, r: 0, material: glowMat('#bfe9ff', 1.6) }));
  }
  // Wand oberhalb der Glasscheibe + Pfeiler
  g.add(block(52, H - 18, 1.4, null, { x: -6, y: 18 + (H - 18) / 2, z: GZ, r: 0, material: concrete }));
  g.add(block(52, 1.4, 2.4, '#3a404c', { x: -6, y: 18, z: GZ, r: 0 }));
  g.add(block(52, 1.2, 2.4, '#3a404c', { x: -6, y: 0.6, z: GZ, r: 0 }));
  for (let x = -32; x <= 20; x += 8.67) g.add(block(1.2, 18, 2.2, '#3a404c', { x, y: 9, z: GZ, r: 0 }));
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(52, 17), new THREE.MeshStandardMaterial({ color: '#8fe3ff', transparent: true, opacity: 0.14, roughness: 0.05, metalness: 0.4, depthWrite: false }));
  glass.position.set(-6, 9.5, GZ + 0.2);
  g.add(glass);
  for (let i = 0; i < 9; i++) { // Spiegelungsstreifen auf dem Glas
    const s = new THREE.Mesh(new THREE.PlaneGeometry(r.range(0.3, 1.2), 17), new THREE.MeshBasicMaterial({ color: '#bff4ff', transparent: true, opacity: 0.05, depthWrite: false }));
    s.position.set(r.range(-30, 18), 9.5, GZ + 0.25); s.rotation.z = 0.35;
    g.add(s);
  }
  // Kammer hinter dem Glas: Stufen, kaltes Licht, Nebelschwaden
  const chamber = new THREE.Group();
  for (let k = 0; k < 4; k++) chamber.add(block(52, 0.6 + k * 1.6, 4.6, '#20303e', { x: -6, y: (0.6 + k * 1.6) / 2, z: GZ - 3.3 - k * 4.6, r: 0 }));
  chamber.add(block(52, 18, 1, '#16202b', { x: -6, y: 9, z: GZ - 22, r: 0 }));
  for (const x of [-26, -6, 14]) { const l = new THREE.PointLight('#7fe7ff', 80, 26, 1.3); l.position.set(x, 13, GZ - 8); chamber.add(l); }
  for (let x = -30; x < 20; x += 6) chamber.add(block(4, 0.25, 0.6, null, { x, y: 17.4, z: GZ - 3, r: 0, material: glowMat('#7fe7ff', 2) }));
  g.add(chamber);
  // eingefrorene Bürger (echte Figuren vorne, Silhouetten dahinter → "Hunderte")
  const citizens = new THREE.Group();
  const SHIRTS = ['#e63946', '#457b9d', '#2a9d8f', '#f4a261', '#9b5de5', '#00bbf9', '#f15bb5', '#43aa8b', '#ffbe0b', '#fb5607'];
  let eyeCitizen = null;
  for (let k = 0; k < 2; k++) {
    for (let x = -29; x <= 17; x += 3.3) {
      const xx = x + r.range(-0.5, 0.5) + (k ? 1.6 : 0);
      if (xx > 18 || (k === 0 && Math.abs(xx - EYE_X) < 2.2)) continue;
      const kid = r.chance(0.2);
      const c = new Character(`frozen-${k}-${x}`, { role: kid ? 'kid' : 'adult', look: { shirt: r.pick(SHIRTS), face: 'stare', accessory: r.pick([null, null, 'cap', 'glasses', 'bow']) } });
      c.root.position.set(xx, 0.6 + k * 1.6, GZ - 3.3 - k * 4.6);
      c.root.rotation.y = r.range(-0.15, 0.15);
      c.noBlink = true;
      c.pose('stare', r.range(0, 3));
      citizens.add(c.root);
    }
  }
  // die Bürgerin, deren Augen sich bewegen (feste Position für die Kamerafahrt)
  eyeCitizen = new Character('frozen-eyes', { role: 'adult', look: { shirt: '#2a9d8f', face: 'stare', hair_style: 'long', hair: '#7b4b2a', skin: '#f1c27d' } });
  eyeCitizen.root.position.set(EYE_X, 0.6, GZ - 3.3);
  eyeCitizen.noBlink = true;
  eyeCitizen.pose('stare', 0);
  citizens.add(eyeCitizen.root);
  const N = 260;
  const bodyGeo = new THREE.BoxGeometry(1.9, 3.6, 1.1);
  const headGeo = new THREE.BoxGeometry(1.3, 1.3, 1.3);
  const sil = new THREE.InstancedMesh(bodyGeo, mat('#3f6f8a', { roughness: 0.8 }), N);
  const heads = new THREE.InstancedMesh(headGeo, mat('#7fa9bd', { roughness: 0.8 }), N);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < N; i++) {
    const row = 2 + Math.floor(i / 26);
    const x = -30 + (i % 26) * 1.85 + r.range(-0.3, 0.3);
    const y = row < 4 ? 0.6 + row * 1.6 : 5.4;
    const z = GZ - 3.3 - Math.min(row, 3) * 4.6 - Math.max(0, row - 3) * 1.6 + r.range(-0.6, 0.6);
    if (z < GZ - 21) continue;
    m4.makeTranslation(x, y + 2.2, z); sil.setMatrixAt(i, m4);
    m4.makeTranslation(x, y + 4.7, z); heads.setMatrixAt(i, m4);
  }
  citizens.add(sil, heads);
  citizens.userData.keep = true;
  g.add(citizens);
  const frost = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 600 * 3 }, (_, i) => (i % 3 === 0 ? r.range(-32, 20) : i % 3 === 1 ? r.range(0, 17) : r.range(GZ - 20, GZ - 1))), 3)),
    new THREE.PointsMaterial({ color: '#cff6ff', size: 0.18, transparent: true, opacity: 0.7, depthWrite: false }));
  g.add(frost);
  // Die Maschine (rechts): Sockel, Kern mit Leuchtringen, Zahnrad-Uhr, Kabel zur Decke, Bildschirm, Hebel
  const MX = 40, MZ = -22;
  const machine = new THREE.Group();
  machine.add(block(22, 1.6, 16, '#2b313c', { x: MX, y: 0.8, z: MZ, r: 0 }));
  const core = cylinder(5, 5.6, 20, null, { x: MX, y: 11.6, z: MZ, seg: 24, material: mat('#3b4250', { metalness: 0.7, roughness: 0.35 }) });
  machine.add(core);
  const rings = [];
  for (let i = 0; i < 4; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(6.1, 0.35, 8, 40), glowMat('#38f6ff', 2.2));
    ring.rotation.x = Math.PI / 2; ring.position.set(MX, 5 + i * 4.4, MZ); ring.userData.keep = true;
    machine.add(ring); rings.push(ring);
  }
  for (let i = 0; i < 6; i++) { // dicke Kabel zur Decke ("zum Uhrturm")
    const a = (i / 6) * Math.PI * 2;
    const cbl = cylinder(0.55, 0.55, H - 21, '#111318', { x: MX + Math.cos(a) * 3.2, y: 21.6 + (H - 21.6) / 2, z: MZ + Math.sin(a) * 3.2, seg: 10 });
    machine.add(cbl);
  }
  for (const z of [MZ - 4, MZ, MZ + 4]) machine.add(block(1.2, 1.2, 1.2, null, { x: MX - 4 - (z - MZ), y: H - 0.6, z, r: 0, material: glowMat('#38f6ff', 1.5) }));
  const gear = analogClock({ radius: 3.6 });
  gear.position.set(MX, 13, MZ + 5.75);
  machine.add(gear);
  const screenMats = { active: new THREE.MeshBasicMaterial({ map: screenTexture('active'), toneMapped: false }), offline: new THREE.MeshBasicMaterial({ map: screenTexture('offline'), toneMapped: false }) };
  for (const m of Object.values(screenMats)) m.color.setScalar(1.5);
  machine.add(block(15, 7.4, 1, '#1b1f27', { x: MX - 12, y: 9, z: -12.4, r: 0 }));
  machine.add(block(1, 9, 1, '#1b1f27', { x: MX - 12, y: 4.5, z: -12.6, r: 0 }));
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(14, 6.2), screenMats.active);
  screen.position.set(MX - 12, 9, -11.88);
  screen.userData.keep = true;
  machine.add(screen);
  const screenLight = new THREE.PointLight('#ff3b3b', 25, 16, 1.4); screenLight.position.set(MX - 12, 8, -8); machine.add(screenLight);
  const coreLight = new THREE.PointLight('#38f6ff', 90, 34, 1.3); coreLight.position.set(MX - 6, 10, MZ + 8); machine.add(coreLight);
  // Hebel-Konsole (gelb-schwarz)
  const LX = 30, LZ = -7.4;
  const stripeMat = new THREE.MeshStandardMaterial({ map: stripes(), roughness: 0.7 });
  machine.add(block(3.4, 3.4, 2.4, null, { x: LX, y: 1.7, z: LZ, r: 0.06, material: stripeMat }));
  machine.add(block(3.8, 0.4, 2.8, '#2b313c', { x: LX, y: 3.5, z: LZ, r: 0.06 }));
  const lever = new THREE.Group();
  lever.position.set(LX, 3.7, LZ);
  lever.add(cylinder(0.18, 0.18, 3.4, '#9aa3ab', { y: 1.7, seg: 10 }));
  lever.add(new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 10), mat('#e01e37', { roughness: 0.3 })).translateY(3.5));
  lever.userData.keep = true;
  machine.add(lever);
  const leverLamp = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 8), glowMat('#ff2a2a', 3));
  leverLamp.position.set(LX + 1.2, 4.0, LZ + 1.0); leverLamp.userData.keep = true;
  machine.add(leverLamp);
  machine.add(new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.1), new THREE.MeshStandardMaterial({ map: textTexture('DO NOT PULL', { w: 512, h: 120, bg: '#e01e37', fg: '#ffffff', font: 'bold 84px sans-serif' }) })).translateX(LX).translateY(1.6).translateZ(LZ + 1.22));
  g.add(machine);
  // Wanduhr über der Glasscheibe
  const wallClock = digitalClock({ w: 6, h: 2.2, text: '12:00 AM', depth: 0.6 });
  wallClock.position.set(-6, 21, GZ + 0.8);
  g.add(wallClock);
  const wallClockLight = new THREE.PointLight('#ff2a2a', 25, 14, 1.5); wallClockLight.position.set(-6, 21.5, GZ + 4); g.add(wallClockLight);
  // Warnleuchten
  const beacons = [];
  for (const x of [-38, 58]) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.7, 12, 8), glowMat('#ff2a2a', 3));
    b.position.set(x + (x < 0 ? 1 : -1), 16, -20); b.userData.keep = true; g.add(b);
    const l = new THREE.PointLight('#ff2a2a', 30, 30, 1.5); l.position.copy(b.position).add(new THREE.Vector3(x < 0 ? 2 : -2, 0, 0)); g.add(l);
    beacons.push([b, l]);
  }
  mergeStatic(g);

  const lab = { empty: 0, eyes: false, offline: false, lever: 0 };
  const eyeFace = (side) => { if (!eyeCitizen) return; eyeCitizen.setFace(side, 0); };
  return {
    group: g, size: 46, interior: true, mood: 'dark', fog: ['#060a14', 45, 140], lab,
    clocks: [wallClock.userData.clock, gear.userData.clock],
    anchors: {
      center: [-4, 0, -4], glass: [-4, 0, -6.5], mayor: [-4, 0, -10.2], lever: [LX, 0, LZ + 2.6], machine: [MX - 12, 0, -4],
      citizen: eyeCitizen ? [eyeCitizen.root.position.x, 0, eyeCitizen.root.position.z] : [1.5, 0, GZ - 3.3],
    },
    eyeCitizen,
    update: (t) => {
      // Zustand aus den Effekten dieser Szene übernehmen, dann zurücksetzen (geteilte Kulisse)
      const off = lab.offline;
      for (const ring of rings) { ring.material.color.set('#38f6ff').multiplyScalar(off ? 0.25 : 1.6 + Math.sin(t * 6) * 0.6); }
      rings.forEach((ring, i) => { ring.rotation.z = t * (i % 2 ? -0.8 : 1.1) * (off ? 0.1 : 1); });
      coreLight.intensity = off ? 15 : 90 + Math.sin(t * 6) * 25;
      screen.material = off ? screenMats.offline : screenMats.active;
      screenLight.color.set(off ? '#3dff7a' : '#ff3b3b');
      gear.rotation.z = off ? 0 : -t * 0.6;
      lever.rotation.x = lerp(-0.55, 0.95, lab.lever);
      for (const [b, l] of beacons) { const on = !off && Math.sin(t * 7) > 0; b.visible = on; l.intensity = on ? 30 : 0; }
      citizens.visible = lab.empty < 1;
      if (lab.empty > 0 && lab.empty < 1) citizens.position.y = -lab.empty * 0.4; else citizens.position.y = 0;
      if (eyeCitizen) {
        const k = lab.eyes;
        eyeFace(k === false ? 'stare' : k);
      }
      frost.rotation.y = Math.sin(t * 0.1) * 0.01;
      frost.position.y = -((t * 0.25) % 1);
      lab.empty = 0; lab.eyes = false; lab.offline = false; lab.lever = 0;
    },
  };
}

/** Labor-Zustand: {eyes: 'look_left'|..., empty: true, offline: true, lever: true, duration} */
export class LabFx {
  constructor(e, ctx) {
    this.lab = ctx.set.lab; this.e = e; this.t0 = e.t; this.dur = e.duration || 0.6;
  }

  update(t) {
    if (!this.lab || t < this.t0) return;
    const e = this.e, u = t - this.t0;
    if (e.eyes) {
      const seq = Array.isArray(e.eyes) ? e.eyes : [e.eyes];
      this.lab.eyes = seq[Math.min(seq.length - 1, Math.floor(u / (e.interval || 0.7)))];
    }
    if (e.empty) this.lab.empty = Math.max(this.lab.empty, clamp(u / 0.25) || 0.001);
    if (e.offline) this.lab.offline = true;
    if (e.lever) this.lab.lever = Math.max(this.lab.lever, easeOut(clamp(u / this.dur)));
    if (e.empty_before) this.lab.empty = 1;
  }
}

// ---------------- Stadt-Effekte ----------------
/** Straße leer: Passanten weg, Verkehr bleibt stehen. {at} – gilt ab t (in jeder späteren Szene wieder mit at: 0) */
export class EmptyTown {
  constructor(e, ctx) { this.street = ctx.set.street; this.t0 = e.t; }
  update(t) {
    if (!this.street || t < this.t0) return;
    this.street.emptyAt = Math.min(this.street.emptyAt ?? Infinity, this.t0);
  }
}

/** Alle Figuren der Menge verschwinden schlagartig (leicht versetzt), mit kurzem Leuchten. {at, spread} */
export class VanishAll {
  constructor(e, ctx) {
    this.t0 = e.t;
    const r = rng(`vanishall${e.t}`);
    const spread = e.spread ?? 0.12;
    this.list = (ctx.crowd || []).map((a) => ({ a, d: r.range(0, spread), s0: null }));
    if (e.targets) for (const id of e.targets) { const a = ctx.actor(id); if (a) this.list.push({ a, d: r.range(0, spread), s0: null }); }
    const geo = new THREE.BoxGeometry(0.35, 0.35, 0.35);
    this.sparks = new THREE.InstancedMesh(geo, glowMat('#bfe9ff', 2.5, { transparent: true }), this.list.length * 6 || 1);
    this.sparks.frustumCulled = false;
    this.sparks.visible = false;
    ctx.scene.add(this.sparks);
    this.dirs = Array.from({ length: this.list.length * 6 }, () => new THREE.Vector3(r.range(-1, 1), r.range(0.3, 1.6), r.range(-1, 1)));
  }

  update(t) {
    const m4 = new THREE.Matrix4();
    let any = false;
    this.list.forEach((it, i) => {
      const root = it.a.c.root;
      if (!it.s0) it.s0 = root.scale.clone();
      const u = t - this.t0 - it.d;
      if (u < 0) { root.visible = true; root.scale.copy(it.s0); return; }
      const k = clamp(u / 0.12);
      root.scale.set(it.s0.x * (1 - k * 0.6), it.s0.y * (1 + k * 0.5), it.s0.z * (1 - k * 0.6));
      root.visible = k < 1;
      const q = clamp(u / 0.7);
      if (q < 1) {
        any = true;
        for (let j = 0; j < 6; j++) {
          const d = this.dirs[i * 6 + j];
          const s = (1 - q) * 1.2;
          m4.makeScale(s, s, s).setPosition(root.position.x + d.x * q * 2.2, root.position.y + 2 + d.y * q * 2.5, root.position.z + d.z * q * 2.2);
          this.sparks.setMatrixAt(i * 6 + j, m4);
        }
      } else for (let j = 0; j < 6; j++) { m4.makeScale(0, 0, 0); this.sparks.setMatrixAt(i * 6 + j, m4); }
    });
    this.sparks.visible = any;
    this.sparks.instanceMatrix.needsUpdate = true;
  }
}

/** Flackerndes Licht: Lampen der Szene setzen kurz aus. {duration, strength} */
export class Flicker {
  constructor(e, ctx) {
    this.t0 = e.t; this.dur = e.duration || 3; this.strength = e.strength ?? 1;
    this.lights = [];
    this.mats = new Set();
    const root = ctx.set.group;
    const scan = (o) => o.traverse((c) => {
      if (c.isPointLight || c.isSpotLight) {
        c.userData.baseI ??= c.intensity;
        this.lights.push(c);
      }
    });
    scan(root);
    for (const p of ctx.extra || []) scan(p);
    // Leuchtköpfe der Laternen (gleiches Material wie ihre Lampe)
    root.traverse((c) => { if (c.isMesh && c.material && c.material.emissive && c.material.emissiveIntensity > 1.2) { c.material.userData.baseE ??= c.material.emissiveIntensity; this.mats.add(c.material); } });
    this.env = ctx.env;
    if (this.env) for (const l of [this.env.hemi, this.env.sun, this.env.fill]) if (l) l.userData.baseI ??= l.intensity;
    this.seed = Math.floor(e.t * 100);
  }

  factor(t, i) {
    const slot = Math.floor(t * 18);
    const r = rng(`fl${this.seed}:${i}:${slot}`);
    const burst = rng(`flb${this.seed}:${i}:${Math.floor(t * 2.5)}`).chance(0.45);
    if (!burst) return 1;
    return r.chance(0.5) ? r.range(0.02, 0.25) : r.range(0.6, 1.0);
  }

  update(t) {
    const on = t >= this.t0 && t < this.t0 + this.dur;
    this.lights.forEach((l, i) => { l.intensity = l.userData.baseI * (on ? lerp(1, this.factor(t, i % 5), this.strength) : 1); });
    const g = on ? lerp(1, this.factor(t, 99), this.strength) : 1;
    for (const m of this.mats) m.emissiveIntensity = m.userData.baseE * g;
    if (this.env) for (const l of [this.env.hemi, this.env.sun, this.env.fill]) if (l) l.intensity = l.userData.baseI * (on ? lerp(1, 0.55 + 0.45 * g, this.strength) : 1);
  }
}

// ---------------- Figuren-Effekte ----------------
/** Rot glühende Augen: zwei leuchtende Schlitze + rotes Licht am Gesicht. {target, color} */
export class GlowEyes {
  constructor(e, ctx) {
    this.a = ctx.actor(e.target);
    this.t0 = e.t; this.fade = e.fade ?? 0.35;
    if (!this.a) return;
    const color = e.color || '#ff1a1a';
    this.mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
    this.mat.color.multiplyScalar(1.6);
    this.haloMat = this.mat.clone();
    this.haloMat.color.set(color).multiplyScalar(0.8);
    this.group = new THREE.Group();
    for (const s of [-1, 1]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.17), this.mat);
      m.position.set(s * 0.2, 0.1, 0.7);
      m.rotation.z = s * 0.18;
      this.group.add(m);
      const halo = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.34), this.haloMat);
      halo.position.set(s * 0.2, 0.1, 0.69);
      halo.scale.setScalar(1);
      halo.userData.halo = true;
      this.group.add(halo);
    }
    this.light = new THREE.PointLight(color, 0, 6, 1.6);
    this.light.position.set(0, 0.3, 2.2);
    this.group.add(this.light);
    this.group.visible = false;
    this.a.c.head.add(this.group);
  }

  update(t) {
    if (!this.a) return;
    const k = clamp((t - this.t0) / this.fade);
    this.group.visible = k > 0;
    const pulse = 0.85 + Math.sin(t * 7) * 0.15;
    this.mat.opacity = 0.8 * k * pulse;
    this.haloMat.opacity = 0.3 * k * pulse;
    this.light.intensity = 2.5 * k * pulse;
  }
}

/** Figur dreht sich (z. B. langsam um). {target, to_deg, duration} */
export class Turn {
  constructor(e, ctx) {
    this.a = ctx.actor(e.target);
    this.t0 = e.t; this.dur = e.duration || 0.8;
    this.to = ((e.to_deg ?? 180) * Math.PI) / 180;
  }

  update(t) {
    if (!this.a || t < this.t0) return;
    const k = easeInOut(clamp((t - this.t0) / this.dur));
    this.a.c.root.rotation.y = lerp(this.a.facing, this.to, k);
  }
}

// ---------------- Bild-Overlays ----------------
function overlay(camera, canvas, order = 112) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = SRGB;
  const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m);
  mesh.renderOrder = order;
  mesh.frustumCulled = false;
  mesh.userData.screenFx = true;
  mesh.visible = false;
  camera.add(mesh);
  return { mesh, tex, mat: m };
}
const frame = (camera) => { const h = 2 * Math.tan((camera.fov * Math.PI) / 360); return { w: h * camera.aspect, h }; };

/** Fensterrahmen vor der Kamera: "Max schaut aus dem Fenster". {duration} */
export class WindowFrame {
  constructor(e, ctx) {
    this.t0 = e.t; this.dur = e.duration || 4; this.camera = ctx.camera; this.screenFx = true;
    const c = document.createElement('canvas');
    c.width = 540; c.height = 960;
    const g = c.getContext('2d');
    const wood = '#7c7896', shade = '#3f3b58';
    const B = 56, M = 22;
    g.fillStyle = '#1c2147'; // Wand ums Fenster
    g.fillRect(0, 0, 540, 70); g.fillRect(0, 890, 540, 70); g.fillRect(0, 0, 30, 960); g.fillRect(510, 0, 30, 960);
    g.fillStyle = wood;
    g.fillRect(30, 70, 480, B); g.fillRect(30, 834, 480, B); g.fillRect(30, 70, B, 820); g.fillRect(510 - B, 70, B, 820);
    g.fillRect(270 - M / 2, 70, M, 820); g.fillRect(30, 430, 480, M);
    g.fillStyle = shade; g.fillRect(30 + B, 70 + B, 480 - 2 * B, 6); g.fillRect(30 + B, 70 + B, 6, 764 - B);
    g.fillStyle = 'rgba(200,225,255,0.07)';
    for (const [x, w] of [[120, 26], [170, 10], [350, 34], [400, 12]]) { g.beginPath(); g.moveTo(x, 126); g.lineTo(x + w, 126); g.lineTo(x + w - 120, 834); g.lineTo(x - 120, 834); g.fill(); }
    const vg = g.createRadialGradient(270, 480, 200, 270, 480, 620);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,10,0.55)');
    g.fillStyle = vg; g.fillRect(0, 0, 540, 960);
    this.o = overlay(ctx.camera, c, 110);
    this.o.mat.color.setScalar(0.8);
  }

  update(t) {
    const on = t >= this.t0 && t < this.t0 + this.dur;
    this.o.mesh.visible = on;
    if (!on) return;
    const { w, h } = frame(this.camera);
    this.o.mesh.scale.set(w * 1.02, h * 1.02, 1);
    this.o.mesh.position.set(0, 0, -1);
  }
}

function phoneCanvas(mode, title, text) {
  const W = 520, H = 1080;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#0b0b0f'; rr(g, 0, 0, W, H, 70); g.fill();
  g.fillStyle = '#2a2a33'; rr(g, 6, 6, W - 12, H - 12, 64); g.fill();
  const S = 22;
  g.save(); rr(g, S, S, W - 2 * S, H - 2 * S, 52); g.clip();
  const bg = g.createLinearGradient(0, 0, 0, H);
  if (mode === 'alert') { bg.addColorStop(0, '#3a0006'); bg.addColorStop(1, '#120003'); }
  else if (mode === 'call') { bg.addColorStop(0, '#0d1a2e'); bg.addColorStop(1, '#03060c'); }
  else { bg.addColorStop(0, '#141a33'); bg.addColorStop(1, '#05060c'); }
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#ffffff';
  if (mode === 'message') {
    g.font = FONT(300, 150); g.fillText('12:00', W / 2, 220);
    g.font = FONT(600, 30); g.fillStyle = 'rgba(255,255,255,0.75)'; g.fillText('Midnight', W / 2, 315);
    g.fillStyle = 'rgba(240,240,245,0.95)'; rr(g, 40, 420, W - 80, 250, 30); g.fill();
    g.fillStyle = '#e01e37'; rr(g, 64, 446, 56, 56, 14); g.fill();
    g.fillStyle = '#fff'; g.font = FONT(900, 36); g.fillText('!', 92, 476);
    g.textAlign = 'left'; g.fillStyle = '#555'; g.font = FONT(700, 26); g.fillText(title || 'UNKNOWN · now', 136, 474);
    g.fillStyle = '#d00000'; g.font = FONT(900, 46);
    const words = (text || "DON'T TRUST THE CLOCK.").split(' ');
    let line = '', y = 560;
    for (const wd of words) { const tt = line ? `${line} ${wd}` : wd; if (g.measureText(tt).width > W - 120) { g.fillText(line, 64, y); line = wd; y += 56; } else line = tt; }
    g.fillText(line, 64, y);
    // Sprünge im Glas
    g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 2.5;
    const r = rng('crack');
    for (let i = 0; i < 9; i++) { g.beginPath(); let x = 380, yy = 860; g.moveTo(x, yy); for (let k = 0; k < 5; k++) { x += r.range(-70, 70); yy += r.range(-90, 40); g.lineTo(x, yy); } g.stroke(); }
  } else if (mode === 'call') {
    g.font = FONT(600, 34); g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillText('incoming call', W / 2, 190);
    g.font = FONT(800, 58); g.fillStyle = '#ffffff'; g.fillText(title || 'UNKNOWN', W / 2, 260);
    g.fillStyle = '#2b3550'; g.beginPath(); g.arc(W / 2, 470, 110, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#8b97b8'; g.font = FONT(900, 130); g.fillText('?', W / 2, 475);
    g.font = FONT(700, 30); g.fillStyle = '#ff4d5e'; g.fillText(text || '', W / 2, 640);
    for (const [x, col] of [[W * 0.28, '#e01e37'], [W * 0.72, '#25c26e']]) { g.fillStyle = col; g.beginPath(); g.arc(x, 880, 62, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#fff'; g.font = FONT(900, 56); g.fillText('✕', W * 0.28, 882); g.fillText('✓', W * 0.72, 882);
  } else { // alert
    g.fillStyle = '#ff2a2a'; g.font = FONT(900, 120); g.fillText('⚠', W / 2, 250);
    g.font = FONT(900, 52); g.fillStyle = '#ffffff'; g.fillText(title || 'EMERGENCY', W / 2, 390); g.fillText('ALERT', W / 2, 450);
    g.fillStyle = 'rgba(255,255,255,0.92)'; rr(g, 40, 520, W - 80, 300, 26); g.fill();
    g.fillStyle = '#b00012'; g.font = FONT(900, 44);
    const lines = (text || 'EVERYONE MUST BE INSIDE BEFORE 12 AM').split('|');
    lines.forEach((ln, i) => g.fillText(ln, W / 2, 590 + i * 58));
  }
  g.restore();
  g.fillStyle = '#000'; rr(g, W / 2 - 70, 34, 140, 34, 17); g.fill();
  return c;
}

/** Handy-Bildschirm groß im Bild: {mode: message|call|alert, title, text, duration} */
export class PhoneScreen {
  constructor(e, ctx) {
    this.t0 = e.t; this.dur = e.duration || 2.5; this.camera = ctx.camera; this.screenFx = true;
    this.mode = e.mode || 'message';
    this.y = e.y ?? 0.2;
    this.o = overlay(ctx.camera, phoneCanvas(this.mode, e.title, e.text), 117);
    this.o.mat.color.setScalar(0.92);
  }

  update(t) {
    const u = t - this.t0;
    const on = u >= 0 && u < this.dur;
    this.o.mesh.visible = on;
    if (!on) return;
    const { w, h } = frame(this.camera);
    const kin = easeOut(clamp(u / 0.3));
    const out = clamp((u - (this.dur - 0.2)) / 0.2);
    const H = h * 0.5;
    this.o.mesh.scale.set(H * 520 / 1080, H, 1);
    let rot = 0, dx = 0;
    if (this.mode === 'call') { const ring = Math.sin(u * 40) * (Math.sin(u * 5) > 0 ? 1 : 0); rot = ring * 0.04; dx = ring * w * 0.006; }
    this.o.mesh.position.set(dx, this.y * h - (1 - kin) * h * 0.6, -1);
    this.o.mesh.rotation.z = rot;
    this.o.mat.opacity = 1 - out;
  }
}

/** Notfall-Banner: rote, blinkende Warnung über die ganze Breite. {title, text, duration} */
export class AlertBanner {
  constructor(e, ctx) {
    this.t0 = e.t; this.dur = e.duration || 3; this.camera = ctx.camera; this.screenFx = true;
    this.y = e.y ?? 0.27;
    const c = document.createElement('canvas');
    c.width = 1080; c.height = 520;
    const g = c.getContext('2d');
    g.fillStyle = 'rgba(160,0,12,0.92)'; g.fillRect(0, 40, 1080, 440);
    g.fillStyle = '#ffcc00';
    for (const y of [40, 440]) for (let x = -40; x < 1120; x += 80) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 40, y); g.lineTo(x + 80, y + 40); g.lineTo(x + 40, y + 40); g.fill(); }
    g.fillStyle = '#111'; g.fillRect(0, 36, 1080, 6); g.fillRect(0, 478, 1080, 6);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#ffffff'; g.font = FONT(900, 74); g.fillText(e.title || '⚠ EMERGENCY ALERT ⚠', 540, 160);
    g.fillStyle = '#ffe14d'; g.font = FONT(900, 64);
    (e.text || 'EVERYONE MUST BE INSIDE|BEFORE 12 AM').split('|').forEach((ln, i, a) => g.fillText(ln, 540, 290 + (i - (a.length - 1) / 2) * 78 + 20));
    this.o = overlay(ctx.camera, c, 118);
    this.o.mat.color.setScalar(0.95);
  }

  update(t) {
    const u = t - this.t0;
    const on = u >= 0 && u < this.dur;
    this.o.mesh.visible = on;
    if (!on) return;
    const { w, h } = frame(this.camera);
    const kin = easeOut(clamp(u / 0.18));
    this.o.mesh.scale.set(w, w * 520 / 1080 * (0.3 + 0.7 * kin), 1);
    this.o.mesh.position.set(0, this.y * h, -1);
    this.o.mat.opacity = (Math.sin(u * 9) > -0.6 ? 1 : 0.55) * (1 - clamp((u - this.dur + 0.15) / 0.15));
  }
}

/** Schwarzbild (Schnitt auf Schwarz), optional mit glühender Zeitanzeige. {text, fade, duration} */
export class Blackout {
  constructor(e, ctx) {
    this.t0 = e.t; this.dur = e.duration || 99; this.fade = e.fade ?? 0.06; this.camera = ctx.camera; this.screenFx = true;
    const c = document.createElement('canvas');
    c.width = 540; c.height = 960;
    const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, 540, 960);
    if (e.text) {
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.save(); g.shadowColor = '#ff1a1a'; g.shadowBlur = 30; g.fillStyle = '#ff2a2a';
      g.font = FONT(800, 92, '"DejaVu Sans Mono", monospace'); g.fillText(e.text, 270, e.text_y ?? 330); g.restore();
    }
    this.o = overlay(ctx.camera, c, 125);
  }

  update(t) {
    const u = t - this.t0;
    const on = u >= 0 && u < this.dur;
    this.o.mesh.visible = on;
    if (!on) return;
    const { w, h } = frame(this.camera);
    this.o.mesh.scale.set(w * 1.05, h * 1.05, 1);
    this.o.mesh.position.set(0, 0, -1);
    this.o.mat.opacity = clamp(u / Math.max(0.001, this.fade));
  }
}
