// Der Regisseur: baut aus episode.json + timings.json alle Szenen auf und
// berechnet für jeden Zeitpunkt Figurenposen, Bewegungen und Kamera.
import * as THREE from 'three';
import { Character } from './character.js';
import { addEnvironment } from './environment.js';
import { buildSet } from './sets.js';
import { PROPS } from './props.js';
import { cameraShot } from './camera.js';
import { rng, hashString } from './util.js';

const CROWD_IDS = /^(townsfolk|crowd|people|villagers|kids|students|raiders|warriors|vikings|soldiers|guests)$/i;
const DEFAULT_LAYOUT = {
  1: ['center'],
  2: ['left', 'right'],
  3: ['left', 'center', 'right'],
  4: ['front_left', 'front_right', 'back_left', 'back_right'],
};
const MOVING = new Set(['walk', 'run']);

class Actor {
  constructor(character, anchor, action, { crowd = false, seed = 'a', facing = null } = {}) {
    this.c = character;
    this.anchor = anchor.clone();
    this.action = action || 'idle';
    this.crowd = crowd;
    const r = rng(seed);
    // Laufweg: diagonal Richtung Kamera (3/4-Ansicht wirkt besser als reines Profil)
    const dir = r.chance(0.5) ? 1 : -1;
    const len = this.action === 'run' ? 9 : 5;
    this.from = this.anchor.clone().add(new THREE.Vector3(-dir * len, 0, -len * 0.8));
    this.to = this.anchor.clone().add(new THREE.Vector3(dir * len, 0, len * 0.4));
    if (crowd) { this.from.x -= dir * 4; this.to.x += dir * 4; }
    this.facing = facing ?? -this.anchor.x * 0.04;
  }

  update(t, u) {
    const root = this.c.root;
    if (MOVING.has(this.action)) {
      root.position.lerpVectors(this.from, this.to, u);
      const d = new THREE.Vector3().subVectors(this.to, this.from);
      root.rotation.y = Math.atan2(d.x, d.z);
    } else {
      root.position.copy(this.anchor);
      root.rotation.y = this.facing;
    }
    this.c.pose(this.action, t);
  }

  headWorld() {
    const p = this.c.root.position.clone();
    // Hüpfen nur gedämpft mitnehmen: Kopf bleibt im Bild, Kamera wackelt nicht hektisch
    p.y += this.c.headHeight + this.c.body.position.y * this.c.look.scale * 0.75;
    return p;
  }
}

export class Director {
  constructor(episode, timings, { aspect = 9 / 16 } = {}) {
    this.episode = episode;
    this.timings = timings;
    this.duration = timings.duration;
    this.camera = new THREE.PerspectiveCamera(50, aspect, 0.1, 1000);
    this.cast = Object.fromEntries((episode.cast || []).map((c) => [c.id, c]));
    const tScenes = Object.fromEntries(timings.scenes.map((s) => [s.id, s]));

    this.scenes = episode.scenes.map((spec, i) => {
      const ts = tScenes[spec.id];
      const start = i === 0 ? 0 : ts.start;
      const next = episode.scenes[i + 1];
      const end = next ? tScenes[next.id].start : this.duration;
      return this.buildScene(spec, start, end, i);
    });
  }

  buildScene(spec, start, end, index) {
    const scene = new THREE.Scene();
    const timeOfDay = spec.time_of_day || 'day';
    const set = buildSet(spec.setting, { night: timeOfDay === 'night' });
    addEnvironment(scene, { timeOfDay, interior: set.interior, size: set.size });
    scene.add(set.group);

    const actors = [];
    const chars = spec.characters || [];
    const main = chars.filter((c) => !CROWD_IDS.test(c.id));
    const layout = DEFAULT_LAYOUT[Math.min(main.length, 4)] || [];
    main.forEach((ch, i) => {
      const cast = this.cast[ch.id] || {};
      const character = new Character(ch.id, { role: cast.role, look: cast.look, holding: ch.holding });
      const anchorName = ch.position || layout[i] || 'back';
      const anchor = set.anchors[anchorName] || set.anchors.center;
      const a = new Actor(character, anchor, ch.action, { seed: `${spec.id}:${ch.id}` });
      actors.push(a);
      scene.add(character.root);
    });

    // Menschenmenge im Hintergrund
    const crowd = [];
    for (const ch of chars.filter((c) => CROWD_IDS.test(c.id))) {
      const r = rng(`crowd:${spec.id}`);
      const n = set.interior ? 6 : 9;
      for (let k = 0; k < n; k++) {
        const x = r.range(-13, 13);
        const z = r.range(-11, -3.5);
        // Menge: Aussehen aus cast (z. B. alle mit Helm), Farben pro Person zufällig
        const cl = (this.cast[ch.id] || {}).look || {};
        const look = { accessory: cl.accessory, hair_style: cl.hair_style, face: cl.face, beard: cl.beard && r.chance(0.7) ? r.pick(['#4a2c17', '#a33b20', '#e8c07d', '#6b6b6b']) : undefined };
        const role = (this.cast[ch.id] || {}).role || (k % 3 === 0 ? 'kid' : 'adult');
        const character = new Character(`${ch.id}-${hashString(spec.id) % 97}-${k}`, { role, look, holding: ch.holding });
        const action = ch.action === 'walk' && r.chance(0.3) ? 'idle' : (ch.action || 'idle');
        const a = new Actor(character, new THREE.Vector3(x, 0, z), action, { crowd: true, seed: `${spec.id}:c${k}`, facing: r.range(-0.6, 0.6) });
        crowd.push(a);
        scene.add(character.root);
      }
    }

    // Requisiten (große Requisiten bestimmen den Bildausschnitt mit)
    const framing = [];
    for (const p of spec.props || []) {
      const make = PROPS[p.type];
      if (!make) { console.warn(`Unbekanntes Requisit: ${p.type}`); continue; }
      const obj = make({ ...p, seed: `${spec.id}:${p.type}` });
      const anchor = set.anchors[p.position || 'back'] || set.anchors.back;
      obj.position.copy(anchor);
      if (p.offset) obj.position.add(new THREE.Vector3(...p.offset));
      if (p.scale) obj.scale.multiplyScalar(p.scale);
      if (p.rotation) obj.rotation.y += (p.rotation * Math.PI) / 180;
      scene.add(obj);
      if (!/cloud|coin/.test(p.type)) framing.push(obj.position.clone().setY(0));
    }

    // Schärfere Schatten: Schattenkamera auf die Spielfläche zentrieren
    scene.traverse((o) => { if (o.isMesh && o.material && o.material.transparent) o.castShadow = false; });

    const focusId = spec.focus;
    const focusActor = actors.find((a) => a.c.id === focusId) || actors[0] || null;
    return { spec, scene, set, actors, crowd, framing, start, end, focusActor, seed: (hashString(spec.id) % 1000) / 10 };
  }

  sceneAt(t) {
    for (const s of this.scenes) if (t < s.end) return s;
    return this.scenes[this.scenes.length - 1];
  }

  update(t) {
    const s = this.sceneAt(t);
    const local = Math.max(0, t - s.start);
    const dur = Math.max(0.001, s.end - s.start);
    const u = Math.min(1, local / dur);
    for (const a of s.actors) a.update(local, u);
    for (const a of s.crowd) a.update(local, u);

    // Bildausschnitt: alle Hauptfiguren + große Requisiten sollen ins Bild
    // Läuft eine Hauptfigur, folgt die Kamera nur den Figuren
    const moving = s.actors.some((a) => MOVING.has(a.action));
    const pts = [...s.actors.map((a) => a.c.root.position), ...(moving ? [] : s.framing)];
    const focus = new THREE.Vector3(0, 0, -6);
    let spread = 12; // ohne Hauptfigur: Überblick über den Ort
    if (pts.length) {
      let minX = Infinity, maxX = -Infinity;
      for (const p of pts) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); }
      const zs = (s.actors.length ? s.actors.map((a) => a.c.root.position) : pts).map((p) => p.z);
      focus.set((minX + maxX) / 2, 0, zs.reduce((a, b) => a + b, 0) / zs.length);
      spread = maxX - minX + 2.5;
      if (!s.actors.length) spread = Math.max(spread, 12);
    }
    const head = s.focusActor ? s.focusActor.headWorld() : focus.clone().setY(4.7);
    const shot = cameraShot(s.spec.camera || 'wide', { u, t: local, dur, focus, head, spread, interior: s.set.interior, seed: s.seed });
    this.camera.position.copy(shot.pos);
    this.camera.lookAt(shot.look);
    if (this.camera.fov !== shot.fov) {
      this.camera.fov = shot.fov;
    }
    this.camera.updateProjectionMatrix();
    return { scene: s.scene, camera: this.camera };
  }

  summary() {
    return {
      duration: this.duration,
      scenes: this.scenes.map((s) => ({ id: s.spec.id, set: s.set.name, start: +s.start.toFixed(3), end: +s.end.toFixed(3), actors: s.actors.length, crowd: s.crowd.length })),
    };
  }
}
