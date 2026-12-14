// Einstiegspunkt im Browser. Node steuert über window.__itt:
//   setup(episode, timings, opts, cues) → baut alle Szenen
//   frame(t)                      → rendert Zeitpunkt t (Sekunden) und gibt ein PNG (data-URL) zurück
//   lab(kind)                     → Testbilder (Figuren-Aufstellung usw.)
import * as THREE from 'three';
import { Director } from './director.js';
import { Character } from './character.js';
import { addEnvironment } from './environment.js';
import { block } from './util.js';

let renderer;

function makeRenderer(width, height, { antialias = true, shadows = true } = {}) {
  if (renderer) {
    renderer.dispose();
    renderer.domElement.remove();
  }
  renderer = new THREE.WebGLRenderer({ antialias, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = shadows;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  document.body.appendChild(renderer.domElement);
  return renderer;
}

const snapshot = () => renderer.domElement.toDataURL('image/png');

let director = null;

window.__itt = {
  loaded: true,
  revision: THREE.REVISION,

  setup(episode, timings, opts = {}, cues = null) {
    const { width = 1080, height = 1920, antialias = true, shadows = true } = opts;
    makeRenderer(width, height, { antialias, shadows });
    director = new Director(episode, timings, cues, { aspect: width / height });
    return director.summary();
  },

  frame(t) {
    const { scene, camera } = director.update(t);
    renderer.render(scene, camera);
    return snapshot();
  },

  /** Testbild: alle Aktionen nebeneinander. */
  lab(kind = 'characters', t = 0.4) {
    makeRenderer(1080, 1920);
    const scene = new THREE.Scene();
    addEnvironment(scene, { timeOfDay: 'day', size: 20 });
    const ground = block(80, 1, 80, '#8fd16a', { y: -0.5, r: 0 });
    scene.add(ground);
    const actions = ['idle', 'walk', 'wave', 'point', 'jump', 'shocked', 'talk', 'laugh', 'angry', 'sad', 'cheer', 'dance'];
    const roles = ['kid', 'mayor', 'mom', 'teacher', 'kid', 'dad', 'grandpa', 'girl', 'boss', 'kid', 'fan', 'kid'];
    const looks = [{}, { accessory: 'top_hat' }, { hair_style: 'long' }, { accessory: 'glasses' }, {}, { hair_style: 'cap' }, {}, { hair_style: 'ponytail', accessory: 'bow' }, {}, {}, { accessory: 'crown' }, { hair_style: 'curly' }];
    actions.forEach((a, i) => {
      const c = new Character(`lab${i}`, { role: roles[i], look: looks[i] });
      c.root.position.set((i % 3 - 1) * 4.6, 0, -Math.floor(i / 3) * 6.5);
      c.pose(a, t);
      scene.add(c.root);
    });
    const cam = new THREE.PerspectiveCamera(42, 1080 / 1920, 0.1, 1000);
    cam.position.set(0, 16, 34);
    cam.lookAt(0, 1.5, -9);
    renderer.render(scene, cam);
    return snapshot();
  },
};
