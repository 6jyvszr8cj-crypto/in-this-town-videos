// Körpertausch per High-Five: Blitz zwischen den Händen, dann fliegen zwei leuchtende "Seelen"
// (je in der Farbe der Person) in einem Bogen über Kreuz in den anderen Körper. Beide Körper zucken.
// {type: "body_swap", from, to, colors: [farbeA, farbeB], duration (Flugzeit, Standard 1.0)}
import * as THREE from 'three';
import { clamp, easeOut, easeInOut } from './util.js';

const glow = (color, opacity = 1) => new THREE.MeshBasicMaterial({
  color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
});

function soul(scene, color) {
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 12), glow('#ffffff', 1));
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.7, 18, 12), glow(color, 0.55));
  const halo2 = new THREE.Mesh(new THREE.SphereGeometry(1.15, 18, 12), glow(color, 0.18));
  g.add(core, halo, halo2);
  const trail = Array.from({ length: 14 }, (_, i) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.42 * (1 - i / 16), 10, 8), glow(color, 0.42 * (1 - i / 14)));
    m.visible = false; scene.add(m); return m;
  });
  g.visible = false; scene.add(g);
  return { g, halo, trail, hist: [] };
}

export class BodySwap {
  constructor(e, ctx) {
    this.a = ctx.actor(e.from); this.b = ctx.actor(e.to);
    this.t0 = e.t; this.dur = e.duration || 1.0;
    const [ca, cb] = e.colors || ['#4fe3ff', '#ff4fd8'];
    this.sa = soul(ctx.scene, ca); this.sb = soul(ctx.scene, cb);
    this.flash = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), glow('#ffffff', 1));
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.08, 8, 40), glow('#fff6b0', 1));
    this.flash.visible = this.ring.visible = false;
    ctx.scene.add(this.flash, this.ring);
    this.camera = ctx.camera;
  }

  head(a) {
    const c = a.c, p = c.root.position.clone();
    p.y += c.headHeight * 0.95;
    return p;
  }

  jolt(a, u) {
    if (!a || u < 0 || u > 0.6) return;
    const k = Math.exp(-u * 7);
    a.c.body.rotation.z += Math.sin(u * 40) * 0.12 * k;
    a.c.neck.rotation.x += -0.3 * k;
  }

  fly(s, from, to, u, sign) {
    const k = clamp(u / this.dur);
    const vis = u >= 0 && u < this.dur + 0.15;
    s.g.visible = vis;
    if (!vis) { s.trail.forEach((m) => { m.visible = false; }); s.hist.length = 0; return; }
    const e = easeInOut(k);
    const p = from.clone().lerp(to, e);
    const dist = from.distanceTo(to);
    p.y += Math.sin(Math.PI * e) * (1.6 + dist * 0.35);
    // seitlich auseinander, damit die beiden Seelen sich sichtbar kreuzen
    const dir = to.clone().sub(from).setY(0).normalize();
    p.add(new THREE.Vector3(dir.z, 0, -dir.x).multiplyScalar(Math.sin(Math.PI * e) * 0.9 * sign));
    s.g.position.copy(p);
    const pulse = 1 + 0.15 * Math.sin(u * 30);
    s.g.scale.setScalar((0.6 + 0.4 * easeOut(clamp(u / 0.2))) * pulse * (u > this.dur ? 1 - clamp((u - this.dur) / 0.15) : 1));
    s.hist.unshift(p.clone()); if (s.hist.length > s.trail.length * 2) s.hist.length = s.trail.length * 2;
    s.trail.forEach((m, i) => {
      const h = s.hist[i * 2]; m.visible = !!h && u < this.dur;
      if (h) m.position.copy(h);
    });
  }

  update(t) {
    if (!this.a || !this.b) return;
    const u = t - this.t0;
    const ha = this.head(this.a), hb = this.head(this.b);
    const mid = ha.clone().lerp(hb, 0.5); mid.y += 0.6;
    // Blitz beim Abklatschen
    const fk = clamp(u / 0.45);
    this.flash.visible = u >= 0 && u < 0.45;
    if (this.flash.visible) {
      this.flash.position.copy(mid);
      this.flash.scale.setScalar(0.25 + easeOut(fk) * 1.7);
      this.flash.material.opacity = 0.8 * (1 - fk) * (1 - fk);
    }
    const rk = clamp(u / 0.7);
    this.ring.visible = u >= 0 && u < 0.7;
    if (this.ring.visible) {
      this.ring.position.copy(mid);
      if (this.camera) this.ring.quaternion.copy(this.camera.quaternion);
      this.ring.scale.setScalar(0.4 + easeOut(rk) * 3.6);
      this.ring.material.opacity = 1 - rk;
    }
    // Seelen fliegen über Kreuz
    const fu = u - 0.12;
    this.fly(this.sa, ha, hb, fu, 1);
    this.fly(this.sb, hb, ha, fu, 1);
    this.jolt(this.a, u); this.jolt(this.b, u);
    this.jolt(this.a, fu - this.dur); this.jolt(this.b, fu - this.dur);
  }
}
