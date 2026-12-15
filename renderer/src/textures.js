// Prozedurale Texturen (Canvas): Backstein, Putz, Asphalt, Gehwegplatten, Dachziegel, Holz, Marmor,
// Markisenstreifen, Fenster-Raster. Jede Textur liefert Farbe + passende Relief-Karte (bumpMap).
// Alles selbst erzeugt → keine fremden Assets, keine Lizenzfragen.
import * as THREE from 'three';
import { rng } from './util.js';

const cache = new Map();

function canvas(size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return [c, c.getContext('2d')];
}

function toTex(c, { srgb = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const shade = (hex, f) => {
  const c = new THREE.Color(hex);
  if (f >= 0) c.lerp(new THREE.Color('#ffffff'), f); else c.lerp(new THREE.Color('#000000'), -f);
  return `#${c.getHexString()}`;
};

function speckle(g, size, r, n, colors, sz = [1, 3]) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = r.pick(colors);
    const s = r.range(sz[0], sz[1]);
    g.fillRect(r() * size, r() * size, s, s);
  }
}

/** Liefert { map, bump } – beide Canvas-Texturen, gecacht pro Art + Farbe. */
export function pattern(kind, color = '#c46a4a') {
  const key = `${kind}|${color}`;
  if (cache.has(key)) return cache.get(key);
  const S = 512;
  const [c, g] = canvas(S);
  const [b, h] = canvas(S); // Relief: hell = hoch
  const r = rng(key);
  h.fillStyle = '#c0c0c0'; h.fillRect(0, 0, S, S);

  if (kind === 'brick') {
    const rows = 16, cols = 6, bh = S / rows, bw = S / cols;
    g.fillStyle = shade(color, 0.45); g.fillRect(0, 0, S, S); // Fugen
    h.fillStyle = '#404040'; h.fillRect(0, 0, S, S);
    for (let y = 0; y < rows; y++) for (let x = -1; x < cols; x++) {
      const ox = (y % 2) * bw / 2 + x * bw;
      g.fillStyle = shade(color, r.range(-0.18, 0.12));
      g.fillRect(ox + 3, y * bh + 3, bw - 6, bh - 6);
      { const v = r.int(190, 230); h.fillStyle = `rgb(${v},${v},${v})`; }
      h.fillRect(ox + 3, y * bh + 3, bw - 6, bh - 6);
    }
    speckle(g, S, r, 900, [shade(color, -0.3), shade(color, 0.25)], [1, 2.5]);
  } else if (kind === 'plaster') {
    g.fillStyle = color; g.fillRect(0, 0, S, S);
    speckle(g, S, r, 5000, [shade(color, -0.06), shade(color, 0.06), shade(color, -0.12)], [1, 3]);
    speckle(h, S, r, 5000, ['#a8a8a8', '#d8d8d8'], [1, 3]);
    // dezente horizontale Fugen (Stockwerk-Optik)
    g.fillStyle = shade(color, -0.1);
    for (let y = 0; y < S; y += S / 4) g.fillRect(0, y, S, 3);
  } else if (kind === 'siding') { // Holzverkleidung (Wohnhäuser)
    const n = 16;
    for (let i = 0; i < n; i++) {
      g.fillStyle = shade(color, r.range(-0.05, 0.05)); g.fillRect(0, i * S / n, S, S / n);
      g.fillStyle = shade(color, -0.25); g.fillRect(0, (i + 1) * S / n - 4, S, 4);
      h.fillStyle = '#e0e0e0'; h.fillRect(0, i * S / n, S, S / n - 4);
      h.fillStyle = '#505050'; h.fillRect(0, (i + 1) * S / n - 4, S, 4);
    }
  } else if (kind === 'asphalt') {
    g.fillStyle = color; g.fillRect(0, 0, S, S);
    speckle(g, S, r, 14000, [shade(color, -0.25), shade(color, 0.18), shade(color, 0.3)], [1, 2.2]);
    speckle(h, S, r, 9000, ['#909090', '#e8e8e8'], [1, 2]);
    g.strokeStyle = shade(color, -0.35); g.lineWidth = 1.5; // Risse
    for (let k = 0; k < 5; k++) {
      g.beginPath(); let x = r() * S, y = r() * S; g.moveTo(x, y);
      for (let s = 0; s < 8; s++) { x += r.range(-22, 22); y += r.range(-22, 22); g.lineTo(x, y); }
      g.stroke();
    }
    for (let k = 0; k < 4; k++) { g.fillStyle = 'rgba(0,0,0,0.08)'; g.beginPath(); g.ellipse(r() * S, r() * S, r.range(20, 60), r.range(10, 30), r() * 3, 0, 7); g.fill(); }
  } else if (kind === 'slabs') { // Gehwegplatten
    const n = 4, q = S / n;
    g.fillStyle = shade(color, -0.3); g.fillRect(0, 0, S, S);
    h.fillStyle = '#303030'; h.fillRect(0, 0, S, S);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      g.fillStyle = shade(color, r.range(-0.06, 0.05)); g.fillRect(x * q + 3, y * q + 3, q - 6, q - 6);
      h.fillStyle = '#d0d0d0'; h.fillRect(x * q + 3, y * q + 3, q - 6, q - 6);
    }
    speckle(g, S, r, 3000, [shade(color, -0.12), shade(color, 0.1)], [1, 2]);
  } else if (kind === 'roof') {
    const rows = 12, cols = 10, rh = S / rows, rw = S / cols;
    g.fillStyle = shade(color, -0.35); g.fillRect(0, 0, S, S);
    h.fillStyle = '#303030'; h.fillRect(0, 0, S, S);
    for (let y = 0; y < rows; y++) for (let x = -1; x < cols; x++) {
      const ox = (y % 2) * rw / 2 + x * rw;
      const grd = g.createLinearGradient(0, y * rh, 0, (y + 1) * rh);
      const base = shade(color, r.range(-0.1, 0.08));
      grd.addColorStop(0, shade(base, -0.15)); grd.addColorStop(1, shade(base, 0.12));
      g.fillStyle = grd; g.fillRect(ox + 2, y * rh + 1, rw - 4, rh - 3);
      const hg = h.createLinearGradient(0, y * rh, 0, (y + 1) * rh);
      hg.addColorStop(0, '#606060'); hg.addColorStop(1, '#f0f0f0');
      h.fillStyle = hg; h.fillRect(ox + 2, y * rh + 1, rw - 4, rh - 3);
    }
  } else if (kind === 'wood') {
    const n = 8;
    for (let i = 0; i < n; i++) {
      const base = shade(color, r.range(-0.12, 0.1));
      g.fillStyle = base; g.fillRect(0, i * S / n, S, S / n);
      g.strokeStyle = shade(base, -0.15); g.lineWidth = 1;
      for (let k = 0; k < 6; k++) { g.beginPath(); const y = i * S / n + r.range(4, S / n - 4); g.moveTo(0, y); g.bezierCurveTo(S / 3, y + r.range(-4, 4), S * 2 / 3, y + r.range(-4, 4), S, y); g.stroke(); }
      g.fillStyle = shade(color, -0.4); g.fillRect(0, (i + 1) * S / n - 3, S, 3);
      const cut = r.range(0, S); g.fillRect(cut, i * S / n, 3, S / n);
      h.fillStyle = '#404040'; h.fillRect(0, (i + 1) * S / n - 3, S, 3); h.fillRect(cut, i * S / n, 3, S / n);
    }
  } else if (kind === 'marble') {
    const n = 2, q = S / n;
    g.fillStyle = color; g.fillRect(0, 0, S, S);
    for (let k = 0; k < 26; k++) { // Adern
      g.strokeStyle = `rgba(120,110,100,${r.range(0.08, 0.25)})`; g.lineWidth = r.range(0.8, 2.5);
      g.beginPath(); let x = r() * S, y = r() * S; g.moveTo(x, y);
      for (let s = 0; s < 12; s++) { x += r.range(-30, 40); y += r.range(-15, 25); g.lineTo(x, y); }
      g.stroke();
    }
    g.fillStyle = 'rgba(0,0,0,0.25)';
    for (let i = 0; i <= n; i++) { g.fillRect(i * q - 1, 0, 2, S); g.fillRect(0, i * q - 1, S, 2); }
    h.fillStyle = '#505050';
    for (let i = 0; i <= n; i++) { h.fillRect(i * q - 1, 0, 2, S); h.fillRect(0, i * q - 1, S, 2); }
  } else if (kind === 'grass') {
    g.fillStyle = color; g.fillRect(0, 0, S, S);
    speckle(g, S, r, 16000, [shade(color, -0.15), shade(color, 0.12), shade(color, -0.25)], [1, 3]);
    speckle(h, S, r, 12000, ['#808080', '#f0f0f0'], [1, 3]);
  } else if (kind === 'stripes') { // Markise
    const [a, bcol] = color.split('/');
    const n = 8;
    for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? (bcol || '#ffffff') : a; g.fillRect(i * S / n, 0, S / n, S); }
    speckle(g, S, r, 1500, ['rgba(0,0,0,0.05)', 'rgba(255,255,255,0.06)'], [1, 3]);
  } else if (kind === 'carpet') {
    g.fillStyle = color; g.fillRect(0, 0, S, S);
    g.strokeStyle = shade(color, 0.35); g.lineWidth = 10; g.strokeRect(30, 30, S - 60, S - 60);
    g.lineWidth = 3; g.strokeRect(55, 55, S - 110, S - 110);
    g.fillStyle = shade(color, 0.3);
    for (let k = 0; k < 4; k++) { g.save(); g.translate(S / 2, S / 2); g.rotate(k * Math.PI / 2); g.beginPath(); g.moveTo(0, -150); g.lineTo(60, -60); g.lineTo(0, -30); g.lineTo(-60, -60); g.fill(); g.restore(); }
    speckle(g, S, r, 6000, ['rgba(0,0,0,0.06)', 'rgba(255,255,255,0.05)'], [1, 2]);
  } else {
    g.fillStyle = color; g.fillRect(0, 0, S, S);
  }
  const res = { map: toTex(c), bump: toTex(b, { srgb: false }) };
  cache.set(key, res);
  return res;
}

const matCache = new Map();
/** Material mit Muster; repeat = Wiederholungen [x, y]. */
export function patternMat(kind, color, repeat = [1, 1], opts = {}) {
  repeat = repeat.map((v) => Math.max(0.25, Math.round(v * 2) / 2)); // wenige Varianten → wenige Texturen im Speicher
  const key = JSON.stringify([kind, color, repeat, opts]);
  if (matCache.has(key)) return matCache.get(key);
  const p = pattern(kind, color);
  const map = p.map.clone(); map.needsUpdate = true; map.repeat.set(...repeat);
  const bump = p.bump.clone(); bump.needsUpdate = true; bump.repeat.set(...repeat);
  const m = new THREE.MeshStandardMaterial({
    map, bumpMap: bump, bumpScale: opts.bumpScale ?? 1.2, roughness: opts.roughness ?? 0.85, metalness: opts.metalness ?? 0,
    ...(opts.emissive ? { emissive: opts.emissive, emissiveIntensity: opts.emissiveIntensity ?? 1 } : {}),
  });
  matCache.set(key, m);
  return m;
}

/** Leuchtschild / Ladenschild mit Rand. */
export function signTexture(text, { bg = '#1d3557', fg = '#ffffff', border = '#ffd166', w = 1024, h = 256, font = 'Inter, Arial Black, sans-serif' } = {}) {
  const key = `sign|${text}|${bg}|${fg}|${border}|${w}|${h}`;
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.strokeStyle = border; g.lineWidth = h * 0.07; g.strokeRect(h * 0.06, h * 0.06, w - h * 0.12, h - h * 0.12);
  let size = h * 0.62;
  g.font = `900 ${size}px ${font}`;
  while (g.measureText(text).width > w * 0.84 && size > 10) { size *= 0.92; g.font = `900 ${size}px ${font}`; }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillText(text, w / 2 + h * 0.03, h / 2 + h * 0.04);
  g.fillStyle = fg; g.fillText(text, w / 2, h / 2 + h * 0.02);
  const t = toTex(c);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  cache.set(key, t);
  return t;
}
