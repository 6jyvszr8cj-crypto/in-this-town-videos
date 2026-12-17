// "Der Boden ist Lava": glühende, fließende Lavafläche, die aus dem Boden steigt (oder wieder versinkt),
// mit Blubberblasen und orangem Licht von unten.
import * as THREE from 'three';
import { rng, clamp, easeInOut } from './util.js';

let lavaTex = null;
function lavaTexture() {
  if (lavaTex) return lavaTex;
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d');
  g.fillStyle = '#7a0d00'; g.fillRect(0, 0, S, S);
  const r = rng('lava');
  // weiche Glutflecken, nahtlos (an den Rändern gespiegelt gezeichnet)
  const blob = (x, y, rad, col) => {
    for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) {
      const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, rad);
      gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x + dx, y + dy, rad, 0, Math.PI * 2); g.fill();
    }
  };
  for (let i = 0; i < 70; i++) blob(r() * S, r() * S, r.range(30, 90), `rgba(255,${Math.round(r.range(60, 140))},0,${r.range(0.35, 0.7)})`);
  for (let i = 0; i < 40; i++) blob(r() * S, r() * S, r.range(10, 34), `rgba(255,${Math.round(r.range(190, 240))},${Math.round(r.range(40, 120))},${r.range(0.5, 0.9)})`);
  // dunkle, erkaltete Krusten-Schollen
  for (let i = 0; i < 26; i++) blob(r() * S, r() * S, r.range(14, 40), `rgba(40,6,0,${r.range(0.4, 0.75)})`);
  lavaTex = new THREE.CanvasTexture(c);
  lavaTex.colorSpace = THREE.SRGBColorSpace;
  lavaTex.wrapS = lavaTex.wrapT = THREE.RepeatWrapping;
  lavaTex.repeat.set(26, 26);
  return lavaTex;
}

/** {type:"lava", at, lava_level (Endhöhe, Standard 0.5), rise (s bis zur Endhöhe), duration, drain (s Absinken am Ende), center:[x,z]} */
export class Lava {
  constructor(e, ctx) {
    this.t0 = e.t; this.dur = e.duration || 999; this.rise = e.rise ?? 2.5; this.drain = e.drain || 0;
    this.level = e.lava_level ?? 0.5; this.start = -0.6;
    const c = e.center || [0, 0];
    const tex = lavaTexture();
    const m = new THREE.MeshStandardMaterial({ color: '#ff5a1a', map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 1.35, roughness: 0.55, metalness: 0 });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(320, 320, 1, 1), m);
    this.mesh.rotation.x = -Math.PI / 2; this.mesh.position.set(c[0], this.start, c[1]);
    this.mesh.receiveShadow = false; this.mesh.visible = false;
    ctx.scene.add(this.mesh);
    // Licht von unten (oranges Glühen auf Figuren und Häusern)
    this.lights = [[0, 6], [0, -14], [-10, 0], [10, 0]].map(([x, z]) => {
      const l = new THREE.PointLight('#ff6a1f', 0, 40, 1.4); l.position.set(c[0] + x, 0.8, c[1] + z); ctx.scene.add(l); return l;
    });
    // Blasen
    const r = rng(`lava${e.t}`);
    this.bubbles = Array.from({ length: 36 }, () => {
      const b = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6), new THREE.MeshBasicMaterial({ color: '#ffb347', fog: false }));
      b.position.set(c[0] + r.range(-16, 16), 0, c[1] + r.range(-20, 12)); b.userData = { ph: r(), sp: r.range(0.5, 1.1), s: r.range(0.18, 0.45) };
      b.visible = false; ctx.scene.add(b); return b;
    });
  }

  update(t) {
    const u = t - this.t0;
    const on = u >= 0 && u < this.dur;
    this.mesh.visible = on;
    if (!on) { for (const l of this.lights) l.intensity = 0; for (const b of this.bubbles) b.visible = false; return; }
    let k = easeInOut(clamp(u / Math.max(0.01, this.rise)));
    if (this.drain) k *= 1 - easeInOut(clamp((u - (this.dur - this.drain)) / this.drain));
    const y = this.start + (this.level - this.start) * k;
    this.mesh.position.y = y;
    const tex = this.mesh.material.map; tex.offset.set(t * 0.012, t * 0.02);
    this.mesh.material.emissiveIntensity = 1.2 + 0.25 * Math.sin(t * 2.3);
    for (const l of this.lights) { l.intensity = 260 * k * (0.85 + 0.15 * Math.sin(t * 7 + l.position.x)); l.position.y = y + 1.2; }
    for (const b of this.bubbles) {
      const d = b.userData; const p = (t * d.sp + d.ph) % 1;
      b.visible = k > 0.5; const s = d.s * Math.sin(p * Math.PI) * (p < 0.92 ? 1 : 0);
      b.scale.set(s, s * 0.7, s); b.position.y = y;
    }
  }
}
