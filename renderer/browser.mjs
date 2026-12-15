// Startet headless Chromium und liefert renderer/ + Three.js über eine virtuelle Adresse aus
// (kein Webserver nötig). Funktioniert in der Cloud (Software-WebGL) und auf dem Mac (GPU).
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
export const RENDERER_DIR = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(RENDERER_DIR, '..');
const THREE_DIR = path.join(ROOT, 'node_modules', 'three');
export const ORIGIN = 'http://itt.local';

function loadPlaywright() {
  const candidates = [process.env.PLAYWRIGHT_MODULE, 'playwright', '/opt/node-tools/node_modules/playwright'].filter(Boolean);
  for (const c of candidates) {
    try { return require(c); } catch { /* nächster Kandidat */ }
  }
  throw new Error('Playwright nicht gefunden. Auf dem Mac: bash scripts/setup.sh ausführen.');
}

const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png' };

/** GPU nutzen? Standard: auf macOS ja, unter Linux Software-Rendering (SwiftShader). */
function launchArgs() {
  const gpu = process.env.RENDER_GPU ? process.env.RENDER_GPU === '1' : os.platform() === 'darwin';
  return gpu
    ? ['--ignore-gpu-blocklist', '--enable-gpu-rasterization']
    : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
}

export async function openPage({ width = 1080, height = 1920 } = {}) {
  const { chromium } = loadPlaywright();
  const browser = await chromium.launch({ args: launchArgs() });
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
    else if (process.env.RENDER_DEBUG) console.log('[page]', m.text());
  });
  await page.route(`${ORIGIN}/**`, async (route) => {
    const p = decodeURIComponent(new URL(route.request().url()).pathname);
    let file;
    if (p.startsWith('/three/')) file = path.join(THREE_DIR, p.slice('/three/'.length));
    else file = path.join(RENDERER_DIR, p);
    const base = p.startsWith('/three/') ? THREE_DIR : RENDERER_DIR;
    if (!path.resolve(file).startsWith(base) || !fs.existsSync(file)) return route.fulfill({ status: 404, body: 'not found' });
    return route.fulfill({ body: fs.readFileSync(file), contentType: TYPES[path.extname(file)] || 'application/octet-stream' });
  });
  await page.goto(`${ORIGIN}/page.html`);
  await page.waitForFunction('window.__itt && window.__itt.loaded', null, { timeout: 60000 });
  if (errors.length) throw new Error(`Fehler im Renderer:\n${errors.join('\n')}`);
  return { browser, page, errors };
}

export function dataUrlToBuffer(url) {
  return Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
}
