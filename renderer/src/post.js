// Kino-Nachbearbeitung: Umgebungsverdeckung (GTAO), Bloom, Farbstimmung, Vignette, Kantenglättung (SMAA).
// Außerdem Umgebungskarten (Spiegelungen für Gold, Glas, Lack) je Szene.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// Farbstimmung + Vignette + leichtes Filmkorn (nach Tonemapping, im sRGB-Raum)
const GradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    saturation: { value: 1.12 },
    contrast: { value: 1.06 },
    lift: { value: new THREE.Vector3(0.0, 0.0, 0.0) },
    tint: { value: new THREE.Vector3(1.0, 1.0, 1.0) },
    vignette: { value: 0.32 },
    grain: { value: 0.018 },
    time: { value: 0 },
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float saturation, contrast, vignette, grain, time; uniform vec3 lift, tint;
    varying vec2 vUv;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + time) * 43758.5453); }
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      vec3 col = c.rgb * tint + lift;
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(l), col, saturation);
      col = (col - 0.5) * contrast + 0.5;
      vec2 d = vUv - 0.5; d.x *= 0.75;
      col *= 1.0 - vignette * smoothstep(0.25, 0.75, length(d));
      col += (hash(vUv * 1000.0) - 0.5) * grain;
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), c.a);
    }`,
};

export const GRADES = {
  neutral: { saturation: 1.08, contrast: 1.06, tint: [1, 1, 1], lift: [0, 0, 0], vignette: 0.3 },
  warm: { saturation: 1.06, contrast: 1.06, tint: [1.02, 1.0, 0.97], lift: [0.004, 0.002, 0], vignette: 0.32 },
  gold: { saturation: 1.2, contrast: 1.1, tint: [1.08, 1.0, 0.86], lift: [0.02, 0.01, 0], vignette: 0.38 },
  cool: { saturation: 1.1, contrast: 1.08, tint: [0.94, 1.0, 1.08], lift: [0, 0.005, 0.02], vignette: 0.34 },
  night: { saturation: 1.15, contrast: 1.1, tint: [0.92, 0.97, 1.1], lift: [0, 0, 0.02], vignette: 0.42 },
  freeze: { saturation: 0.6, contrast: 1.28, tint: [1.06, 1.0, 0.92], lift: [0.02, 0.01, 0], vignette: 0.65 },
  cctv: { saturation: 0.15, contrast: 1.08, tint: [1.55, 1.95, 1.5], lift: [0.04, 0.07, 0.04], vignette: 0.6 }, // Nachtsicht: hell und grünlich
  horror: { saturation: 0.92, contrast: 1.16, tint: [0.88, 0.96, 1.14], lift: [0, 0.004, 0.028], vignette: 0.62 },
  drama: { saturation: 0.95, contrast: 1.16, tint: [1.02, 0.98, 0.98], lift: [0, 0, 0], vignette: 0.5 },
};

// Himmelsfarbe für Spiegelungen entsättigen, damit Haut nicht eingefärbt wird
const soft = (c) => new THREE.Color(c).lerp(new THREE.Color('#d8dde4'), 0.6);

export class Post {
  constructor(renderer, width, height, { ao = true, bloom = true } = {}) {
    this.renderer = renderer;
    // Trick: Puffer als "XR-Ziel" markieren → Three wendet Tonemapping + sRGB schon beim Zeichnen an,
    // genau wie bei direkter Ausgabe. So bleiben Farben und additive Effekte wie gewohnt.
    const rt = new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType, samples: 4, colorSpace: THREE.SRGBColorSpace });
    this.composer = new EffectComposer(renderer, rt);
    for (const t of [this.composer.renderTarget1, this.composer.renderTarget2]) { t.isXRRenderTarget = true; t.texture.colorSpace = THREE.SRGBColorSpace; }
    this.composer.setPixelRatio(1);
    this.composer.setSize(width, height);
    const dummyScene = new THREE.Scene();
    const dummyCam = new THREE.PerspectiveCamera();
    this.renderPass = new RenderPass(dummyScene, dummyCam);
    this.composer.addPass(this.renderPass);
    if (ao) {
      this.ao = new GTAOPass(dummyScene, dummyCam, width, height);
      this.ao.updateGtaoMaterial({ radius: 0.9, distanceExponent: 1.6, thickness: 1.5, scale: 1.0, samples: 12 });
      this.ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 8 });
      this.ao.blendIntensity = 0.85;
      // Schriften, Abzeichen, Partikel und Glas nicht verschatten (sonst dunkle Kästen)
      this.ao._overrideVisibility = function () {
        const cache = this._visibilityCache;
        this.scene.traverse((o) => {
          const m = o.material;
          const see = o.isSprite || o.isPoints || o.isLine || (o.isMesh && m && !Array.isArray(m) && (m.transparent || m.blending === THREE.AdditiveBlending || m.depthTest === false));
          if (see && o.visible) { o.visible = false; cache.push(o); }
        });
      };
      this.composer.addPass(this.ao);
    }
    // wie auf dem Bildschirm: Werte > 1 abschneiden, sonst überstrahlen additive Effekte
    this.composer.addPass(new ShaderPass({
      uniforms: { tDiffuse: { value: null } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ gl_FragColor = clamp(texture2D(tDiffuse, vUv), 0.0, 1.0); }',
    }));
    if (bloom) {
      this.bloom = new UnrealBloomPass(new THREE.Vector2(width / 2, height / 2), 0.22, 0.4, 0.93);
      this.composer.addPass(this.bloom);
    }
    this.grade = new ShaderPass(GradeShader);
    this.composer.addPass(this.grade);
    this.composer.addPass(new SMAAPass(width, height));
    this.envCache = new Map();
    this.pmrem = new THREE.PMREMGenerator(renderer);
  }

  /** Umgebungskarte: Innen ein heller Raum, außen der Himmel der Szene. */
  environmentFor(key, { interior, top, bottom, ground = '#6d8a5a' }) {
    if (this.envCache.has(key)) return this.envCache.get(key);
    let tex;
    if (interior || !top) {
      tex = this.pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    } else {
      const s = new THREE.Scene();
      const sky = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.ShaderMaterial({
        side: THREE.BackSide,
        uniforms: { top: { value: soft(top) }, bottom: { value: soft(bottom) }, ground: { value: soft(ground) } },
        vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
        fragmentShader: 'uniform vec3 top, bottom, ground; varying vec3 vP; void main(){ float h = normalize(vP).y; vec3 c = h > 0.0 ? mix(bottom, top, clamp(h*1.5,0.0,1.0)) : mix(bottom, ground, clamp(-h*4.0,0.0,1.0)); gl_FragColor = vec4(c,1.0); }',
      }));
      s.add(sky);
      // ein paar helle "Fenster"-Flächen, damit Metall Glanzlichter bekommt
      const lm = new THREE.MeshBasicMaterial({ color: '#ffffff' });
      for (const [x, y, z, w] of [[30, 25, 20, 14], [-25, 18, 30, 10], [0, 40, -10, 18]]) {
        const p = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.6), lm.clone());
        p.material.color.setScalar(3);
        p.position.set(x, y, z);
        p.lookAt(0, 0, 0);
        s.add(p);
      }
      tex = this.pmrem.fromScene(s, 0.03).texture;
    }
    this.envCache.set(key, tex);
    return tex;
  }

  setGrade(name, t) {
    const g = GRADES[name] || GRADES.neutral;
    const u = this.grade.uniforms;
    u.saturation.value = g.saturation;
    u.contrast.value = g.contrast;
    u.tint.value.set(...g.tint);
    u.lift.value.set(...g.lift);
    u.vignette.value = g.vignette;
    u.time.value = (t * 7.31) % 100;
  }

  render(scene, camera) {
    this.renderPass.scene = scene;
    this.renderPass.camera = camera;
    if (this.ao) { this.ao.scene = scene; this.ao.camera = camera; }
    this.composer.render();
  }
}
