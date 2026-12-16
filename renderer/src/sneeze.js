// Niesen: Luft holen (zurücklehnen) → Nieser nach vorne mit Wolke + Fontäne aus Geldscheinen (oder Goldbarren).
// {type: "sneeze", target (Figur) | prop (Requisit), power 0.5..3, gold: bool, windup: s}
import * as THREE from 'three';
import { rng, clamp, easeOut } from './util.js';
import { billMaterial } from './effects.js';

export class Sneeze {
  constructor(e, ctx) {
    this.a = e.target ? ctx.actor(e.target) : null;
    this.p = e.prop ? ctx.prop(e.prop) : null;
    this.t0 = e.t; this.wind = e.windup ?? 0.45;
    this.power = e.power ?? 1;
    const r = rng(`sneeze${e.t}${e.target || e.prop}`);
    this.n = Math.round(36 * this.power);
    const geo = e.gold ? new THREE.BoxGeometry(0.7, 0.3, 0.35) : new THREE.PlaneGeometry(0.95, 0.48);
    const m = e.gold ? new THREE.MeshStandardMaterial({ color: '#ffcc33', metalness: 0.9, roughness: 0.25, emissive: '#5a3c00', emissiveIntensity: 0.35 }) : billMaterial();
    this.mesh = new THREE.InstancedMesh(geo, m, this.n);
    this.mesh.frustumCulled = false; this.mesh.visible = false;
    ctx.scene.add(this.mesh);
    this.d = Array.from({ length: this.n }, () => ({
      sp: r.range(6, 13) * Math.sqrt(this.power), side: r.range(-0.55, 0.55), up: r.range(-0.1, 0.65), delay: r.range(0, 0.18),
      rx: r.range(2, 8), ry: r.range(2, 6), ph: r() * 6,
    }));
    this.puff = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.7, roughness: 1, depthWrite: false }));
    this.puff.visible = false; ctx.scene.add(this.puff);
    this.m4 = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.eu = new THREE.Euler(); this.s = new THREE.Vector3(1, 1, 1); this.v = new THREE.Vector3();
  }

  origin() {
    if (this.a) {
      const c = this.a.c, ry = c.root.rotation.y;
      const f = new THREE.Vector3(Math.sin(ry), 0, Math.cos(ry));
      const o = c.root.position.clone(); o.y += c.headHeight * 0.92; o.addScaledVector(f, 0.9 * c.look.scale);
      return { o, f, sc: c.look.scale };
    }
    const ry = this.p.rotation.y, f = new THREE.Vector3(Math.sin(ry), 0, Math.cos(ry));
    const o = this.p.position.clone(); o.y += 1.4 * this.p.scale.y; o.addScaledVector(f, 0.8);
    return { o, f, sc: this.p.scale.x };
  }

  update(t) {
    const u = t - this.t0;
    if ((!this.a && !this.p) || u < 0 || u > this.wind + 3.2) { this.mesh.visible = false; this.puff.visible = false; return; }
    const w = u / this.wind;
    // Körper: Luft holen, dann nach vorne schnappen
    if (this.a) {
      const c = this.a.c;
      if (w < 1) { c.body.rotation.x = -0.32 * easeOut(w); c.neck.rotation.x = -0.35 * easeOut(w); }
      else {
        const k = Math.exp(-(u - this.wind) * 6);
        c.body.rotation.x = 0.4 * k * Math.cos((u - this.wind) * 14);
        c.neck.rotation.x = 0.45 * k;
      }
    } else if (this.p && !this.p.userData.s0) this.p.userData.s0 = this.p.scale.clone();
    if (this.p) {
      const s0 = this.p.userData.s0;
      const k = w < 1 ? 1 + 0.15 * easeOut(w) : 1 - 0.12 * Math.exp(-(u - this.wind) * 6);
      this.p.scale.set(s0.x, s0.y * k, s0.z);
    }
    if (w < 1) { this.mesh.visible = false; this.puff.visible = false; return; }
    const { o, f, sc } = this.origin();
    const side = new THREE.Vector3(f.z, 0, -f.x);
    const ub = u - this.wind;
    // Wolke
    this.puff.visible = ub < 0.7;
    const pk = clamp(ub / 0.7);
    this.puff.position.copy(o).addScaledVector(f, (0.4 + pk * 1.6) * sc);
    this.puff.scale.setScalar((0.3 + pk * 1.4) * sc);
    this.puff.material.opacity = 0.75 * (1 - pk);
    // Scheine / Barren
    this.mesh.visible = true;
    for (let i = 0; i < this.n; i++) {
      const d = this.d[i], tt = Math.max(0, ub - d.delay);
      const drag = (1 - Math.exp(-tt * 1.6)) / 1.6; // bremst in der Luft ab
      this.v.copy(o)
        .addScaledVector(f, d.sp * drag * sc)
        .addScaledVector(side, d.side * d.sp * drag * sc)
        .add(new THREE.Vector3(0, (d.up * d.sp * drag - 1.6 * tt * tt) * sc, 0));
      if (this.v.y < 0.05) this.v.y = 0.05;
      this.eu.set(tt * d.rx + d.ph, tt * d.ry, Math.sin(tt * 5 + d.ph) * 0.6);
      this.q.setFromEuler(this.eu);
      const vis = tt > 0 ? sc : 0.0001;
      this.s.set(vis, vis, vis);
      this.m4.compose(this.v, this.q, this.s);
      this.mesh.setMatrixAt(i, this.m4);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
