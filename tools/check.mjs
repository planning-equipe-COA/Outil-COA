// Contrôle avant publication — Boîte à outils COA (ajouté le 3 déc. 2026).
// À lancer AVANT chaque git push :   node tools/check.mjs
// 1) partout (Node seul) : syntaxe des scripts de index.html, de sw.js et du relais ; version du cache changée si l'appli a changé.
// 2) si Chrome est disponible (Mac, ou CHROME_PATH) et puppeteer-core installé (cd tools && npm install) : chaque rubrique est
//    affichée à 390 px (iPhone) et 320 px (iPhone SE) ; échec si erreur JavaScript ou si la page déborde sur le côté.
//    Les appels au relais sont faits pour de vrai (lecture seule) ; sans réseau, l'appli doit quand même s'afficher.
// Code de sortie 1 en cas de problème : ne pas publier.
import fs from 'fs';
import path from 'path';
import http from 'http';
import vm from 'vm';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fails = [], notes = [];
const ok = m => console.log('  ✓ ' + m), ko = m => { fails.push(m); console.log('  ✗ ' + m); };

console.log('1. Vérification de base');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);
scripts.forEach((s, i) => { try { new vm.Script(s, { filename: `index.html script ${i + 1}` }); } catch (e) { ko(`index.html, script ${i + 1} : ${e.message}`); } });
if (!fails.length) ok(`index.html : ${scripts.length} script(s) sans erreur de syntaxe`);
for (const f of ['sw.js', 'tools/notam-worker.js', 'tools/opensky-relay.js']) {
  const p = path.join(ROOT, f); if (!fs.existsSync(p)) continue;
  try { execSync(`node --check "${p}"`, { stdio: 'pipe' }); ok(`${f} : syntaxe OK`); } catch (e) { ko(`${f} : ${String(e.stderr || e.message).split('\n').slice(0, 4).join(' ')}`); }
}
// version du cache : si index.html (ou un fichier servi) a changé depuis le dernier commit publié, CACHE doit avoir changé aussi
try {
  const changed = execSync('git diff --name-only origin/main -- index.html airports.json airlines.json aircraft.json manifest.json mua', { cwd: ROOT, stdio: 'pipe' }).toString().trim();
  const swDiff = execSync('git diff origin/main -- sw.js', { cwd: ROOT, stdio: 'pipe' }).toString();
  if (changed && !/^[+-]const CACHE/m.test(swDiff)) ko('l\'appli a changé mais pas la version du cache (sw.js, const CACHE) : les téléphones garderaient l\'ancienne copie');
  else ok(changed ? 'version du cache changée' : 'pas de changement de l\'appli à publier');
} catch (e) { notes.push('version du cache non vérifiée (git indisponible)'); }

console.log('2. Vérification dans un navigateur');
let puppeteer = null;
try { puppeteer = (await import(path.join(ROOT, 'tools/node_modules/puppeteer-core/lib/esm/puppeteer/puppeteer-core.js'))).default; }
catch (e) { try { puppeteer = (await import('puppeteer-core')).default; } catch (e2) {} }
const chrome = [process.env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome']
  .find(p => p && fs.existsSync(p));
if (!puppeteer || !chrome) {
  notes.push(`vérification navigateur sautée (${!puppeteer ? 'puppeteer-core absent : cd tools && npm install' : 'Chrome introuvable : CHROME_PATH'})`);
} else {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.css': 'text/css', '.enc': 'application/octet-stream', '.webmanifest': 'application/manifest+json' };
  const srv = http.createServer((q, r) => { let f = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (f.endsWith('/')) f += 'index.html';
    const p = path.join(ROOT, f); if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(0);
  const port = srv.address().port;
  const b = await puppeteer.launch({ executablePath: chrome, headless: 'new', args: ['--no-sandbox'] });
  try {
    for (const W of [390, 320]) {
      const pg = await b.newPage(); await pg.setViewport({ width: W, height: 844 });
      const errs = []; pg.on('pageerror', e => errs.push(e.message));
      await pg.setRequestInterception(true);
      pg.on('request', async r => { const u = r.url();
        if (u.startsWith(`http://localhost:${port}`)) return r.continue();
        if (u.includes('workers.dev')) { try { const res = await fetch(u, { headers: { Origin: 'https://planning-equipe-coa.github.io' }, signal: AbortSignal.timeout(20000) });
          return r.respond({ status: res.status, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: await res.text() }); }
          catch (e) { return r.respond({ status: 503, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: '{"error":"hors ligne"}' }); } }
        return r.continue(); });
      await pg.goto(`http://localhost:${port}/`, { waitUntil: 'networkidle0', timeout: 60000 }); await new Promise(r => setTimeout(r, 2500));
      const tabs = await pg.evaluate(() => TABS.map(t => t[0])), wide = [];
      for (const t of tabs) {
        try { await pg.evaluate(t => { tab = t; location.hash = t; render(); scrollTo(0, 0); }, t); } catch (e) { errs.push(`rubrique ${t} : ${String(e.message || e).split('\n')[0]}`); continue; }
        await new Promise(r => setTimeout(r, 350));
        const w = await pg.evaluate(() => document.documentElement.scrollWidth); if (w > W + 1) wide.push(`${t} (${w} px)`);
      }
      await pg.evaluate(() => { tab = 'home'; render(); document.querySelector('#gear') && document.querySelector('#gear').click(); }); await new Promise(r => setTimeout(r, 500));
      if (errs.length) ko(`${W} px : erreur JavaScript : ${[...new Set(errs)].slice(0, 3).join(' | ')}`); else ok(`${W} px : ${tabs.length} rubriques + réglages sans erreur`);
      if (wide.length) ko(`${W} px : débordement sur le côté : ${wide.join(', ')}`); else ok(`${W} px : aucun débordement`);
      await pg.close();
    }
  } finally { await b.close(); srv.close(); }
}

notes.forEach(n => console.log('  · ' + n));
console.log(fails.length ? `\nÉCHEC : ${fails.length} problème(s). Ne pas publier.` : '\nTout est bon : publication possible.');
process.exit(fails.length ? 1 : 0);
