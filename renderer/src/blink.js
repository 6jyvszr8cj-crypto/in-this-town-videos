// "Nobody blinks after 6 PM": Riesenmonster unter der Stadt, Welt-Drehung, Schwerkraft umkehren, Fliege.
import * as THREE from 'three';
import { block, cylinder, mat, rng, clamp, easeOut, easeInOut, lerp } from './util.js';
import * as P from './props.js';
import { mainStreet, mergeStatic } from './town.js';

// ---------------- Kulisse: die Stadt auf dem Kopf des schlafenden Monsters ----------------
/**
 * Der Kopf ist ein riesiger Klotz (Oberseite y = 0 trägt die Stadt), das Gesicht zeigt nach +z (z = FACE).
 * Linkes Auge kann aufgehen und schauen, rechtes schläft; Nase kann zittern, atmen und niesen.
 */
const FACE = 40;
export function monsterHead({ night = false } = {}) {
  const g = new THREE.Group();
  // Stadt obendrauf (eigene Kopie)
  const town = mainStreet({ night, seed: 'monstertown', island: true });
  town.group.scale.setScalar(0.35); // Spielzeugstadt auf dem riesigen Kopf
  town.group.position.set(0, 0, -13);
  g.add(town.group);
  const skin = mat('#58b368', { roughness: 0.85 });
  const dark = mat('#3f8f50', { roughness: 0.9 });
  const head = new THREE.Group();
  head.add(block(150, 150, 200, null, { y: -75.6, z: FACE - 100, r: 6, material: skin }));
  // Grasrand + Erdschicht unter der Stadt
  head.add(block(152, 3, 202, null, { y: -1.6, z: FACE - 100, r: 1, material: mat('#4caf50') }));
  head.add(block(151, 5, 201, null, { y: -5.5, z: FACE - 100, r: 1, material: mat('#8d5a3b', { roughness: 1 }) }));
  // Flecken, Hörner, Ohren
  const r = rng('monster');
  for (let i = 0; i < 14; i++) head.add(block(r.range(6, 14), r.range(5, 12), 1, null, { x: r.range(-65, 65), y: r.range(-140, -20), z: FACE + 0.6, r: 1.5, material: dark }));
  for (const x of [-60, 60]) {
    const horn = block(10, 34, 10, null, { x, y: 6, z: FACE - 150, r: 3, material: mat('#f1e3c8', { roughness: 0.6 }) });
    horn.rotation.z = x > 0 ? -0.35 : 0.35;
    head.add(horn);
    head.add(block(10, 30, 26, null, { x: x * 1.3, y: -55, z: FACE - 60, r: 4, material: skin }));
  }
  // Mund: freundliches, geschlossenes Grinsen
  const mouth = block(60, 4, 2, null, { y: -122, z: FACE + 0.8, r: 1.5, material: mat('#2b3a2e') });
  head.add(mouth);
  for (const x of [-31, 31]) { const m2 = block(10, 4, 2, null, { x, y: -119, z: FACE + 0.8, r: 1.5, material: mat('#2b3a2e') }); m2.rotation.z = x > 0 ? 0.5 : -0.5; head.add(m2); }
  g.add(head);
  mergeStatic(head);

  // Augen
  const eyes = [-34, 34].map((x, i) => {
    const e = new THREE.Group();
    e.position.set(x, -52, FACE + 0.5);
    const white = new THREE.Mesh(new THREE.CircleGeometry(19, 48), mat('#fbfbf2', { roughness: 0.35 }));
    white.position.z = 0.4; e.add(white);
    const iris = new THREE.Group();
    const ir = new THREE.Mesh(new THREE.CircleGeometry(9.5, 40), mat('#ffb703', { roughness: 0.3, emissive: '#ff8800', emissiveIntensity: 0.25 }));
    const pu = new THREE.Mesh(new THREE.CircleGeometry(5, 32), mat('#111111', { roughness: 0.2 }));
    pu.position.z = 0.05;
    const hl = new THREE.Mesh(new THREE.CircleGeometry(1.8, 16), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
    hl.position.set(2.8, 3.2, 0.1);
    iris.add(ir, pu, hl);
    iris.position.z = 0.6;
    e.add(iris);
    // Lider: oben und unten, schließen zur Mitte
    const lidMat = mat('#4ea65e', { roughness: 0.8 });
    const up = block(42, 21, 3, null, { r: 1.5, material: lidMat });
    const lo = block(42, 21, 3, null, { r: 1.5, material: lidMat });
    e.add(up, lo);
    const lash = new THREE.Group();
    for (let k = -3; k <= 3; k++) { const l = block(1.2, 5, 1, '#1b1b1b', { r: 0.3 }); l.position.set(k * 5, -1, 0); l.rotation.z = -k * 0.12; lash.add(l); }
    lash.position.z = 1.8;
    e.add(lash);
    g.add(e);
    return { e, iris, up, lo, lash, open: 0, look: new THREE.Vector2() };
  });
  // Nase mit Nasenlöchern
  const nose = new THREE.Group();
  nose.position.set(0, -88, FACE + 4);
  nose.add(block(26, 18, 10, null, { r: 4, material: mat('#62c072', { roughness: 0.8 }) }));
  const nostrils = [-6, 6].map((x) => { const n = new THREE.Mesh(new THREE.CircleGeometry(3, 24), mat('#1f3b25')); n.position.set(x, -4, 5.1); nose.add(n); return n; });
  g.add(nose);

  // Atem-/Nies-Teilchen
  const puffMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, transparent: true, opacity: 0.95 });
  const sneeze = new THREE.Group();
  for (let i = 0; i < 40; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), puffMat);
    b.userData.d = new THREE.Vector3(r.range(-0.5, 0.5), r.range(-0.3, 0.4), 1).normalize();
    b.userData.s = r.range(4, 9); b.userData.v = r.range(0.7, 1.1);
    sneeze.add(b);
  }
  sneeze.position.copy(nose.position).add(new THREE.Vector3(0, -2, 6));
  sneeze.visible = false;
  g.add(sneeze);
  const streaks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.4, 0.4, 7), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, depthWrite: false }), 60);
  streaks.frustumCulled = false; streaks.visible = false;
  const sd = Array.from({ length: 60 }, () => ({ x: r.range(-40, 40), y: r.range(-30, 30), ph: r.range(0, 1) }));
  g.add(streaks);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v3 = new THREE.Vector3();

  // Wolken unter und neben dem Kopf
  for (let i = 0; i < 22; i++) {
    const c = P.cloud({ shape: 'normal' });
    c.scale.setScalar(r.range(4, 9));
    c.position.set(r.range(-180, 180), r.range(-200, -110), r.range(-120, 160));
    g.add(c);
  }

  const st = { eye: [0, 0], look: null, shake: 0, inhale: 0, sneeze: -1, breath: 0 };
  const monster = {
    FACE, eyes, nose, state: st,
    eyeWorld: (i = 0) => eyes[i].e.getWorldPosition(new THREE.Vector3()),
    noseWorld: () => nose.getWorldPosition(new THREE.Vector3()),
    reset() { st.eye = [0, 0]; st.look = null; st.shake = 0; st.inhale = 0; st.sneeze = -1; },
  };

  const update = (t) => {
    town.update?.(t);
    eyes.forEach((E, i) => {
      const o = clamp(st.eye[i]);
      // Lid: Unterkante wandert von der Mitte (zu) zum Rand (offen); Höhe schrumpft entsprechend
      const edge = lerp(0, 17.5, o), hUp = 21 - edge, hLo = 21 - lerp(0, 18.5, o);
      E.up.scale.y = hUp / 21; E.up.position.set(0, edge + hUp / 2, 1.2);
      E.lo.scale.y = hLo / 21; E.lo.position.set(0, -(21 - hLo) - hLo / 2, 1.2);
      E.lash.visible = o < 0.15;
      E.lash.position.y = -0.5;
      // Blick zum Ziel
      if (st.look) {
        const d = st.look.clone().sub(E.e.getWorldPosition(v3));
        const k = 1 / Math.max(1, d.length());
        E.look.lerp(new THREE.Vector2(clamp(d.x * k * 2.5, -1, 1) * 7, clamp(d.y * k * 2.5, -1, 1) * 7), 0.25);
      } else E.look.lerp(new THREE.Vector2(Math.sin(t * 0.7) * 3, Math.sin(t * 0.5) * 1.5), 0.1);
      E.iris.position.set(E.look.x, E.look.y, 0.6);
    });
    // Nase: Zittern + Einatmen (Nasenlöcher weiten sich)
    const sh = st.shake;
    nose.position.set(Math.sin(t * 47) * 1.2 * sh, -88 + Math.sin(t * 39) * 0.8 * sh, FACE + 4);
    nose.rotation.z = Math.sin(t * 31) * 0.05 * sh;
    const nost = 1 + st.inhale * 0.9 + sh * 0.3 + Math.sin(t * 1.4) * 0.05;
    nostrils.forEach((n) => n.scale.set(nost, nost * 1.2, 1));
    nose.scale.setScalar(1 + st.inhale * 0.12);
    // Luftstreifen, die in die Nase gesogen werden
    streaks.visible = st.inhale > 0.05;
    if (streaks.visible) {
      sd.forEach((s, i) => {
        const k = (t * 1.6 + s.ph) % 1;
        const z = lerp(140, 10, k);
        v3.set(s.x * (1 - k), s.y * (1 - k), 0).add(nose.position).setZ(nose.position.z + z);
        m4.compose(v3, q, new THREE.Vector3(1, 1, 1 + st.inhale)); streaks.setMatrixAt(i, m4);
      });
      streaks.instanceMatrix.needsUpdate = true;
      streaks.material.opacity = 0.5 * st.inhale;
    }
    // Niesen: riesige Wolke schießt nach vorne
    const u = st.sneeze;
    sneeze.visible = u >= 0 && u < 4;
    if (sneeze.visible) {
      const k = easeOut(clamp(u / 0.9));
      sneeze.children.forEach((b) => {
        b.position.copy(b.userData.d).multiplyScalar(k * 170 * b.userData.v);
        b.scale.setScalar(b.userData.s * (0.6 + k * 3.2));
      });
      puffMat.opacity = 0.95 * (1 - clamp((u - 2.2) / 1.8));
    }
  };
  const anchors = { ...(town.anchors || {}), pizza: [-22, -46, FACE + 70], face: [0, -60, FACE + 120] };
  return { ...town, group: g, update, anchors, monster, size: 46, fogSize: 900, crowdArea: town.crowdArea };
}

// ---------------- Kulisse: Himmel mit schwebender Pizza (vor dem Gesicht) ----------------
// (gleiche Welt wie monsterHead – Leo schwebt vor dem Gesicht)

// ---------------- Effekt: Monster steuern ----------------
/** {eye: [l, r] oder Zahl, eye_to, duration, look: Figur-ID|'camera', shake, inhale, sneeze_at(rel. s)} */
export class Monster {
  constructor(e, ctx) {
    this.m = ctx.set.monster;
    this.t0 = e.t; this.e = e; this.ctx = ctx;
    this.look = e.look;
  }

  update(t) {
    if (!this.m) return;
    const e = this.e, st = this.m.state;
    const u = t - this.t0;
    const arr = (v) => (Array.isArray(v) ? v : [v ?? 0, 0]);
    const a = arr(e.eye), b = e.eye_to != null ? arr(e.eye_to) : a;
    const k = u < 0 ? 0 : easeInOut(clamp(u / (e.duration || 0.6)));
    st.eye = [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
    if (u >= 0 && e.blink_at != null) { // kurzes Augenzucken
      const v = u - e.blink_at;
      if (v > 0 && v < 0.35) st.eye[0] *= Math.abs(Math.cos(v / 0.35 * Math.PI));
    }
    const act = this.look && this.ctx.actor(this.look);
    st.look = act ? act.headWorld() : this.look === 'camera' ? this.ctx.camera.getWorldPosition(new THREE.Vector3()) : null;
    st.shake = u < 0 ? 0 : (e.shake || 0) * clamp(u / 0.4);
    st.inhale = u < 0 || !e.inhale ? 0 : easeInOut(clamp(u / (e.inhale_dur || 2)));
    if (e.inhale && e.sneeze_at != null && u > e.sneeze_at) st.inhale = Math.max(0, 1 - (u - e.sneeze_at) * 4);
    st.sneeze = e.sneeze_at != null && u >= e.sneeze_at ? u - e.sneeze_at : -1;
  }
}

// ---------------- Effekt: Welt dreht sich (Kulisse kippt um einen Drehpunkt) ----------------
/** {from_deg, to_deg, duration, pivot:[x,y,z], axis:'x'|'z', ease} */
export class WorldFlip {
  constructor(e, ctx) {
    this.g = ctx.set.group;
    this.t0 = e.t; this.dur = e.duration || 1.2;
    this.a0 = ((e.from_deg ?? 0) * Math.PI) / 180;
    this.a1 = ((e.to_deg ?? 180) * Math.PI) / 180;
    this.pivot = new THREE.Vector3(...(e.pivot || [0, 10, -10]));
    this.axis = e.axis === 'x' ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1);
    this.ease = e.ease || 'inout';
    this.extra = [...(ctx.extra || [])];
  }

  update(t) {
    const u = clamp((t - this.t0) / this.dur);
    const k = this.ease === 'linear' ? u : this.ease === 'out' ? easeOut(u) : easeInOut(u);
    const a = lerp(this.a0, this.a1, k);
    const q = new THREE.Quaternion().setFromAxisAngle(this.axis, a);
    // Drehung um den Drehpunkt: p' = R (p - c) + c
    this.g.quaternion.copy(q);
    this.g.position.copy(this.pivot).sub(this.pivot.clone().applyQuaternion(q));
  }
}

// ---------------- Effekt: Schwerkraft umgekehrt ----------------
/** Autos und Leute fallen nach oben und drehen sich. {cars, people, duration, speed, pos} */
export class Antigravity {
  constructor(e, ctx) {
    this.t0 = e.t;
    const r = rng(`ag${e.t}`);
    const c = new THREE.Vector3(...(e.pos || [0, 0, -12]));
    const cols = ['#e63946', '#ffbe0b', '#3a86ff', '#2a9d8f', '#f15bb5', '#fb5607', '#8338ec'];
    this.items = [];
    for (let i = 0; i < (e.cars ?? 6); i++) {
      const car = P.car({ color: r.pick(cols), seed: `agc${i}` });
      car.position.set(c.x + r.range(-4, 4), 0, c.z + r.range(-26, 6));
      car.rotation.y = r.chance(0.5) ? Math.PI / 2 : -Math.PI / 2;
      ctx.scene.add(car);
      this.items.push({ o: car, p0: car.position.clone(), r0: car.rotation.clone(), d: r.range(0, 0.6), v: r.range(4, 9), sp: new THREE.Vector3(r.range(-1.5, 1.5), r.range(-1, 1), r.range(-1.5, 1.5)), drift: r.range(-2, 2) });
    }
    if (e.people !== false) {
      for (const a of ctx.others || []) {
        if (e.keep && e.keep.includes(a.c.id)) continue;
        this.items.push({ a, d: r.range(0, 0.8), v: r.range(2.5, 6), sp: new THREE.Vector3(r.range(-2, 2), r.range(-1, 1), r.range(-2, 2)), drift: r.range(-1.5, 1.5) });
      }
    }
  }

  update(t) {
    const u = t - this.t0;
    for (const it of this.items) {
      const v = Math.max(0, u - it.d);
      const h = 0.5 * it.v * v * v + (v > 0 ? 0.3 : 0);
      const o = it.o || it.a.c.root;
      if (it.o) { o.position.copy(it.p0); o.rotation.copy(it.r0); }
      o.position.y += h;
      o.position.x += it.drift * v;
      o.rotation.x += it.sp.x * v; o.rotation.y += it.sp.y * v; o.rotation.z += it.sp.z * v;
      if (it.a && v > 0) it.a.c.pose('float', t);
    }
  }
}

// ---------------- Effekt: Fliege ----------------
/** Fliege summt um den Kopf und landet nach `duration` s auf der Nase. {target, duration} */
export class Fly {
  constructor(e, ctx) {
    this.a = ctx.actor(e.target);
    this.t0 = e.t; this.dur = e.duration ?? 1.5;
    const g = new THREE.Group();
    g.add(block(0.18, 0.14, 0.26, '#1b1b1b', { r: 0.06 }));
    g.add(block(0.14, 0.12, 0.12, '#1b1b1b', { z: 0.17, r: 0.05 }));
    for (const x of [-0.05, 0.05]) g.add(block(0.05, 0.05, 0.03, '#d62828', { x, y: 0.03, z: 0.23, r: 0.01 }));
    const wm = new THREE.MeshStandardMaterial({ color: '#cfefff', transparent: true, opacity: 0.6, roughness: 0.1, side: THREE.DoubleSide });
    this.wings = [-1, 1].map((s) => {
      const w = new THREE.Group();
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.14), wm);
      m.rotation.x = -Math.PI / 2; m.position.x = s * 0.15; w.add(m);
      w.position.y = 0.08; g.add(w); return w;
    });
    g.scale.setScalar(e.scale || 1.3);
    g.visible = false;
    this.g = g;
    ctx.scene.add(g);
  }

  update(t) {
    const u = t - this.t0;
    this.g.visible = !!this.a && u >= 0;
    if (!this.g.visible) return;
    const c = this.a.c;
    const yaw = c.root.rotation.y;
    const fwd = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    const head = this.a.headWorld();
    const nose = head.clone().addScaledVector(fwd, 0.82 * c.look.scale).add(new THREE.Vector3(0, -0.12 * c.look.scale, 0));
    const k = clamp(u / this.dur);
    // Zickzack-Anflug, der sich zur Nase zusammenzieht
    const rad = (1 - easeOut(k)) * 2.6;
    const a = u * 9;
    const p = nose.clone().add(new THREE.Vector3(Math.cos(a) * rad, Math.sin(u * 13) * rad * 0.4 + rad * 0.3, Math.sin(a) * rad * 0.6 + rad * 0.4));
    this.g.position.copy(p);
    if (k < 1) {
      const n = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a) * 0.6);
      this.g.rotation.set(0, Math.atan2(n.x, n.z), 0);
    } else this.g.rotation.set(-0.3, yaw + Math.PI, 0);
    const flap = k < 1 ? Math.sin(t * 160) * 0.8 : (Math.floor(t * 3) % 4 === 0 ? Math.sin(t * 160) * 0.5 : 0.1);
    this.wings[0].rotation.z = flap; this.wings[1].rotation.z = -flap;
  }
}

// ---------------- Effekt: Figur weggepustet / schwebt mit Objekt ----------------
/** Figur (und optional Requisit) wird weggeschleudert. {target, prop, dir:[x,y,z], spin} */
export class BlowAway {
  constructor(e, ctx) {
    this.a = e.target ? ctx.actor(e.target) : null;
    this.p = e.prop ? ctx.prop(e.prop) : null;
    this.t0 = e.t;
    this.dir = new THREE.Vector3(...(e.dir || [0, 6, 30]));
    this.spin = e.spin ?? 6;
    this.p0 = null;
  }

  update(t) {
    const u = t - this.t0;
    if (this.p && !this.p0) this.p0 = this.p.position.clone();
    if (u < 0) { if (this.p && this.p0) this.p.position.copy(this.p0); return; }
    const k = u * u * 0.6 + u * 0.6;
    const off = this.dir.clone().multiplyScalar(k);
    if (this.p) { this.p.position.copy(this.p0).add(off); this.p.rotation.z = u * this.spin * 0.3; }
    if (this.a) {
      this.a.c.root.position.add(off);
      this.a.c.root.rotation.z = u * this.spin;
      this.a.c.root.rotation.x = u * this.spin * 0.4;
      this.a.c.pose('float', t);
    }
  }
}

// ---------------- Effekt: Figur fällt von oben herein und landet federnd ----------------
/** {target, prop?, height, duration} */
export class FallIn {
  constructor(e, ctx) {
    this.a = ctx.actor(e.target);
    this.t0 = e.t; this.dur = e.duration || 0.7; this.h = e.height || 14;
  }

  update(t) {
    if (!this.a) return;
    const u = t - this.t0;
    const root = this.a.c.root;
    if (u < 0) { root.visible = false; return; }
    root.visible = true;
    const k = clamp(u / this.dur);
    root.position.y += (1 - k * k) * this.h;
    root.rotation.z = (1 - k) * 2.5;
    if (k < 1) this.a.c.pose('float', t);
    else { const v = u - this.dur; const sq = Math.exp(-v * 8) * Math.sin(v * 30) * 0.15; root.scale.set(this.a.c.look.scale * (1 + sq), this.a.c.look.scale * (1 - sq), this.a.c.look.scale * (1 + sq)); }
  }
}
