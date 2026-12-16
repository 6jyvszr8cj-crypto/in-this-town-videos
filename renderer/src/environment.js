// Himmel, Licht und Nebel je nach Tageszeit; Innenräume bekommen weicheres Licht.
import * as THREE from 'three';

const PRESETS = {
  morning: { top: '#7cc6fe', bottom: '#ffe8c2', sun: '#fff1d6', sunI: 2.4, hemiSky: '#cfe8ff', hemiGround: '#a7c18a', hemiI: 1.15, sunPos: [-30, 28, 22], fog: '#dff0ff' },
  day:     { top: '#3d9bff', bottom: '#cfeaff', sun: '#ffffff', sunI: 2.8, hemiSky: '#d6ecff', hemiGround: '#9cc27a', hemiI: 1.25, sunPos: [24, 40, 26], fog: '#cfe7ff' },
  evening: { top: '#3b3b8f', bottom: '#ff9a62', sun: '#ffb070', sunI: 2.2, hemiSky: '#ffc9a3', hemiGround: '#6b5a7a', hemiI: 0.95, sunPos: [36, 14, 10], fog: '#f2a77e' },
  // Roter Gefahren-Sonnenuntergang (Referenz 3: Angriff im Abendrot)
  crimson: { top: '#5a1426', bottom: '#ff6a45', sun: '#ff9a6a', sunI: 2.3, hemiSky: '#ffa184', hemiGround: '#5a2a30', hemiI: 1.0, sunPos: [34, 12, 14], fog: '#d9583f' },
  black_sky: { top: '#000000', bottom: '#2a1a05', sun: '#ffcf7a', sunI: 1.0, hemiSky: '#4a3d22', hemiGround: '#0b0906', hemiI: 0.55, sunPos: [-20, 22, 30], fog: '#0a0703' },
  night:   { top: '#05081c', bottom: '#1d2b5a', sun: '#9fb6ff', sunI: 0.75, hemiSky: '#3b4f8f', hemiGround: '#1a1a2e', hemiI: 0.55, sunPos: [-20, 30, 15], fog: '#141c3a' },
};

function skyDome(top, bottom) {
  const geo = new THREE.SphereGeometry(400, 32, 16);
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: { top: { value: new THREE.Color(top) }, bottom: { value: new THREE.Color(bottom) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float h = clamp(normalize(vP).y*1.6+0.15,0.0,1.0); gl_FragColor = vec4(mix(bottom, top, h),1.0); }',
  });
  return new THREE.Mesh(geo, m);
}

/** Innenraum bei Nacht: kaltes Mondlicht, wenig Aufhellung, dunkler Hintergrund. */
function moonRoom(scene, size) {
  scene.background = new THREE.Color('#04060f');
  const hemi = new THREE.HemisphereLight('#4a5fa8', '#151526', 0.8);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#9fb6ff', 0.9);
  sun.position.set(-10, 26, 20);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const s = sun.shadow.camera;
  s.left = s.bottom = -size; s.right = s.top = size; s.near = 1; s.far = 160;
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
  scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight('#8fa6ff', 0.45);
  fill.position.set(0, 10, 40);
  scene.add(fill);
  return { preset: PRESETS.night, sun, hemi, fill, sky: null, night: true };
}

/**
 * Fügt Himmel + Licht zur Szene hinzu.
 * @param {number} size  halbe Ausdehnung des Sets – bestimmt den Schattenbereich
 */
export function addEnvironment(scene, { timeOfDay = 'day', interior = false, size = 40, mood = null, fogSize = null } = {}) {
  const voidMood = mood === 'void';
  if (mood === 'moon') return moonRoom(scene, size);
  const dark = mood === 'dark' || voidMood;
  const p = PRESETS[timeOfDay] || PRESETS.day;
  let sky = null;
  if (interior) {
    scene.background = new THREE.Color(voidMood ? '#010208' : dark ? '#07060d' : '#f3ede2');
    if (voidMood) scene.fog = new THREE.Fog('#010208', 35, 95);
  } else {
    sky = skyDome(p.top, p.bottom);
    scene.add(sky);
    scene.fog = new THREE.Fog(p.fog, (fogSize || size) * 2.2, (fogSize || size) * 6);
  }

  const hemi = dark
    ? new THREE.HemisphereLight('#6a5aa8', '#1a0f08', 0.75)
    : new THREE.HemisphereLight(interior ? '#fff6e8' : p.hemiSky, interior ? '#8a7a6a' : p.hemiGround, interior ? 1.5 : p.hemiI);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(dark ? '#ffcf8a' : p.sun, dark ? 1.6 : (interior ? 1.8 : p.sunI));
  sun.position.set(...(interior ? [12, 30, 24] : p.sunPos));
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const s = sun.shadow.camera;
  s.left = s.bottom = -size;
  s.right = s.top = size;
  s.near = 1;
  s.far = 160;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.04;
  scene.add(sun);
  scene.add(sun.target);

  // Aufhellung von vorne, damit Gesichter nie im Schatten absaufen
  const fill = new THREE.DirectionalLight(dark ? '#9fb0ff' : '#ffffff', dark ? 0.6 : interior ? 0.55 : (timeOfDay === 'night' ? 0.35 : 0.45));
  fill.position.set(0, 10, 40);
  scene.add(fill);

  if (dark) { // Rimlicht von hinten für Silhouetten
    const rim = new THREE.DirectionalLight(voidMood ? '#38f6ff' : '#ff9a3c', 1.4);
    rim.position.set(-10, 14, -30);
    scene.add(rim);
  }
  return { preset: p, sun, hemi, fill, sky, night: timeOfDay === 'night' || timeOfDay === 'black_sky' };
}
