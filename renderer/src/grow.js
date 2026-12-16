// Größe einer Figur federnd ändern: {type: "grow", target, to (Skalierung), duration}
import { clamp } from './util.js';

const elastic = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : 1 - Math.pow(2, -9 * k) * Math.cos(k * Math.PI * 3.2));

export class Grow {
  constructor(e, ctx) {
    this.a = ctx.actor(e.target);
    this.t0 = e.t; this.dur = e.duration || 1.2;
    this.to = e.to ?? 1;
    this.from = this.a ? this.a.c.look.scale : 1;
  }

  update(t) {
    if (!this.a || t < this.t0) return;
    const k = elastic(clamp((t - this.t0) / this.dur));
    const s = this.from + (this.to - this.from) * k;
    this.a.c.root.scale.setScalar(Math.max(0.05, s));
    this.a.c.look.scale = Math.max(0.05, s);
  }
}
