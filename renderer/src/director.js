// Der Regisseur: baut aus episode.json + timings.json (+ cues.json) alle Szenen auf und
// berechnet für jeden Zeitpunkt Figurenposen, Bewegungen, Effekte und Kamera.
import { Grow } from './grow.js';
import { Sneeze } from './sneeze.js';
import { BodySwap } from './bodyswap.js';
import { MapCard, ChestOpen, Sparkle, PropRise } from './treasure.js';
import { Ambient, Fireworks, Speech, Tag, AuraMeter } from './atmos.js';
import { Lava } from './lava.js';
import { LegendRoulette } from './silbon.js';
import { NoteCard, TitleCard } from './notebook.js';
import * as THREE from 'three';
import { Character } from './character.js';
import { addEnvironment } from './environment.js';
import { buildSet } from './sets.js';
import { PROPS } from './props.js';
import { cameraShot } from './camera.js';
import { createEffect } from './effects.js';
import { RankBadge, RankBeam, Appear } from './ranks.js';
import { MoneyBadge, SkyDarken, Land, Explosion, EnergyClash, Disintegrate } from './battle.js';
import { Swap, Throw, SixSevenStream, Hearts, Portal } from './brainrot.js';
import { ComicText, CarCrash } from './comedy.js';
import { Monster, WorldFlip, Antigravity, Fly, BlowAway, FallIn } from './blink.js';
import { SocialHud, Notify, ProfileFrame, Tears, Vanish, Drive } from './social.js';
import { ToyFx, Cctv } from './toys.js';
import { ElevatorFx, HotelDoorFx, TvFx, PhotosFx } from './hotel.js';
import { ShowerFx, StinkFx, DayCard } from './shower.js';
import { ClockFx, EmptyTown, VanishAll, Flicker, GlowEyes, Turn, WindowFrame, PhoneScreen, AlertBanner, Blackout, SecretDoor, LabFx } from './midnight.js';
import { rng, hashString } from './util.js';

const CROWD_IDS = /^(townsfolk|crowd|people|villagers|kids|students|raiders|warriors|vikings|soldiers|guests|brainrots)$/i;
const DEFAULT_LAYOUT = {
  1: ['center'],
  2: ['left', 'right'],
  3: ['left', 'center', 'right'],
  4: ['front_left', 'front_right', 'back_left', 'back_right'],
};
const MOVING = new Set(['walk', 'run']);
// Einstellungen, die eine Gruppe zeigen (Fokus = Bildmitte); alle anderen zielen auf einen Kopf
const GROUP_SHOTS = new Set(['wide', 'medium', 'orbit', 'pan', 'dolly_in', 'dolly_out', 'drone', 'tracking', 'top_down']);

const BLEND = 0.25;

/** Weg nach Zeit t mit Beschleunigungs- und Bremsphase (Trapez-Geschwindigkeit). */
function easedDistance(t, dur, dist) {
  const a = Math.min(0.45, dur / 4);
  const v = dist / Math.max(0.001, dur - a);
  if (t <= 0) return 0;
  if (t < a) return (v * t * t) / (2 * a);
  if (t < dur - a) return v * a / 2 + v * (t - a);
  const tr = Math.max(0, dur - t);
  return dist - (v * tr * tr) / (2 * a);
}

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
    // Aktionswechsel mitten in der Szene (Effekt "action" mit on_word) – mit 0,25 s Überblendung
    let tt = t;
    let prev = null;
    if (this.schedule) {
      this.action = this.baseAction;
      let tPrev = t;
      for (const sw of this.schedule) if (t >= sw.t) { prev = { action: this.action, t: tPrev, since: t - sw.t }; this.action = sw.action; tt = t - sw.t; tPrev = t; }
      if (prev && prev.since > BLEND) prev = null;
    }
    if (MOVING.has(this.action)) {
      // Anfahren und Abbremsen statt konstanter Geschwindigkeit; Schrittphase folgt dem Weg
      const dur = u > 0 ? t / u : 1;
      const dist = this.from.distanceTo(this.to);
      const s = easedDistance(t, dur, dist);
      root.position.lerpVectors(this.from, this.to, dist > 0 ? s / dist : 0);
      const d = new THREE.Vector3().subVectors(this.to, this.from);
      root.rotation.y = Math.atan2(d.x, d.z);
      this.c.walkDistance = s + this.c.seed;
    } else {
      root.position.copy(this.anchor);
      root.rotation.y = this.facing;
      this.c.walkDistance = null;
    }
    if (prev) {
      const wd = this.c.walkDistance;
      if (!MOVING.has(prev.action)) this.c.walkDistance = null;
      this.c.pose(prev.action, prev.t);
      const snap = this.c.capturePose();
      this.c.walkDistance = wd;
      this.c.pose(this.action, tt);
      const k = prev.since / BLEND;
      this.c.blendFrom(snap, k * k * (3 - 2 * k));
    } else this.c.pose(this.action, tt);
  }

  headWorld() {
    const p = this.c.root.position.clone();
    // Hüpfen nur gedämpft mitnehmen: Kopf bleibt im Bild, Kamera wackelt nicht hektisch
    p.y += this.c.headHeight + this.c.body.position.y * this.c.look.scale * 0.75;
    return p;
  }

  chestWorld() {
    return this.c.root.position.clone().setY(3.2 * this.c.look.scale);
  }
}

/** Drehwinkel (um y), mit dem eine Figur bei `from` zu `to` schaut; Figuren schauen in +z. */
const yawTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);

export class Director {
  constructor(episode, timings, cues = null, { aspect = 9 / 16 } = {}) {
    this.episode = episode;
    this.timings = timings;
    this.cues = cues || { effects: [] };
    this.duration = timings.duration;
    this.camera = new THREE.PerspectiveCamera(50, aspect, 0.1, 1000);
    this.cast = Object.fromEntries((episode.cast || []).map((c) => [c.id, c]));
    this.flashes = [];
    this.freezeAt = null;
    const tScenes = Object.fromEntries(timings.scenes.map((s) => [s.id, s]));

    this.scenes = episode.scenes.map((spec, i) => {
      const ts = tScenes[spec.id];
      const start = i === 0 ? 0 : ts.start;
      const next = episode.scenes[i + 1];
      const end = next ? tScenes[next.id].start : this.duration;
      return this.buildScene(spec, ts, start, end);
    });
  }

  buildScene(spec, ts, start, end) {
    const scene = new THREE.Scene();
    const timeOfDay = spec.time_of_day || 'day';
    const set = buildSet(spec.setting, { night: timeOfDay === 'night' });
    const env = addEnvironment(scene, { timeOfDay, interior: set.interior, size: set.size, mood: set.mood, fogSize: set.fogSize });
    if (set.fog) scene.fog = new THREE.Fog(...set.fog);
    scene.add(set.group);

    const actors = [];
    const chars = spec.characters || [];
    const main = chars.filter((c) => !CROWD_IDS.test(c.id));
    const layout = DEFAULT_LAYOUT[Math.min(main.length, 4)] || [];
    main.forEach((ch, i) => {
      const cast = this.cast[ch.id] || {};
      const look = { ...(cast.look || {}), ...(ch.look || {}) };
      const character = new Character(ch.id, { role: cast.role, look, holding: ch.holding });
      const anchorName = ch.position || layout[i] || 'back';
      const anchor = (set.anchors[anchorName] || set.anchors.center).clone();
      if (ch.offset) anchor.add(new THREE.Vector3(...ch.offset));
      const a = new Actor(character, anchor, ch.action, { seed: `${spec.id}:${ch.id}` });
      if (ch.move) { // fester Laufweg relativ zum Anker
        a.from = anchor.clone().add(new THREE.Vector3(ch.move[0][0], 0, ch.move[0][1]));
        a.to = anchor.clone().add(new THREE.Vector3(ch.move[1][0], 0, ch.move[1][1]));
      }
      a.spec = ch;
      actors.push(a);
      scene.add(character.root);
    });

    // Blickrichtungen: explizit (andere Figur / Kamera) oder halb zueinander gedreht
    const byId = Object.fromEntries(actors.map((a) => [a.c.id, a]));
    for (const a of actors) {
      const f = a.spec.facing;
      if (f === 'camera') a.facing = 0;
      else if (typeof f === 'number') a.facing = (f * Math.PI) / 180;
      else if (f && byId[f]) a.facing = (a.action === 'touch' ? 1 : 0.75) * yawTo(a.anchor, byId[f].anchor);
      else if (actors.length > 1) {
        const others = actors.filter((o) => o !== a);
        const c = others.reduce((v, o) => v.add(o.anchor), new THREE.Vector3()).divideScalar(others.length);
        a.facing = 0.45 * yawTo(a.anchor, c);
      }
    }
    const mainCenter = actors.length
      ? actors.reduce((v, a) => v.add(a.anchor), new THREE.Vector3()).divideScalar(actors.length)
      : null;

    // Menschenmenge: schaut zu den Hauptfiguren
    const crowd = [];
    const crowdBadges = [];
    for (const ch of chars.filter((c) => CROWD_IDS.test(c.id))) {
      const r = rng(`crowd:${spec.id}`);
      const n = ch.count || (set.interior ? 6 : 9);
      const area = set.crowdArea || { x: [-13, 13], z: [-11, -3.5] };
      for (let k = 0; k < n; k++) {
        const x = r.range(...area.x);
        const z = r.range(...area.z);
        const cl = (this.cast[ch.id] || {}).look || {};
        const look = {
          accessory: cl.accessory, hair_style: cl.hair_style, face: cl.face, chain: cl.chain && r.chance(0.6) ? cl.chain : undefined,
          beard: cl.beard && r.chance(0.7) ? r.pick(['#4a2c17', '#a33b20', '#e8c07d', '#6b6b6b']) : undefined,
        };
        if (cl.palette === 'neon') { // Brainrot-Bürger: knallbunt, Glupschaugen
          const NEON = ['#7cff4f', '#ff4fd8', '#4fe3ff', '#ffe14d', '#ff8a3d', '#a66bff', '#ff4f6d', '#3dffb0'];
          Object.assign(look, { skin: r.pick(NEON), shirt: r.pick(NEON), pants: r.pick(NEON), face: 'derp',
            hair_style: r.pick(['spiky', 'curly', 'bald', 'spiky']), hair: r.pick(NEON), accessory: r.pick([null, 'cap', 'sunglasses', 'bow', 'glasses']) });
        }
        const role = (this.cast[ch.id] || {}).role || (k % 3 === 0 ? 'kid' : 'adult');
        const character = new Character(`${ch.id}-${hashString(spec.id) % 97}-${k}`, { role, look, holding: ch.holding });
        const action = ch.action === 'walk' && r.chance(0.3) ? 'idle' : (ch.action || 'idle');
        const pos = new THREE.Vector3(x, 0, z);
        const facing = ch.facing === 'camera' ? r.range(-0.1, 0.1) : mainCenter ? 0.8 * yawTo(pos, mainCenter) + r.range(-0.2, 0.2) : r.range(-0.6, 0.6);
        const a = new Actor(character, pos, action, { crowd: true, seed: `${spec.id}:c${k}`, facing });
        if (ch.toward) { // ganze Menge läuft in eine Richtung (z. B. einem Auto hinterher)
          const v = new THREE.Vector3(ch.toward[0], 0, ch.toward[1]).normalize();
          const len = (action === 'run' ? 9 : 5) * r.range(0.8, 1.2);
          a.from = pos.clone().addScaledVector(v, -len);
          a.to = pos.clone().addScaledVector(v, len);
        }
        if (ch.rank) {
          const rk = ch.rank === 'random' ? r.pick(['bronze', 'bronze', 'bronze', 'silver', 'silver', 'gold']) : ch.rank;
          crowdBadges.push(new RankBadge(a, rk, { scale: 0.85, seed: `${spec.id}:cb${k}` }));
        }
        crowd.push(a);
        scene.add(character.root);
      }
    }

    // Requisiten (große Requisiten bestimmen den Bildausschnitt mit)
    const framing = [];
    const propsById = {};
    const propObjs = [];
    const propUpdaters = [];
    for (const p of spec.props || []) {
      const make = PROPS[p.type];
      if (!make) { console.warn(`Unbekanntes Requisit: ${p.type}`); continue; }
      const obj = make({ ...p, seed: `${spec.id}:${p.type}`, night: timeOfDay === 'night' });
      const anchor = set.anchors[p.position || 'back'] || set.anchors.back;
      obj.position.copy(anchor);
      if (p.offset) obj.position.add(new THREE.Vector3(...p.offset));
      if (p.scale) obj.scale.multiplyScalar(p.scale);
      if (p.rotation) obj.rotation.y += (p.rotation * Math.PI) / 180;
      const sitter = /throne|chair|sofa/.test(p.type) && actors.find((a) => a.anchor.distanceTo(obj.position) < 0.5);
      if (sitter && !p.rotation) obj.rotation.y = sitter.facing;
      scene.add(obj);
      propObjs.push(obj);
      if (p.id) propsById[p.id] = obj;
      if (obj.userData.update) propUpdaters.push({ update: obj.userData.update });
      if (!/cloud|coin|throne|helicopter/.test(p.type)) framing.push(obj.position.clone().setY(0));
    }

    scene.traverse((o) => { if (o.isMesh && o.material && o.material.transparent) o.castShadow = false; });

    // Effekte (Zeiten kommen aufgelöst aus cues.json)
    const effects = [...crowdBadges, ...propUpdaters];
    const shakes = [];
    const glitches = [];
    // Rang-Hologramme der Hauptfiguren
    const badges = {};
    const badgeOf = (id) => {
      if (!badges[id] && byId[id]) { badges[id] = new RankBadge(byId[id], byId[id].spec.rank || null, { seed: `${spec.id}:${id}` }); effects.push(badges[id]); }
      return badges[id];
    };
    for (const a of actors) if (a.spec.rank) badgeOf(a.c.id);
    // Geldzähler
    const money = {};
    const moneyOf = (id) => {
      if (!money[id] && byId[id]) { money[id] = new MoneyBadge(byId[id], byId[id].spec.money ?? null, { seed: `${spec.id}:$${id}` }); effects.push(money[id]); }
      return money[id];
    };
    for (const a of actors) if (a.spec.money != null) moneyOf(a.c.id);
    let hud = null;
    const fxCtx = { scene, camera: this.camera, env, set, mainCenter, actor: (id) => byId[id], prop: (id) => propsById[id], extra: propObjs, others: [...actors, ...crowd], crowd, env };
    for (const e of this.cues.effects.filter((x) => x.scene === spec.id)) {
      if (e.type === 'shake') { shakes.push(e.t); continue; }
      if (e.type === 'flash') { this.flashes.push({ t: e.t, dur: e.duration || 0.35, color: e.color || '#ffffff' }); continue; }
      if (e.type === 'freeze') { this.freezeAt = Math.min(this.freezeAt ?? Infinity, e.t); continue; }
      if (e.type === 'glitch') { glitches.push({ t: e.t, dur: e.duration || 0.6 }); continue; }
      if (e.type === 'rank_set') { badgeOf(e.target)?.set(e.t, e.rank); continue; }
      if (e.type === 'rank_steal') {
        const d = e.duration || 0.6;
        badgeOf(e.from)?.set(e.t + 0.1, e.leave || 'unranked');
        badgeOf(e.to)?.set(e.t + d * 0.6, e.rank);
        effects.push(new RankBeam({ ...e, duration: d }, { scene, actor: (id) => byId[id] }));
        continue;
      }
      if (e.type === 'hud') {
        hud ??= new SocialHud(this.camera, { per: e.per || 100, y: e.y ?? 0.74 });
        if (!effects.includes(hud)) effects.push(hud);
        hud.set(e.t, { followers: e.followers, followers_to: e.followers_to, money: e.money, money_to: e.money_to, duration: e.duration, hidden: e.hidden, only: e.only });
        continue;
      }
      if (e.type === 'money_set') {
        moneyOf(e.target)?.set(e.t, { value: e.value, rate: e.rate, mode: e.mode, value_to: e.value_to, duration: e.duration, low_below: e.low_below });
        continue;
      }
      const BATTLE = { sky_black: SkyDarken, land: Land, explosion: Explosion, energy_clash: EnergyClash, disintegrate: Disintegrate,
        swap: Swap, throw: Throw, projectiles: SixSevenStream, hearts: Hearts, portal: Portal, comic_text: ComicText, car_crash: CarCrash,
        notify: Notify, profile: ProfileFrame, tears: Tears, vanish: Vanish, drive: Drive,
        monster: Monster, world_flip: WorldFlip, antigravity: Antigravity, fly: Fly, blow_away: BlowAway, fall_in: FallIn,
        clock: ClockFx, empty_town: EmptyTown, vanish_all: VanishAll, flicker: Flicker, glow_eyes: GlowEyes, turn: Turn,
        window_frame: WindowFrame, phone_screen: PhoneScreen, alert_banner: AlertBanner, blackout: Blackout, secret_door: SecretDoor, lab: LabFx, toy: ToyFx, cctv: Cctv,
        elevator: ElevatorFx, hotel_door: HotelDoorFx, tv: TvFx, photos: PhotosFx, shower: ShowerFx, stink: StinkFx, day_card: DayCard, grow: Grow, sneeze: Sneeze, body_swap: BodySwap, map_card: MapCard, chest_open: ChestOpen, sparkle: Sparkle, prop_rise: PropRise, ambient: Ambient, fireworks: Fireworks, speech: Speech, tag: Tag, aura_meter: AuraMeter, lava: Lava, legend_roulette: LegendRoulette, note_card: NoteCard, title_card: TitleCard };
      if (BATTLE[e.type]) { effects.push(new BATTLE[e.type](e, fxCtx)); continue; }
      if (e.type === 'action') {
        const targets = byId[e.target] ? [byId[e.target]] : (CROWD_IDS.test(e.target) ? crowd : []);
        for (const a of targets) { a.baseAction ??= a.action; (a.schedule ??= []).push({ t: e.t - start, action: e.action }); a.schedule.sort((x, y) => x.t - y.t); }
        continue;
      }
      if (e.type === 'appear') { effects.push(new Appear(e, { actor: (id) => byId[id] })); continue; }
      const fx = createEffect(e, { scene, actor: (id) => byId[id], set, mainCenter });
      if (fx) effects.push(fx);
    }

    if (set.update) effects.push({ update: set.update }); // Passanten, Verkehr, Vögel – nach den Effekten (Monster-Zustand gilt sofort)
    // Einstellungen: eine pro Satz (spec.shots), sonst eine für die ganze Szene
    const shotSpecs = spec.shots && spec.shots.length ? spec.shots : [{ camera: spec.camera || 'wide', focus: spec.focus }];
    const sentenceStarts = (ts.sentences || []).map((s) => s.start);
    // Schnitt pro Satz – oder fest per "at" (Sekunden ab Szenenbeginn) für mehrere Schnitte in einem Satz
    const shots = shotSpecs.filter((sh, i) => i < Math.max(1, sentenceStarts.length) || sh.at != null).map((sh, i) => ({
      camera: sh.camera || spec.camera || 'wide',
      focus: sh.focus || spec.focus,
      path: sh.camera === 'path' ? sh : null,
      dof: sh.dof, handheld: sh.handheld,
      start: i === 0 ? start : Math.min(end - 0.3, Math.max(start, sh.at != null ? start + sh.at : sentenceStarts[i] - 0.04)),
    }));
    shots.forEach((sh, i) => { sh.end = i + 1 < shots.length ? shots[i + 1].start : end; });

    const focusActor = actors.find((a) => a.c.id === spec.focus) || actors[0] || null;
    const hasHud = !!hud;
    return { spec, scene, set, env, hasHud, timeOfDay, actors, crowd, framing, effects, shakes, glitches, shots, byId, start, end, focusActor, seed: (hashString(spec.id) % 1000) / 10 };
  }

  sceneAt(t) {
    for (const s of this.scenes) if (t < s.end) return s;
    return this.scenes[this.scenes.length - 1];
  }

  groupFocus(s) {
    // Bildausschnitt: alle Hauptfiguren + große Requisiten sollen ins Bild; läuft jemand, nur die Figuren
    const moving = s.actors.some((a) => MOVING.has(a.action));
    const pts = [...s.actors.map((a) => a.c.root.position), ...(moving ? [] : s.framing)];
    const focus = new THREE.Vector3(0, 0, -6);
    let spread = 12;
    if (pts.length) {
      let minX = Infinity, maxX = -Infinity;
      for (const p of pts) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); }
      const zs = (s.actors.length ? s.actors.map((a) => a.c.root.position) : pts).map((p) => p.z);
      focus.set((minX + maxX) / 2, 0, zs.reduce((a, b) => a + b, 0) / zs.length);
      spread = maxX - minX + 2.5;
      if (!s.actors.length) spread = Math.max(spread, 12);
    }
    return { focus, spread };
  }

  update(tReal) {
    const cur = this.sceneAt(this.freezeAt != null && tReal >= this.freezeAt ? this.freezeAt : tReal);
    if (cur.set.group.parent !== cur.scene) cur.scene.add(cur.set.group); // geteilte Kulisse umhängen
    cur.set.group.position.set(0, 0, 0); cur.set.group.quaternion.identity(); // evtl. von "world_flip" einer anderen Szene gedreht
    // Standbild: ab "freeze" bleibt alles stehen (Blitz läuft in Echtzeit weiter)
    const frozen = this.freezeAt != null && tReal >= this.freezeAt;
    const t = frozen ? this.freezeAt : tReal;
    const s = this.sceneAt(t);
    const local = Math.max(0, t - s.start);
    const dur = Math.max(0.001, s.end - s.start);
    const u = Math.min(1, local / dur);
    for (const a of s.actors) a.update(local, u);
    for (const a of s.crowd) a.update(local, u);
    for (const c of this.camera.children) if (c.userData.screenFx) c.visible = false; // Bild-Texte anderer Szenen aus
    for (const fx of s.effects) fx.update(t);

    // aktuelle Einstellung
    let shot = s.shots[0];
    for (const sh of s.shots) if (t >= sh.start) shot = sh;
    const st = Math.max(0, t - shot.start);
    const su = Math.min(1, st / Math.max(0.001, shot.end - shot.start));
    const target = (shot.focus && s.byId[shot.focus]) || s.focusActor;

    let { focus, spread } = this.groupFocus(s);
    if (shot.focus && target && GROUP_SHOTS.has(shot.camera)) {
      focus = target.c.root.position.clone();
      spread = 5;
    }
    const head = target ? target.headWorld() : focus.clone().setY(4.7);
    // Riesen im Bild: Gruppeneinstellungen weiter weg und höher
    const tallest = Math.max(0, ...s.actors.map((a) => a.c.headHeight));
    if (GROUP_SHOTS.has(shot.camera) && !(shot.focus && target && target.c.look.scale <= 1.2)) spread = Math.max(spread, tallest * 0.8);
    const cam = cameraShot(shot.camera, { u: su, t: st, dur: shot.end - shot.start, focus, head, spread, interior: s.set.interior, seed: s.seed, path: shot.path, size: target ? target.c.look.scale : 1 });

    if (s.hasHud && shot.camera !== 'path') { // Anzeige oben: Motiv etwas tiefer ins Bild setzen
      const d = cam.pos.distanceTo(cam.look);
      cam.look.y += d * Math.tan((cam.fov * Math.PI) / 360) * 0.2;
    }
        if (GROUP_SHOTS.has(shot.camera) && tallest > 8) { cam.look.y += (tallest - 6) * 0.4; cam.pos.y += (tallest - 6) * 0.3; }
    // Kamerawackeln bei Einschlägen
    let shake = 0;
    for (const t0 of s.shakes) if (t >= t0 && t < t0 + 0.7) shake = Math.max(shake, Math.exp(-(t - t0) / 0.16));
    if (shake > 0) {
      cam.pos.x += Math.sin(t * 91) * 0.35 * shake;
      cam.pos.y += Math.sin(t * 77 + 1) * 0.3 * shake;
    }
    // digitaler Glitch: sprunghafte Kamera, farbige Störstreifen vor der Linse
    let glitch = 0;
    for (const g of s.glitches) if (t >= g.t && t < g.t + g.dur) glitch = 1 - (t - g.t) / g.dur * 0.5;
    const gr = rng(`glitch${Math.floor(t * 24)}`);
    if (glitch > 0) {
      cam.pos.x += gr.range(-0.6, 0.6) * glitch;
      cam.pos.y += gr.range(-0.4, 0.4) * glitch;
      cam.fov *= 1 + gr.range(-0.12, 0.12) * glitch;
    }
    // Handkamera: kaum merkliches, weiches Schweben (Stil-Leitfaden) – nie ganz starr
    const hd = cam.pos.distanceTo(cam.look);
    if (shot.handheld !== false && !frozen) {
      const hs = s.seed + shot.start * 3.1;
      const amp = Math.min(0.12, 0.006 * hd + 0.02);
      cam.pos.x += (Math.sin(t * 0.9 + hs) * 0.6 + Math.sin(t * 2.3 + hs * 2) * 0.4) * amp;
      cam.pos.y += (Math.sin(t * 1.1 + hs * 3) * 0.6 + Math.sin(t * 2.9 + hs) * 0.4) * amp * 0.7;
      cam.roll = (cam.roll || 0) + Math.sin(t * 0.7 + hs * 1.7) * 0.006;
    }
    // Tiefenschärfe: Fokus auf das Motiv, Stärke abhängig vom Abstand (nah = Hintergrund weich)
    const dofFocus = Math.max(1.5, hd);
    this.dof = shot.dof === false ? { focus: dofFocus, strength: 0 }
      : { focus: dofFocus, strength: typeof shot.dof === 'number' ? shot.dof : Math.min(11, Math.max(0, 70 / dofFocus - 1.5)) };
    this.updateGlitchOverlay(s, glitch, gr);
    this.updateFlash(s, tReal);
    s.frozen = frozen;
    this.camera.position.copy(cam.pos);
    this.camera.lookAt(cam.look);
    if (cam.roll) this.camera.rotateZ(cam.roll);
    if (shake > 0) this.camera.rotateZ(Math.sin(t * 63) * 0.04 * shake);
    if (glitch > 0 && gr.chance(0.5)) this.camera.rotateZ(gr.range(-0.08, 0.08));
    this.camera.fov = cam.fov;
    this.camera.updateProjectionMatrix();
    // Bild-Overlays (Anzeige, Benachrichtigungen, Texte) mit der endgültigen Brennweite neu ausrichten
    for (const fx of s.effects) if (fx.screenFx) fx.update(t);
    return { scene: s.scene, camera: this.camera, current: s };
  }

  updateFlash(s, t) {
    if (!this.flashPlane) {
      this.flashPlane = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false }));
      this.flashPlane.renderOrder = 120;
      this.flashPlane.frustumCulled = false;
      this.flashPlane.position.z = -1;
      this.camera.add(this.flashPlane);
    }
    if (this.camera.parent !== s.scene) s.scene.add(this.camera);
    let a = 0, col = '#ffffff';
    for (const f of this.flashes) if (t >= f.t && t < f.t + f.dur) { const k = 1 - (t - f.t) / f.dur; if (k > a) { a = k; col = f.color; } }
    this.flashPlane.visible = a > 0;
    this.flashPlane.material.opacity = Math.pow(a, 1.5) * 0.92;
    this.flashPlane.material.color.set(col);
  }

  updateGlitchOverlay(s, glitch, r) {
    if (!this.glitchBars) {
      this.glitchBars = Array.from({ length: 9 }, (_, i) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({
          color: ['#00f0ff', '#ff2bd6', '#ffffff'][i % 3], transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, fog: false,
        }));
        m.renderOrder = 100;
        m.frustumCulled = false;
        this.camera.add(m);
        return m;
      });
    }
    if (this.camera.parent !== s.scene) s.scene.add(this.camera);
    const h = 2 * Math.tan((this.camera.fov * Math.PI) / 360); // Bildhöhe bei Abstand 1
    for (const m of this.glitchBars) {
      m.visible = glitch > 0 && r.chance(0.75);
      if (!m.visible) continue;
      m.position.set(r.range(-0.3, 0.3) * h * this.camera.aspect, r.range(-0.5, 0.5) * h, -1);
      m.scale.set(r.range(0.3, 1.2) * h * this.camera.aspect, r.range(0.01, 0.07) * h, 1);
      m.material.opacity = r.range(0.25, 0.7) * glitch;
    }
  }

  summary() {
    return {
      duration: this.duration,
      scenes: this.scenes.map((s) => ({ id: s.spec.id, set: s.set.name, start: +s.start.toFixed(3), end: +s.end.toFixed(3), actors: s.actors.length, crowd: s.crowd.length, shots: s.shots.length, effects: s.effects.length })),
    };
  }
}
