#!/usr/bin/env node
/* Smoke-Test für alle Web-Apps (Gruppe 1 + 2), Analyse 3.6.

   Voraussetzung: die App-Repos liegen als Klone NEBEN diesem Repo (gleicher Elternordner).
   Ein kleiner Server liefert dieses Repo unter / und jede App unter /<Repo>/ aus – wie GitHub Pages,
   also funktionieren auch absolute Pfade wie /shared/ios-nav.js.

   Aufruf (Playwright muss auffindbar sein, kein npm in diesem Repo):
     NODE_PATH=<node_modules mit playwright> node tests/smoke/smoke.cjs [Repo …] [--quick] [--out <ordner>]
   --quick        nur 390×844 · 834×1194 (Touch) · 1470×830, nur hell
   --out <dir>    Screenshots dorthin (Standard /tmp/mvs2-smoke), nie einchecken
   SMOKE_CDN=live CDN-Bibliotheken echt laden (Standard: einmalig per `npm pack` in ~/.cache/mvs2-smoke, dann lokal)

   Je App, Seite, Größe und Theme (hell/dunkel über localStorage['overall-theme']) wird geprüft:
   - keine JS-Fehler (pageerror) und keine console.error (Netzfehler zu gesperrten Fremd-Hosts ausgenommen)
   - keine 404 für eigene Dateien (fängt kaputte Pfade, z. B. /shared/…)
   - kein seitliches Scrollen
   - Theme: dunkel ergibt dunklen Hintergrund, hell einen hellen
   - je App einmal: ?iosnav=1 zeigt die iOS-Leiste; mit Service Worker lädt die Seite auch offline neu
     und der Service Worker lässt die Caches der anderen Apps in Ruhe (alle teilen sich eine Adresse)
   Supabase, Karten-Kacheln, Wetter usw. sind gesperrt: Apps mit Login zeigen nur ihren Anmelde-Bildschirm.
   Ausgang 0 = alles grün, 1 = Fehler (Liste am Ende). */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const ROOT_REPO = path.resolve(__dirname, '../..');
const PARENT = path.dirname(ROOT_REPO);
const APPS = require('./apps.cjs');

const args = process.argv.slice(2);
const quick = args.includes('--quick');
const outIdx = args.indexOf('--out');
const OUT = outIdx >= 0 ? args[outIdx + 1] : '/tmp/mvs2-smoke';
const only = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--out');

const SIZES = [
  { name: 'handy', w: 390, h: 844, touch: true },
  { name: 'ipad-hoch', w: 834, h: 1194, touch: true },
  { name: 'ipad-quer', w: 1194, h: 834, touch: true },
  { name: 'macbook', w: 1470, h: 830, touch: false },
  { name: 'qhd', w: 2560, h: 1440, touch: false },
].filter(s => !quick || ['handy', 'ipad-hoch', 'macbook'].includes(s.name));
const THEMES = quick ? ['light'] : ['light', 'dark'];

/* ---------- Server wie GitHub Pages ---------- */
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.pdf': 'application/pdf',
  '.txt': 'text/plain', '.xml': 'application/xml', '.gpx': 'application/gpx+xml' };
const repoDirs = new Set(fs.readdirSync(PARENT).filter(d => fs.existsSync(path.join(PARENT, d, '.git'))));

function resolveFile(urlPath) {
  const parts = decodeURIComponent(urlPath).split('/').filter(Boolean);
  let base = ROOT_REPO;
  if (parts.length && repoDirs.has(parts[0]) && parts[0] !== path.basename(ROOT_REPO)) base = path.join(PARENT, parts.shift());
  let file = path.join(base, ...parts);
  if (!file.startsWith(base)) return null;
  try { if (fs.statSync(file).isDirectory()) file = path.join(file, 'index.html'); } catch (e) { return null; }
  return fs.existsSync(file) ? file : null;
}

function startServer() {
  const srv = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x');
    if (!u.pathname.endsWith('/') && !path.extname(u.pathname)) {
      const f = resolveFile(u.pathname);
      if (f && f.endsWith('index.html') && !u.pathname.endsWith('index.html')) {
        res.writeHead(301, { Location: u.pathname + '/' + u.search }); return res.end();
      }
    }
    const f = resolveFile(u.pathname);
    if (!f) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('404'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise(r => srv.listen(0, '127.0.0.1', () => r(srv)));
}

/* ---------- CDN-Bibliotheken aus npm (gleiche Version) ---------- */
const CACHE = process.env.SMOKE_CACHE || path.join(os.homedir(), '.cache', 'mvs2-smoke');
function cdnFile(u) {
  // jsDelivr: /npm/<paket>@<ver>/<pfad>  ·  unpkg: /<paket>@<ver>/<pfad>
  let p = u.pathname;
  if (u.hostname === 'cdn.jsdelivr.net') { if (!p.startsWith('/npm/')) return null; p = p.slice(4); }
  else if (u.hostname !== 'unpkg.com') return null;
  const m = p.match(/^\/((?:@[^/]+\/)?[^/@]+@[^/]+)\/(.*)$/);
  if (!m) return null;
  const dir = path.join(CACHE, m[1].replace('/', '__'));
  if (!fs.existsSync(path.join(dir, 'package'))) {
    fs.mkdirSync(dir, { recursive: true });
    const tgz = execFileSync('npm', ['pack', m[1], '--silent', '--pack-destination', dir], { encoding: 'utf8' }).trim().split('\n').pop();
    execFileSync('tar', ['-xzf', path.join(dir, tgz), '-C', dir]);
  }
  let f = path.join(dir, 'package', m[2]);
  // jsDelivr erzeugt fehlende *.min.js selbst (z. B. supabase-js) → unminifizierte Datei nehmen
  if (!fs.existsSync(f) && f.endsWith('.min.js')) f = f.replace(/\.min\.js$/, '.js');
  return fs.existsSync(f) && fs.statSync(f).isFile() ? f : null;
}

/* ---------- Prüfungen ---------- */
const failures = [];
const fail = (where, msg) => { failures.push(`${where}: ${msg}`); console.log(`  ✗ ${msg}`); };

async function newContext(browser, size, theme, base) {
  const ctx = await browser.newContext({
    viewport: { width: size.w, height: size.h }, hasTouch: size.touch, isMobile: size.touch && size.w < 768,
    colorScheme: theme, serviceWorkers: 'allow',
  });
  await ctx.addInitScript(t => { try { if (!localStorage.getItem('overall-theme')) localStorage.setItem('overall-theme', t); } catch (e) {} }, theme);
  await ctx.route('**/*', async route => {
    const u = new URL(route.request().url());
    if (u.origin === base) return route.continue();
    if (process.env.SMOKE_CDN === 'live' && /^(cdn\.jsdelivr\.net|unpkg\.com|cdnjs\.cloudflare\.com)$/.test(u.hostname)) return route.continue();
    let f = null;
    try { f = cdnFile(u); } catch (e) { /* npm nicht erreichbar → wie gesperrt */ }
    if (f) return route.fulfill({ path: f, headers: { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'max-age=3600' } });
    return route.abort('blockedbyclient');
  });
  return ctx;
}

function watch(page, base) {
  const errs = [];
  page.on('pageerror', e => errs.push('JS-Fehler: ' + String(e.message || e).split('\n')[0]));
  page.on('console', m => {
    if (m.type() !== 'error') return;
    const t = m.text(), loc = (m.location() && m.location().url) || '';
    if (/ERR_BLOCKED_BY_CLIENT|ERR_INTERNET_DISCONNECTED|Failed to fetch|NetworkError|Load failed/i.test(t)) return;
    if (/Failed to load resource/.test(t) && loc && !loc.startsWith(base)) return;
    if (/Failed to load resource/.test(t)) return; // eigene 404 meldet der response-Handler mit Pfad
    errs.push('console.error: ' + t.split('\n')[0].slice(0, 200));
  });
  page.on('response', r => {
    if (r.status() >= 400 && r.url().startsWith(base)) errs.push(`HTTP ${r.status()}: ${r.url().slice(base.length)}`);
  });
  return errs;
}

async function pageChecks(page, theme) {
  return page.evaluate(theme => {
    const out = [];
    const de = document.documentElement;
    if (de.scrollWidth > window.innerWidth + 1) out.push(`seitliches Scrollen (${de.scrollWidth} > ${window.innerWidth})`);
    const bgOf = el => getComputedStyle(el).backgroundColor;
    let bg = [document.body, de].map(bgOf).find(c => c && c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent') || 'rgb(255, 255, 255)';
    let n = bg.match(/[\d.]+/g).map(Number);
    if (bg.startsWith('color(')) n = n.map(v => v * 255); // color(srgb 0–1 …)
    const lum = (0.2126 * n[0] + 0.7152 * n[1] + 0.0722 * n[2]) / 255;
    if (theme === 'dark' && lum > 0.35) out.push(`Theme: dunkel gewünscht, Hintergrund ist hell (${bg})`);
    if (theme === 'light' && lum < 0.5) out.push(`Theme: hell gewünscht, Hintergrund ist dunkel (${bg})`);
    if (!document.body || document.body.innerText.trim().length < 2) out.push('Seite ist leer');
    return out;
  }, theme);
}

async function run() {
  const srv = await startServer();
  const base = `http://localhost:${srv.address().port}`; // localhost: manche Apps registrieren den SW nur dort oder unter https
  let browser = await chromium.launch();
  fs.mkdirSync(OUT, { recursive: true });
  const list = APPS.filter(a => !only.length || only.includes(a.repo));
  for (const app of list) {
    if (!repoDirs.has(app.repo)) { fail(app.repo, 'Klon fehlt neben mvs2-bot.github.io'); continue; }
    const prefix = app.repo === path.basename(ROOT_REPO) ? '/' : `/${app.repo}/`;
    console.log(`\n${app.repo}`);
    for (const pg of app.pages) {
      for (const size of SIZES) for (const theme of THEMES) {
        const where = `${app.repo}/${pg} ${size.name} ${theme}`;
        if (!browser.isConnected()) browser = await chromium.launch();
        const ctx = await newContext(browser, size, theme, base);
        const page = await ctx.newPage();
        const errs = watch(page, base);
        try {
          await page.goto(base + prefix + pg, { waitUntil: 'load', timeout: 20000 });
          await page.waitForTimeout(1200);
          errs.push(...await pageChecks(page, theme));
          const shot = `${app.repo}_${pg.replace(/[^a-z0-9]+/gi, '-') || 'start'}_${size.name}_${theme}.png`.replace(/-_/g, '_');
          await page.screenshot({ path: path.join(OUT, shot) });
        } catch (e) { errs.push('Laden: ' + e.message.split('\n')[0]); }
        await ctx.close().catch(() => {});
        const uniq = [...new Set(errs)];
        if (uniq.length) { console.log(`  ${where}`); uniq.forEach(m => fail(where, m)); }
      }
    }
    const first = base + prefix + app.pages[0];
    // iOS-Leiste (ios-nav.js) per ?iosnav=1
    if (app.iosnav) {
      const ctx = await newContext(browser, SIZES[0], 'light', base);
      const page = await ctx.newPage();
      const errs = watch(page, base);
      try {
        const u = new URL(first); u.searchParams.set('iosnav', '1');
        await page.goto(u.href, { waitUntil: 'load', timeout: 20000 });
        await page.waitForTimeout(800);
        if (!await page.$('.iosnav')) errs.push('iOS-Leiste (.iosnav) erscheint nicht mit ?iosnav=1');
      } catch (e) { errs.push('Laden: ' + e.message.split('\n')[0]); }
      await ctx.close().catch(() => {});
      [...new Set(errs)].forEach(m => fail(`${app.repo} iosnav`, m));
    }
    // Offline neu laden (Service Worker)
    if (app.sw) {
      const ctx = await newContext(browser, SIZES[0], 'light', base);
      const page = await ctx.newPage();
      const errs = [];
      try {
        // Fremden Cache anlegen, bevor der Service Worker der App startet
        await page.goto(base + '/manifest.json');
        await page.evaluate(() => caches.open('smoke-fremde-app-v1'));
        await page.goto(first, { waitUntil: 'load', timeout: 20000 });
        const ok = await page.evaluate(() => Promise.race([
          navigator.serviceWorker.ready.then(() => true), new Promise(r => setTimeout(() => r(false), 8000))]));
        if (!ok) errs.push('Service Worker wird nicht aktiv');
        else {
          await page.waitForTimeout(1500); // Precache fertig werden lassen
          if (!await page.evaluate(() => caches.has('smoke-fremde-app-v1'))) errs.push('Service Worker löscht Caches anderer Apps (Präfix-Filter fehlt)');
          await ctx.setOffline(true);
          const errs2 = watch(page, base);
          page.on('requestfailed', r => { if (r.url().startsWith(base) && /^(document|script|stylesheet|image|font)$/.test(r.resourceType())) errs2.push('nicht im Cache: ' + r.url().slice(base.length)); });
          await page.reload({ waitUntil: 'load', timeout: 20000 });
          await page.waitForTimeout(1200);
          const empty = await page.evaluate(() => !document.body || document.body.innerText.trim().length < 2);
          if (empty) errs.push('offline: Seite leer');
          errs.push(...errs2.filter(m => /^(JS-Fehler|nicht im Cache)/.test(m)).map(m => 'offline: ' + m));
        }
      } catch (e) { errs.push('offline: ' + e.message.split('\n')[0]); }
      await ctx.close().catch(() => {});
      [...new Set(errs)].forEach(m => fail(`${app.repo} offline`, m));
    }
  }
  await browser.close();
  srv.close();
  console.log(`\nScreenshots: ${OUT}`);
  if (failures.length) { console.log(`\n${failures.length} Fehler:`); failures.forEach(f => console.log(' - ' + f)); process.exit(1); }
  console.log('\nAlles grün.');
}
run().catch(e => { console.error(e); process.exit(2); });
