#!/usr/bin/env node
// 3D-Szenen einer Episode rendern → build/video.mp4 (ohne Ton; Ton + Untertitel macht compose).
//
//   node renderer/render.mjs episodes/<id>                 # finale Qualität 1080×1920
//   node renderer/render.mjs episodes/<id> --draft         # schnelle Vorschau 540×960 ohne Kantenglättung
//   node renderer/render.mjs episodes/<id> --stills 2,10.5 # nur Einzelbilder → build/stills/
//   node renderer/render.mjs episodes/<id> --workers 3     # Anzahl paralleler Browser
//   node renderer/render.mjs --lab                         # Figuren-Testbild → renderer/lab.png
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { openPage, dataUrlToBuffer, ROOT } from './browser.mjs';

const FPS = 30;

function parseArgs(argv) {
  const a = { episode: null, draft: false, nopost: !!process.env.NO_POST, stills: null, workers: null, lab: false };
  for (let i = 0; i < argv.length; i++) {
    const x = argv[i];
    if (x === '--draft') a.draft = true;
    else if (x === '--no-post') a.nopost = true;
    else if (x === '--lab') a.lab = true;
    else if (x === '--stills') a.stills = argv[++i].split(',').map(Number);
    else if (x === '--workers') a.workers = Number(argv[++i]);
    else a.episode = x;
  }
  return a;
}

function ffmpeg(args, opts = {}) {
  return spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: ['pipe', 'inherit', 'inherit'], ...opts });
}

const waitExit = (p) => new Promise((res, rej) => p.on('close', (code) => (code === 0 ? res() : rej(new Error(`ffmpeg Exit ${code}`)))));

async function renderChunk({ episode, timings, cues, size, from, to, outFile, onFrame }) {
  const { browser, page } = await openPage(size);
  try {
    await page.evaluate(([e, t, o, c]) => window.__itt.setup(e, t, o, c), [episode, timings, size, cues]);
    const enc = ffmpeg(['-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'png', '-i', '-',
      '-c:v', 'libx264', '-preset', 'fast', '-crf', size.draft ? '22' : '14', '-pix_fmt', 'yuv420p', '-r', String(FPS), outFile]);
    const done = waitExit(enc);
    for (let f = from; f < to; f++) {
      const url = await page.evaluate((t) => window.__itt.frame(t), f / FPS);
      if (!enc.stdin.write(dataUrlToBuffer(url))) await new Promise((r) => enc.stdin.once('drain', r));
      onFrame();
    }
    enc.stdin.end();
    await done;
  } finally {
    await browser.close();
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));

  if (args.lab) {
    const { browser, page } = await openPage();
    const url = await page.evaluate(() => window.__itt.lab('characters', 0.4));
    const out = path.join(ROOT, 'renderer', 'lab.png');
    fs.writeFileSync(out, dataUrlToBuffer(url));
    await browser.close();
    console.log(`🧪 ${out}`);
    return;
  }

  if (!args.episode) throw new Error('Episode-Ordner fehlt');
  const epDir = path.resolve(args.episode.replace(/episode\.json$/, ''));
  const build = path.join(epDir, 'build');
  const episode = JSON.parse(fs.readFileSync(path.join(epDir, 'episode.json'), 'utf8'));
  const timingsFile = path.join(build, 'timings.json');
  if (!fs.existsSync(timingsFile)) throw new Error('build/timings.json fehlt – zuerst "python -m pipeline voice" ausführen');
  const timings = JSON.parse(fs.readFileSync(timingsFile, 'utf8'));
  const cuesFile = path.join(build, 'cues.json');
  const cues = fs.existsSync(cuesFile) ? JSON.parse(fs.readFileSync(cuesFile, 'utf8')) : null;
  const size = args.draft
    ? { width: 540, height: 960, antialias: false, shadows: true, draft: true, post: !args.nopost, ao: false }
    : { width: 1080, height: 1920, antialias: !!args.nopost, shadows: true, draft: false, post: !args.nopost, ao: true };

  if (args.stills) {
    const dir = path.join(build, 'stills');
    fs.mkdirSync(dir, { recursive: true });
    const { browser, page } = await openPage(size);
    const info = await page.evaluate(([e, t, o, c]) => window.__itt.setup(e, t, o, c), [episode, timings, size, cues]);
    for (const t of args.stills) {
      const url = await page.evaluate((x) => window.__itt.frame(x), t);
      const f = path.join(dir, `t${t.toFixed(2).padStart(6, '0')}.png`);
      fs.writeFileSync(f, dataUrlToBuffer(url));
      const sc = info.scenes.find((s) => t < s.end) || info.scenes.at(-1);
      console.log(`📸 ${path.relative(ROOT, f)}  (${sc.id} · ${sc.set})`);
    }
    await browser.close();
    return;
  }

  const total = Math.ceil((cues?.voice_end ?? timings.duration) * FPS);
  const cpus = os.cpus().length;
  const workers = Math.max(1, Math.min(args.workers || (os.platform() === 'darwin' ? 2 : Math.max(1, cpus - 1)), 8));
  const tmp = path.join(build, 'segments');
  fs.rmSync(tmp, { recursive: true, force: true });
  fs.mkdirSync(tmp, { recursive: true });

  console.log(`🎥 ${total} Bilder, ${size.width}×${size.height}, ${workers} Worker`);
  const t0 = Date.now();
  let done = 0, lastPct = -1;
  const onFrame = () => {
    done++;
    const pct = Math.floor((done / total) * 20) * 5;
    if (pct !== lastPct) {
      lastPct = pct;
      const el = (Date.now() - t0) / 1000;
      const eta = done ? (el / done) * (total - done) : 0;
      process.stdout.write(`   ${String(pct).padStart(3)} %  (${el.toFixed(0)} s, noch ~${eta.toFixed(0)} s)\n`);
    }
  };

  const per = Math.ceil(total / workers);
  const chunks = [];
  for (let w = 0; w < workers; w++) {
    const from = w * per, to = Math.min(total, (w + 1) * per);
    if (from < to) chunks.push({ from, to, outFile: path.join(tmp, `seg${w}.mp4`) });
  }
  await Promise.all(chunks.map((c) => renderChunk({ episode, timings, cues, size, ...c, onFrame })));

  const list = path.join(tmp, 'list.txt');
  fs.writeFileSync(list, chunks.map((c) => `file '${path.basename(c.outFile)}'`).join('\n'));
  const out = path.join(build, 'video.mp4');
  await waitExit(ffmpeg(['-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', out], { stdio: ['ignore', 'inherit', 'inherit'] }));
  fs.rmSync(tmp, { recursive: true, force: true });
  const secs = (Date.now() - t0) / 1000;
  console.log(`✅ ${path.relative(ROOT, out)} in ${secs.toFixed(0)} s (${(secs * 1000 / total).toFixed(0)} ms/Bild)`);
}

main().catch((e) => { console.error(`❌ ${e.message}`); process.exit(1); });
