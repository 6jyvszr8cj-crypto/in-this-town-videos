// Effekte für Part 2: Geldzähler über dem Kopf, schwarzer Himmel, Helikopter-Landung,
// Energie-Duell (Gold gegen Schwarz), Explosionen und die verschwindende Stadt.
import * as THREE from 'three';
import { rng, clamp, easeOut, easeInOut, lerp } from './util.js';
import { drawBadge } from './ranks.js';

const add = (color, opacity = 1) => new THREE.MeshBasicMaterial({
  color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false,
});

// ---------------- Geldzähler ----------------
const fmt = (v) => '$' + Math.max(0, Math.round(v)).toLocaleString('en-US');

/** Schwebender Kontostand über einer Figur. Ereignisse: {t, value?, rate?, mode?: 'infinite'|'hidden'}. */
export class MoneyBadge {
  constructor(actor, initial, { seed = 'm' } = {}) {
    this.actor = actor;
    this.events = [{ t: -1e9, value: initial ?? 0, rate: 0, mode: initial == null ? 'hidden' : 'normal' }];
    this.seed = rng(seed)() * 10;
    this.canvas = document.createElement('canvas');
    this.canvas.width = 768; this.canvas.height = 224;
    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.mat = new THREE.SpriteMaterial({ map: this.tex, transparent: true, depthWrite: false, fog: false });
    this.mat.toneMapped = false;
    this.sprite = new THREE.Sprite(this.mat);
    this.sprite.center.set(0.5, 0);
    this.sprite.renderOrder = 10;
    actor.c.root.add(this.sprite);
    this.shown = null;
  }

  set(t, ev) {
    this.events.push({ t, ...ev });
    this.events.sort((a, b) => a.t - b.t);
  }

  state(t) {
    let v = 0, rate = 0, mode = 'normal', t0 = 0, last = null, tween = null;
    for (const e of this.events) {
      if (e.t > t) break;
      let cur = v - rate * (t0 === e.t ? 0 : (e.t - t0));
      if (tween) { cur = tween.from + (tween.to - tween.from) * easeOut(clamp((e.t - tween.t0) / tween.dur)); tween = null; }
      v = e.value ?? cur;
      rate = e.rate ?? (e.value != null || e.value_to != null ? 0 : rate);
      if (e.value_to != null) { tween = { from: cur, to: e.value_to, t0: e.t, dur: e.duration || 1.2 }; v = cur; rate = 0; }
      mode = e.mode || (e.value != null || e.rate != null || e.value_to != null ? 'normal' : mode);
      if (e.low_below != null) this.lowBelow = e.low_below;
      t0 = e.t; last = e;
    }
    const value = tween ? tween.from + (tween.to - tween.from) * easeOut(clamp((t - tween.t0) / tween.dur)) : Math.max(0, v - rate * (t - t0));
    return { value, mode, since: t - (last ? last.t : -1e9), draining: rate > 0, counting: !!tween && t - tween.t0 < tween.dur };
  }

  update(t) {
    const st = this.state(t);
    this.sprite.visible = st.mode !== 'hidden';
    if (!this.sprite.visible) return;
    const inf = st.mode === 'infinite';
    const minus = st.mode === 'minus_infinite';
    const low = !inf && (minus || st.value < (this.lowBelow ?? 3e6));
    const key = inf ? 'INF' : minus ? 'MINF' : fmt(st.value) + (low ? 'r' : '');
    if (key !== this.shown) {
      drawBadge(this.canvas, inf
        ? { label: '∞ INFINITE', color: '#fff3b0', accent: '#ffcc33', shape: 'coin', caption: 'MONEY' }
        : minus ? { label: '-∞ DOLLARS', color: '#ff3b3b', accent: '#ff3b3b', shape: 'coin', caption: 'BANK ACCOUNT' }
          : { label: fmt(st.value), color: low ? '#ff3b3b' : '#ffcc33', shape: 'coin', caption: 'MONEY' });
      this.tex.needsUpdate = true;
      this.shown = key;
    }
    const pop = (st.since < 0.4 ? 1 + 0.4 * Math.sin(Math.PI * st.since / 0.4) : 1) * (st.counting ? 1.08 + Math.sin(t * 40) * 0.04 : 1) * (minus ? 1.25 : 1);
    const shake = st.draining || minus ? Math.sin(t * 60) * (minus ? 0.12 : 0.06) : 0;
    const w = 3.6 * pop;
    this.sprite.scale.set(w, w * 224 / 768, 1);
    this.mat.color.setScalar(st.since < 0.3 ? 2 : 1);
    const c = this.actor.c;
    const top = c.headHeight / c.look.scale + 1.15 + (c.look.accessory === 'crown' || c.look.accessory === 'top_hat' ? 0.9 : 0);
    this.sprite.position.set(shake, top + 0.55 + Math.sin(t * 2.1 + this.seed) * 0.08, 0);
  }
}

// ---------------- Himmel wird schwarz ----------------
export class SkyDarken {
  constructor(e, ctx) {
    this.env = ctx.env; this.scene = ctx.scene;
    this.t0 = e.t; this.dur = e.duration || 1.2;
    const env = this.env;
    this.from = {
      top: env.sky ? env.sky.material.uniforms.top.value.clone() : null,
      bottom: env.sky ? env.sky.material.uniforms.bottom.value.clone() : null,
      fog: this.scene.fog ? this.scene.fog.color.clone() : null,
      sunI: env.sun.intensity, hemiI: env.hemi.intensity, fillI: env.fill ? env.fill.intensity : 0,
    };
    this.toTop = new THREE.Color('#000000');
    this.toBottom = new THREE.Color('#2a1a05');
  }

  update(t) {
    const k = easeInOut(clamp((t - this.t0) / this.dur));
    const env = this.env, f = this.from;
    if (env.sky) {
      env.sky.material.uniforms.top.value.copy(f.top).lerp(this.toTop, k);
      env.sky.material.uniforms.bottom.value.copy(f.bottom).lerp(this.toBottom, k);
    }
    if (this.scene.fog) this.scene.fog.color.copy(f.fog).lerp(new THREE.Color('#0a0703'), k);
    env.sun.intensity = lerp(f.sunI, f.sunI * 0.35, k);
    env.hemi.intensity = lerp(f.hemiI, f.hemiI * 0.4, k);
    if (env.fill) env.fill.intensity = lerp(f.fillI, f.fillI * 1.4, k);
  }
}

// ---------------- Helikopter-Landung ----------------
export class Land {
  constructor(e, ctx) {
    this.obj = ctx.prop(e.target);
    if (!this.obj) return;
    this.t0 = e.t; this.dur = e.duration || 2.5;
    this.y1 = this.obj.position.y;
    this.y0 = this.y1 + (e.height || 40);
  }

  update(t) {
    if (!this.obj) return;
    const k = easeOut(clamp((t - this.t0) / this.dur));
    this.obj.position.y = lerp(this.y0, this.y1, k);
    this.obj.rotation.z = (1 - k) * 0.12 * Math.sin(t * 3);
  }
}

// ---------------- Explosion ----------------
export class Explosion {
  constructor(e, ctx) {
    this.t0 = e.t;
    const a = e.target && ctx.actor(e.target);
    this.pos = a ? a.c.root.position.clone().setY(3) : new THREE.Vector3(...(e.pos || [0, 4, -12]));
    if (e.offset) this.pos.add(new THREE.Vector3(...e.offset));
    const s = e.scale || 1;
    const col = new THREE.Color(e.color || '#ffcc33');
    this.s = s;
    this.group = new THREE.Group();
    this.group.position.copy(this.pos);
    this.core = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), add('#ffffff', 1));
    this.shell = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), add(col, 0.8));
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.0, 64), add(col, 1));
    this.ring.rotation.x = -Math.PI / 2;
    this.group.add(this.core, this.shell, this.ring);
    const r = rng(`ex:${e.t}`);
    const geo = new THREE.BoxGeometry(0.3, 0.3, 0.3);
    this.debris = Array.from({ length: 30 }, () => {
      const m = new THREE.Mesh(geo, add(r.chance(0.5) ? col : '#ffffff', 1));
      const d = new THREE.Vector3(r.range(-1, 1), r.range(-0.2, 1), r.range(-1, 1)).normalize().multiplyScalar(r.range(6, 14) * s);
      m.userData = { d };
      this.group.add(m);
      return m;
    });
    this.light = new THREE.PointLight(col, 0, 40 * s, 1.3);
    this.group.add(this.light);
    this.group.visible = false;
    ctx.scene.add(this.group);
  }

  update(t) {
    const lt = t - this.t0;
    this.group.visible = lt >= 0 && lt < 1.4;
    if (!this.group.visible) return;
    const k = easeOut(clamp(lt / 0.5));
    const s = this.s;
    this.core.scale.setScalar((0.5 + 2.5 * k) * s * (1 - clamp(lt / 0.6)));
    this.shell.scale.setScalar((1 + 5 * k) * s);
    this.shell.material.opacity = 0.8 * (1 - clamp(lt / 0.9));
    this.ring.scale.setScalar((1 + 14 * easeOut(clamp(lt / 0.8))) * s);
    this.ring.material.opacity = 1 - clamp(lt / 0.8);
    for (const m of this.debris) {
      m.position.copy(m.userData.d).multiplyScalar(easeOut(clamp(lt / 1.2)));
      m.position.y -= lt * lt * 3;
      m.rotation.set(lt * 8, lt * 6, 0);
      m.material.opacity = 1 - clamp(lt / 1.4);
    }
    this.light.intensity = 300 * s * (1 - clamp(lt / 0.8));
  }
}

// ---------------- Energie-Duell: Gold gegen Schwarz ----------------
export class EnergyClash {
  constructor(e, ctx) {
    this.a = ctx.actor(e.from); this.b = ctx.actor(e.to);
    if (!this.a || !this.b) return;
    this.t0 = e.t; this.end = e.t + (e.duration || 4);
    this.bias = e.bias ?? 0; // >0: Gold drückt, <0: Schwarz drückt
    this.group = new THREE.Group();
    const beam = (color, dark) => {
      const g = new THREE.Group();
      const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 1, 20, 1, true), add(color, 0.55));
      const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 1, 12, 1, true),
        dark ? new THREE.MeshBasicMaterial({ color: '#050008', fog: false }) : add('#ffffff', 1));
      g.add(outer, inner);
      this.group.add(g);
      return g;
    };
    this.gold = beam('#ffcc33', false);
    this.black = beam('#8a2be2', true);
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), add('#ffffff', 0.9));
    this.halo = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), add('#ffb703', 0.35));
    this.group.add(this.ball, this.halo);
    const r = rng(`clash:${e.t}`);
    const geo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
    this.sparks = Array.from({ length: 40 }, () => {
      const m = new THREE.Mesh(geo, add(r.chance(0.5) ? '#ffcc33' : '#b06bff', 1));
      m.userData = { d: new THREE.Vector3(r.range(-1, 1), r.range(-1, 1), r.range(-1, 1)).normalize(), ph: r(), sp: r.range(0.8, 1.6) };
      this.group.add(m);
      return m;
    });
    this.light = new THREE.PointLight('#ffcc33', 0, 30, 1.3);
    this.group.add(this.light);
    this.group.visible = false;
    ctx.scene.add(this.group);
  }

  place(mesh, p, q) {
    const d = new THREE.Vector3().subVectors(q, p);
    mesh.position.copy(p).add(q).multiplyScalar(0.5);
    mesh.scale.set(1, d.length(), 1);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  }

  update(t) {
    if (!this.group) return;
    const on = t >= this.t0 && t < this.end;
    this.group.visible = on;
    if (!on) return;
    const lt = t - this.t0;
    const grow = easeOut(clamp(lt / 0.35));
    const pa = this.a.c.root.position.clone().setY(3.4), pb = this.b.c.root.position.clone().setY(3.4);
    const mix = clamp(0.5 + this.bias * clamp(lt / (this.end - this.t0)) + 0.06 * Math.sin(lt * 7), 0.1, 0.9);
    const mid = pa.clone().lerp(pb, mix);
    const ga = pa.clone().lerp(mid, grow), gb = pb.clone().lerp(mid, grow);
    this.place(this.gold, pa, ga);
    this.place(this.black, pb, gb);
    const pulse = 1 + 0.25 * Math.sin(lt * 23);
    for (const g of [this.gold, this.black]) g.children[0].scale.x = g.children[0].scale.z = pulse;
    this.ball.position.copy(mid); this.halo.position.copy(mid);
    this.ball.scale.setScalar(grow * (0.9 + 0.3 * Math.sin(lt * 31)));
    this.halo.scale.setScalar(grow * 2.4 * pulse);
    for (const m of this.sparks) {
      const d = m.userData;
      const p = (lt * d.sp + d.ph) % 1;
      m.position.copy(mid).addScaledVector(d.d, p * 4.5);
      m.material.opacity = 1 - p;
    }
    this.light.position.copy(mid);
    this.light.intensity = 120 * grow * pulse;
  }
}

// ---------------- Die Stadt verschwindet ----------------
export class Disintegrate {
  constructor(e, ctx) {
    this.t0 = e.t; this.dur = e.duration || 5; this.p0 = e.start_progress || 0;
    const center = ctx.mainCenter || new THREE.Vector3();
    const keep = new Set(e.keep || []);
    const r = rng(`dis:${e.t}`);
    // alle Teile des Sets (+ Requisiten, Nebenfiguren) – von weit weg nach nah
    const items = [];
    for (const o of ctx.set.group.children) items.push(o);
    for (const o of ctx.extra || []) items.push(o);
    const kept = (id) => [...keep].some((k) => id === k || id.startsWith(`${k}-`));
    for (const a of ctx.others || []) if (!kept(a.c.id)) items.push(a.c.root);
    const dist = items.map((o) => o.getWorldPosition(new THREE.Vector3()).distanceTo(center));
    const maxD = Math.max(1, ...dist);
    this.items = items.map((o, i) => {
      const big = o.geometry && o.geometry.type === 'PlaneGeometry' && dist[i] < 1; // Boden zuletzt
      return { o, s0: o.scale.clone(), at: big ? 0.92 : clamp(1 - dist[i] / maxD) * 0.15 + (1 - clamp(dist[i] / maxD)) * 0.7 + r.range(0, 0.1) };
    });
    // Pixel, die aufsteigen
    const n = 220;
    this.px = new THREE.InstancedMesh(new THREE.BoxGeometry(0.35, 0.35, 0.35), add('#ffe28a', 0.9), n);
    this.px.frustumCulled = false;
    this.pd = Array.from({ length: n }, () => ({ x: center.x + r.range(-30, 30), z: center.z + r.range(-40, 8), y0: r.range(0, 12), v: r.range(2, 6), d: r.range(0, 0.9) }));
    this.m4 = new THREE.Matrix4();
    this.px.visible = false;
    ctx.scene.add(this.px);
  }

  update(t) {
    const p = this.p0 + (t - this.t0) / this.dur;
    for (const it of this.items) {
      const k = clamp((p - it.at) / 0.12);
      if (p < it.at - 0.02) { it.o.visible = true; it.o.scale.copy(it.s0); continue; }
      const flick = k < 1 && Math.floor(t * 30) % 3 === 0 ? 0 : 1;
      it.o.visible = k < 1 && !!flick;
      it.o.scale.set(it.s0.x * (1 - k * 0.6), it.s0.y * (1 - k), it.s0.z * (1 - k * 0.6));
    }
    this.px.visible = p > 0;
    if (!this.px.visible) return;
    this.pd.forEach((d, i) => {
      const lt = Math.max(0, p - d.d) * this.dur;
      const y = d.y0 + lt * d.v;
      const s = p > d.d ? 1 - clamp(lt / 3) : 0;
      this.m4.makeScale(s, s, s).setPosition(d.x, y, d.z);
      this.px.setMatrixAt(i, this.m4);
    });
    this.px.instanceMatrix.needsUpdate = true;
  }
}
