// Leuchtende Effekte: goldene Aura (Superkraft), fliegendes Geld, Geldregen.
// Alles additiv und ohne Schatten → keine Flackerprobleme, schnell auch ohne GPU.
import * as THREE from 'three';
import { rng, clamp, easeOut } from './util.js';


function glowMat(color, opacity = 1, extra = {}) {
  return new THREE.MeshBasicMaterial({
    color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, ...extra,
  });
}

/** Senkrechter Verlauf für die Lichtsäule (unten hell, oben durchsichtig). */
let pillarTex;
function pillarTexture() {
  if (pillarTex) return pillarTex;
  const c = document.createElement('canvas');
  c.width = 4; c.height = 256;
  const g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 256, 0, 0);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.5, 'rgba(255,255,255,0.35)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 4, 256);
  pillarTex = new THREE.CanvasTexture(c);
  return pillarTex;
}

let billTex;
function billTexture() {
  if (billTex) return billTex;
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#5fb760'; g.fillRect(0, 0, 256, 128);
  g.strokeStyle = '#2e7d32'; g.lineWidth = 10; g.strokeRect(8, 8, 240, 112);
  g.fillStyle = '#2e7d32'; g.beginPath(); g.arc(128, 64, 34, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#c8f7c5'; g.font = 'bold 56px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$', 128, 67);
  billTex = new THREE.CanvasTexture(c);
  billTex.colorSpace = THREE.SRGBColorSpace;
  return billTex;
}
export const billMaterial = () => new THREE.MeshStandardMaterial({ map: billTexture(), side: THREE.DoubleSide, roughness: 0.8, emissive: '#1f5f22', emissiveIntensity: 0.25 });

// ---------------- Goldene Aura ----------------
class GoldAura {
  constructor(e, ctx) {
    this.actor = ctx.actor(e.target);
    if (!this.actor) return;
    this.t0 = e.t; this.end = e.end;
    const s = e.scale || 1;
    const col = new THREE.Color(e.color || '#ffc83d');
    const light = col.clone().lerp(new THREE.Color('#ffffff'), 0.45);
    this.group = new THREE.Group();
    this.group.visible = false;
    // Lichtsäule
    const pm = glowMat(col, 0.55, { map: pillarTexture() });
    this.pillar = new THREE.Mesh(new THREE.CylinderGeometry(2.0 * s, 2.4 * s, 9 * s, 32, 1, true), pm);
    this.pillar.position.y = 4.5 * s;
    this.group.add(this.pillar);
    // Ringe am Boden (pulsierend nach außen)
    this.rings = [0, 1, 2].map(() => {
      const r = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.0, 48), glowMat(col, 0.9));
      r.rotation.x = -Math.PI / 2;
      r.position.y = 0.06;
      this.group.add(r);
      return r;
    });
    // Schockwelle beim Einschalten
    this.wave = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.0, 64), glowMat(light, 1));
    this.wave.rotation.x = -Math.PI / 2;
    this.wave.position.y = 0.1;
    this.group.add(this.wave);
    // Funken
    const r = rng(`aura:${e.target}:${e.t}`);
    const sparkGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
    this.sparks = Array.from({ length: Math.round(36 * s) }, () => {
      const m = new THREE.Mesh(sparkGeo, glowMat(r.chance(0.5) ? col : light, 1));
      m.userData = { a: r() * Math.PI * 2, rad: r.range(1.2, 2.6) * s, speed: r.range(1.2, 2.6), phase: r(), spin: r.range(-2, 2) };
      this.group.add(m);
      return m;
    });
    this.light = new THREE.PointLight(col, 0, 14 * s, 1.5);
    this.light.position.y = 3;
    this.group.add(this.light);
    this.scale = s;
    ctx.scene.add(this.group);
  }

  update(t) {
    if (!this.group) return;
    const on = t >= this.t0 && t < this.end;
    this.group.visible = on;
    if (!on) return;
    const lt = t - this.t0;
    const k = easeOut(clamp(lt / 0.3));
    this.group.position.copy(this.actor.c.root.position);
    this.pillar.material.opacity = (0.35 + 0.15 * Math.sin(lt * 9)) * k;
    this.pillar.rotation.y = lt * 0.8;
    this.pillar.scale.set(1, k, 1);
    this.rings.forEach((ring, i) => {
      const p = (lt * 0.9 + i / 3) % 1;
      const sc = (1 + p * 2.6) * this.scale;
      ring.scale.set(sc, sc, 1);
      ring.material.opacity = (1 - p) * 0.9 * k;
    });
    const w = clamp(lt / 0.55);
    const ws = (1 + easeOut(w) * 9) * this.scale;
    this.wave.scale.set(ws, ws, 1);
    this.wave.material.opacity = (1 - w) * 0.9;
    for (const m of this.sparks) {
      const d = m.userData;
      const p = (lt * d.speed * 0.25 + d.phase) % 1;
      const a = d.a + lt * d.speed;
      m.position.set(Math.cos(a) * d.rad, p * 8 * this.scale, Math.sin(a) * d.rad);
      m.rotation.set(lt * d.spin, lt * d.spin, 0);
      m.material.opacity = Math.sin(p * Math.PI) * k;
    }
    this.light.intensity = 40 * k * (0.85 + 0.15 * Math.sin(lt * 13)) * this.scale;
  }
}

// ---------------- Geld fliegt von A nach B ----------------
class MoneyStream {
  constructor(e, ctx) {
    this.from = ctx.actor(e.from);
    this.to = ctx.actor(e.to);
    if (!this.from || !this.to) return;
    this.t0 = e.t; this.dur = e.duration || 2.5;
    const r = rng(`stream:${e.from}:${e.to}:${e.t}`);
    const geo = new THREE.PlaneGeometry(0.95, 0.48);
    const mat = billMaterial();
    this.bills = Array.from({ length: 34 }, () => {
      const m = new THREE.Mesh(geo, mat);
      m.castShadow = false;
      m.visible = false;
      m.userData = { delay: r() * this.dur * 0.65, flight: r.range(0.55, 0.9), side: r.range(-1.6, 1.6), up: r.range(2, 4.5), spin: r.range(6, 14) };
      ctx.scene.add(m);
      return m;
    });
    // Goldglanz am Ziel
    this.flash = new THREE.PointLight('#ffd166', 0, 10, 1.6);
    ctx.scene.add(this.flash);
  }

  update(t) {
    if (!this.bills) return;
    const a = this.from.chestWorld(), b = this.to.chestWorld();
    let arriving = 0;
    for (const m of this.bills) {
      const d = m.userData;
      const p = (t - this.t0 - d.delay) / d.flight;
      m.visible = p > 0 && p < 1;
      if (!m.visible) continue;
      const q = easeOut(p);
      const side = new THREE.Vector3(-(b.z - a.z), 0, b.x - a.x).normalize().multiplyScalar(d.side * Math.sin(Math.PI * q));
      m.position.lerpVectors(a, b, q).add(side);
      m.position.y += Math.sin(Math.PI * q) * d.up;
      m.rotation.set(t * d.spin, t * d.spin * 0.7, t * 3);
      if (p > 0.8) arriving++;
    }
    this.flash.position.copy(b).setY(b.y + 1);
    this.flash.intensity = Math.min(30, arriving * 6);
  }
}

// ---------------- Geldregen ----------------
class MoneyRain {
  constructor(e, ctx) {
    this.t0 = e.t; this.end = e.t + (e.duration || 4);
    const r = rng(`rain:${e.t}`);
    const c = ctx.mainCenter || new THREE.Vector3(0, 0, 0);
    const n = e.count || 140;
    this.wind = e.wind || 0;   // >0: Scheine wirbeln seitlich durch die Straße und fallen endlos nach
    this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.95, 0.48), billMaterial(), n);
    this.mesh.castShadow = false;
    this.mesh.frustumCulled = false;
    this.data = Array.from({ length: n }, () => ({
      x: c.x + r.range(-11, 11), z: c.z + r.range(-9, 7), y0: r.range(10, 24), v: r.range(2.2, 3.6),
      rx: r.range(1, 4), ry: r.range(1, 3), ph: r() * 6, sway: r.range(0.3, 1.0),
    }));
    this.m4 = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.s = new THREE.Vector3(1, 1, 1); this.p = new THREE.Vector3();
    this.mesh.visible = false;
    ctx.scene.add(this.mesh);
  }

  update(t) {
    const on = t >= this.t0 && t < this.end + 3;
    this.mesh.visible = on;
    if (!on) return;
    const lt = t - this.t0;
    this.data.forEach((d, i) => {
      let y = d.y0 - lt * d.v;
      let x = d.x;
      if (this.wind) { // Kreislauf: oben neu einsetzen, seitlich treiben (Bereich ±12)
        y = 0.3 + ((((d.y0 - lt * d.v * 0.7) % 22) + 22) % 22);
        x = -12 + ((((d.x + lt * this.wind * (0.6 + d.sway) + 12) % 24) + 24) % 24);
      }
      if (y < 0.05) y = 0.05; // liegen bleiben
      const flutter = y > 0.05 ? 1 : 0;
      this.p.set(x + Math.sin(lt * 2 + d.ph) * d.sway * flutter, y, d.z + Math.cos(lt * 1.7 + d.ph) * d.sway * flutter);
      this.e.set(flutter ? lt * d.rx + d.ph : -Math.PI / 2, flutter ? lt * d.ry : d.ph, flutter ? Math.sin(lt * 3 + d.ph) : 0);
      this.q.setFromEuler(this.e);
      this.m4.compose(this.p, this.q, this.s);
      this.mesh.setMatrixAt(i, this.m4);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

const TYPES = { gold_aura: GoldAura, money_stream: MoneyStream, money_rain: MoneyRain };

export function createEffect(e, ctx) {
  const C = TYPES[e.type];
  if (!C) { console.warn(`Unbekannter Effekt: ${e.type}`); return null; }
  return new C(e, ctx);
}
