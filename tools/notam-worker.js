// Relais NOTAM pour la Boîte à outils COA — Cloudflare Worker (gratuit).
// Il garde les identifiants de la source NOTAM (jamais dans l'appli publique), interroge les NOTAM d'un aéroport
// et garde la réponse 30 min en cache pour ne pas appeler la source à chaque ouverture.
//
// Source 1 (conseillée) : autorouter.aero — base NOTAM européenne EAD (Eurocontrol), donc les NOTAM français.
//   Compte gratuit sur autorouter.aero, puis demander l'accès API par ticket de support.
//   Secrets : AR_EMAIL (adresse du compte) et AR_PASSWORD (mot de passe du compte).
// Source 2 (secours) : API NOTAM de la FAA (api.faa.gov). Secrets : FAA_CLIENT_ID et FAA_CLIENT_SECRET.
// Si les deux sont présents, autorouter est utilisé.
//
// À coller dans Cloudflare → Workers → (nouveau worker) → Modifier le code → Déployer.
// Puis Paramètres → Variables et secrets : ajouter les SECRETS de la source choisie.
// Appel : https://<nom>.workers.dev/?icao=LFML   (seuls les codes de ALLOWED sont acceptés)
// Vols du jour : https://<nom>.workers.dev/?vols=1 (sans identifiant, tableau public de l'aéroport)
// Météo : ?wx=LFPG,LFPO (aviationweather.gov) · Notifications : ?push=key|sub|unsub|test + tâche planifiée (voir plus bas)
// Plan Parking : ?pp=<identifiant> (saisies partagées entre appareils, chiffrées par l'appli, stockage KV PUSH)

const ALLOWED = ['LFML', 'LFMM'];                        // aéroport + FIR de Marseille
const ORIGINS = ['https://planning-equipe-coa.github.io']; // seule l'appli peut lire la réponse
const CACHE_SECONDS = 1800;

function cors(origin) {
  return {
    'Access-Control-Allow-Origin': ORIGINS.includes(origin) ? origin : ORIGINS[0],
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Vary': 'Origin',
  };
}
function json(body, status, origin, extra) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors(origin), ...(extra || {}) } });
}

/* ---------- autorouter.aero (EAD) ---------- */
// Jeton OAuth (durée donnée par expires_in, gardée dans ar-life) partagé par TOUTES les localisations Cloudflare via KV (env.PUSH, clé ar-token, 50 min).
// Le cache local (caches.default) n'est propre qu'à un centre de données : chaque centre redemandait un jeton,
// d'où « too many active access tokens (limit 20) » (8 déc. 2026, NOTAM du soir absents). Échec gardé 20 min (KV aussi).
async function arToken(env) {
  const kv = env.PUSH;
  if (kv) { try { const c = JSON.parse(await kv.get('ar-token') || 'null'); if (c && Date.now() < (c.exp || c.at + 50 * 60e3)) return c.t; } catch (e) {}
    try { const f = JSON.parse(await kv.get('ar-fail') || 'null'), w = f && /too many/i.test(f.msg) ? 70 : 20; if (f && Date.now() - f.at < w * 60e3) throw new Error(f.msg + ` (nouvel essai dans moins de ${w} min)`); } catch (e) { if (/nouvel essai/.test(e.message)) throw e; } }
  const r = await fetch('https://api.autorouter.aero/v1.0/oauth2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: env.AR_EMAIL, client_secret: env.AR_PASSWORD }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) {
    const msg = 'autorouter connexion ' + r.status + (j.error_description ? ' : ' + j.error_description : '');
    /* « too many active access tokens » : pause de 70 min (> durée d'un jeton, 1 h) pour laisser le compteur redescendre à zéro
       au lieu de réessayer toutes les 20 min (9 déc. 2026 : refus toujours là plusieurs heures après le passage au KV) */
    if (kv) await kv.put('ar-fail', JSON.stringify({ at: Date.now(), msg }), { expirationTtl: /too many/i.test(msg) ? 4200 : 1200 });
    throw new Error(msg);
  }
  /* Durée réelle du jeton (expires_in) : on le garde jusqu'à 5 min avant sa fin. Avant (10 déc. 2026) on en redemandait un toutes
     les 50 min ; si autorouter donne des jetons plus longs, ils s'empilaient jusqu'à la limite de 20 → blocage permanent. */
  const life = Math.max(600, Number(j.expires_in) || 3600), keep = life - 300;
  if (kv) { await kv.put('ar-token', JSON.stringify({ at: Date.now(), t: j.access_token, exp: Date.now() + keep * 1000 }), { expirationTtl: Math.max(60, keep) });
    await kv.put('ar-life', JSON.stringify({ at: Date.now(), expires_in: j.expires_in ?? null })).catch(() => {}); }
  return j.access_token;
}
const iso = s => (s ? new Date(s * 1000).toISOString() : '');
const yymmddhhmm = s => { const d = new Date(s * 1000); const p = n => String(n).padStart(2, '0');
  return String(d.getUTCFullYear()).slice(2) + p(d.getUTCMonth() + 1) + p(d.getUTCDate()) + p(d.getUTCHours()) + p(d.getUTCMinutes()); };
async function fetchAutorouter(icao, env) {
  const token = await arToken(env);
  const now = Math.floor(Date.now() / 1000), all = [];
  for (let offset = 0; offset < 1000; offset += 100) {
    const url = 'https://api.autorouter.aero/v1.0/notam?' + new URLSearchParams({ itemas: JSON.stringify([icao]), offset: String(offset), limit: '100' });
    const r = await fetch(url, { headers: { Authorization: 'Bearer ' + token } });
    if (r.status === 401 && env.PUSH) await env.PUSH.delete('ar-token').catch(() => {});   // jeton refusé : on en redemandera un
    if (!r.ok) throw new Error('autorouter NOTAM ' + r.status);
    const data = await r.json();
    for (const n of data.rows || []) {
      if (n.suppressed) continue;
      if (n.endvalidity && n.endvalidity < now) continue;               // déjà expiré
      const perm = !n.endvalidity || n.endvalidity >= 2147483647;       // pas de fin = permanent
      const id = `${n.series || ''}${String(n.number || '').padStart(4, '0')}/${String(n.year || '').slice(-2)}`;
      const q = 'Q' + (n.code23 || '') + (n.code45 || '');
      const full = [
        `Q) ${n.fir || ''}/${q}/${n.traffic || ''}/${n.purpose || ''}/${n.scope || ''}/${String(n.lower ?? '').padStart(3, '0')}/${String(n.upper ?? '').padStart(3, '0')}/`,
        `A) ${(n.itema || [icao]).join(' ')} B) ${yymmddhhmm(n.startvalidity)} C) ${perm ? 'PERM' : yymmddhhmm(n.endvalidity) + (n.estimation ? ' EST' : '')}`,
        n.itemd ? `D) ${n.itemd}` : '', `E) ${n.iteme || ''}`, n.itemf ? `F) ${n.itemf}` : '', n.itemg ? `G) ${n.itemg}` : '',
      ].filter(Boolean).join('\n');
      all.push({ id, series: n.series || '', q, start: iso(n.startvalidity), end: perm ? 'PERM' : iso(n.endvalidity),
        text: n.iteme || '', full, location: (n.itema || [icao])[0] });
    }
    if (!data.rows || data.rows.length < 100 || offset + 100 >= (data.total || 0)) break;
  }
  return all;
}

/* ---------- API NOTAM de la FAA (secours) ---------- */
async function fetchFaa(icao, env) {
  const all = [];
  for (let page = 1; page <= 5; page++) {
    const url = `https://external-api.faa.gov/notamapi/v1/notams?icaoLocation=${icao}&pageSize=1000&pageNum=${page}`;
    const r = await fetch(url, { headers: { client_id: env.FAA_CLIENT_ID, client_secret: env.FAA_CLIENT_SECRET } });
    if (!r.ok) throw new Error('FAA ' + r.status);
    const data = await r.json();
    for (const it of data.items || []) {
      const p = it.properties && it.properties.coreNOTAMData || {};
      const n = p.notam || {};
      const icaoTxt = (p.notamTranslation || []).find(t => t.type === 'ICAO');
      all.push({
        id: n.number || n.id || '',
        series: n.series || '',
        q: n.selectionCode || '',
        start: n.effectiveStart || '',
        end: n.effectiveEnd || '',
        text: n.text || '',
        full: icaoTxt ? icaoTxt.formattedText : '',
        location: n.icaoLocation || n.location || icao,
      });
    }
    if (!data.totalPages || page >= data.totalPages) break;
  }
  return all;
}

/* ---------- Vols du jour (tableau public de l'aéroport Marseille Provence) ---------- */
// Le site renvoie ~9 Mo (3 mois de programme) TRIÉS par heure : on ne lit que le début du flux
// (aujourd'hui + demain ≈ 300 Ko) puis on coupe -> peu de CPU, compatible avec le plan gratuit.
// Appel : https://<nom>.workers.dev/?vols=1   (réponse gardée VOLS_CACHE_SECONDS en cache)
const VOLS_CACHE_SECONDS = 180;
const parisDay = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(d); // AAAA-MM-JJ
async function fetchBoard(kind, stopDay) {
  const r = await fetch(`https://www.marseille.aeroport.fr/api-vols/vol/${kind}/data`, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; COA-outils)', Accept: 'application/json' },
  });
  if (!r.ok) throw new Error('aéroport ' + r.status);
  const reader = r.body.getReader(), dec = new TextDecoder(), stop = `"time":"${stopDay}T`;
  let s = '', end = false;
  while (s.length < 1500000) {
    const { value, done } = await reader.read();
    if (done) { end = true; break; }
    const from = Math.max(0, s.length - 64);
    s += dec.decode(value, { stream: true });
    if (s.indexOf(stop, from) >= 0) break;
  }
  if (!end) await reader.cancel().catch(() => {});
  let data;
  if (end) data = JSON.parse(s);
  else {
    const i = s.indexOf(stop), cut = s.lastIndexOf(',{"url_fr"', i < 0 ? s.length : i);
    if (cut < 0) throw new Error('format inattendu');
    data = JSON.parse(s.slice(0, cut) + ']}}');
  }
  const key = kind === 'arrivals' ? 'Arrivals' : 'Departures';
  const rows = (data[key] && data[key].Vol) || [];
  const out = rows.map(v => ({
    n: v.flightNb || '', al: v.companyIATA || '', cie: v.companyName || '', t: v.time || '',
    ville: String(v.location || '').replace(/\s+/g, ' ').trim(), code: v.code_location || '',
    st: v.status_fr || '', cls: v.className || '', porte: v.Porte || '', zone: v.Zone_Embarquement || '',
    term: v.terminal || '', tapis: v.tapis_Livraison_Bagage || '', emb: v.StatutEmbarquement_fr || '',
    banques: v.NumBanqueEnregistrement || '',
  }));
  return { maj: data.lastUpdate || '', rows: out };
}
/* ---------- Immatriculations des vols : AeroDataBox (RapidAPI), facultatif ---------- */
// Secret ADB_KEY (clé RapidAPI). Sans lui, les vols restent sans immatriculation.
// Variable ADB_REFRESH_MIN : délai entre deux mises à jour de la tranche en cours (360 = offre gratuite, 30 = offre Pro).
// Tranches de 12 h (heure de Marseille) : veille 12 h-24 h (nightstops), aujourd'hui 0 h-12 h et 12 h-24 h.
// Chaque tranche est gardée en cache : une tranche passée n'est plus jamais redemandée (24 h), un échec bloque 30 min.
let adbLast = 0; // l'offre gratuite n'accepte qu'un appel par seconde : appels espacés de 2,5 s, un nouvel essai si refus
async function adbWindow(env, from, to, current) {
  const cache = caches.default, key = new Request(`https://notam-cache.local/adb4/${from}`);
  const hit = await cache.match(key);
  if (hit) return hit.json();
  let body, failTtl = 1800;
  try {
    const url = `https://aerodatabox.p.rapidapi.com/flights/airports/icao/LFML/${from}/${to}?withLeg=false&direction=Both&withCancelled=true&withCodeshared=false&withCargo=true&withPrivate=true&withLocation=false`;
    let r;
    for (let k = 0; k < 2; k++) {
      const wait = adbLast + (k ? 4000 : 2500) - Date.now();
      if (wait > 0) await new Promise(res => setTimeout(res, wait));
      adbLast = Date.now();
      r = await fetch(url, { headers: { 'X-RapidAPI-Key': env.ADB_KEY, 'X-RapidAPI-Host': 'aerodatabox.p.rapidapi.com' } });
      if (r.status !== 429) break;
    }
    if (r.status === 429) failTtl = 120; // simple dépassement du débit : on réessaie vite
    if (r.status === 204) body = { regs: {}, at: Date.now() };
    else {
      if (!r.ok) { const t = await r.text().catch(() => ''); let m = ''; try { m = JSON.parse(t).message || ''; } catch (e) { m = t.slice(0, 120); }
        throw new Error('AeroDataBox ' + r.status + (m ? ' : ' + m : '')); }
      const j = await r.json(), regs = {}, all = [];
      for (const [dir, list] of [['D', j.departures || []], ['A', j.arrivals || []]]) for (const f of list) {
        /* tous les mouvements (aviation générale et vols privés compris, withPrivate=true) : ceux absents du tableau de
           l'aéroport sont rendus à part (body.ga) */
        { const m = f.movement || {}, ap = m.airport || {}, tm = x => x && x.local ? x.local.slice(0, 16).replace(' ', 'T') : '';
          const t = tm(m.scheduledTime) || tm(m.revisedTime) || tm(m.runwayTime);
          if (t) all.push({ d: dir, n: (f.number || '').toUpperCase(), cs: f.callSign || '', t, rt: tm(m.revisedTime) || tm(m.runwayTime),
            reg: ((f.aircraft && f.aircraft.reg) || '').replace(/-/g, '').toUpperCase(), model: (f.aircraft && f.aircraft.model) || '',
            icao: ap.icao || '', iata: ap.iata || '', ville: ap.municipalityName || ap.shortName || ap.name || '',
            st: f.status || '', op: (f.airline && f.airline.name) || '', cargo: !!f.isCargo }); }
        const reg = f.aircraft && f.aircraft.reg, t = f.movement && f.movement.scheduledTime && f.movement.scheduledTime.local;
        if (!reg || !f.number || !t) continue;
        (regs[`${dir}|${f.number.replace(/\s/g, '').toUpperCase()}`] ||= []).push([t.slice(0, 16).replace(' ', 'T'), reg.replace(/-/g, '').toUpperCase(), (f.aircraft.model || '')]);
      }
      body = { regs, all, at: Date.now(), left: r.headers.get('x-ratelimit-requests-remaining') || '' };
    }
    const ttl = current ? 60 * Math.max(15, +(env.ADB_REFRESH_MIN || 360)) : 86400;
    await cache.put(key, new Response(JSON.stringify(body), { headers: { 'Cache-Control': `max-age=${ttl}` } }));
  } catch (e) {
    body = { regs: {}, err: String(e.message || e) };
    await cache.put(key, new Response(JSON.stringify(body), { headers: { 'Cache-Control': `max-age=${failTtl}` } }));
  }
  return body;
}
async function addRegs(env, body, now) {
  if (!env.ADB_KEY) return;
  const today = body.today, hier = parisDay(new Date(now.getTime() - 86400000));
  const h = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', hour: '2-digit', hourCycle: 'h23' }).format(now));
  // l'après-midi est lu dès le matin (vols cargo et AG du soir visibles à l'avance ; 30 nov. 2026)
  const wins = [[hier + 'T12:00', hier + 'T23:59', false], [today + 'T00:00', today + 'T11:59', h < 12], [today + 'T12:00', today + 'T23:59', true]];
  const res = [];
  for (const [a, b, c] of wins) res.push(await adbWindow(env, a, b, c)); // l'une après l'autre (limite 1 appel / s)
  // même n° de vol, horaire le plus proche à ±4 h (les horaires AeroDataBox et ceux du site peuvent différer)
  const regs = {};
  for (const x of res) for (const [k, l] of Object.entries(x.regs || {})) if (Array.isArray(l)) (regs[k] ||= []).push(...l);
  const ms = s => Date.parse(s + ':00Z');
  let n = 0, hit = 0;
  for (const l of Object.values(regs)) n += l.length;
  const put = (rows, dir) => rows.forEach(r => {
    const l = regs[`${dir}|${r.n.replace(/\s/g, '').toUpperCase()}`]; if (!l) return;
    const t = ms(r.t.slice(0, 16)); let best = null, d = 4 * 3600e3 + 1;
    for (const c of l) { const e = Math.abs(ms(c[0]) - t); if (e < d) { d = e; best = c; } }
    if (best) { r.reg = best[1]; r.type = best[2]; hit++; }
  });
  put(body.dep, 'D'); put(body.arr, 'A');
  // mouvements AeroDataBox absents du tableau de l'aéroport (aviation générale, vols privés, affaires) : aujourd'hui et demain
  const onBoard = new Set([...body.dep.map(r => 'D|' + r.n.replace(/\s/g, '').toUpperCase()), ...body.arr.map(r => 'A|' + r.n.replace(/\s/g, '').toUpperCase())]);
  const seen = new Set();
  body.ga = res.flatMap(x => x.all || []).filter(f => f.t.slice(0, 10) >= today && !onBoard.has(f.d + '|' + f.n.replace(/\s/g, ''))
    && !seen.has(f.d + f.n + f.t) && seen.add(f.d + f.n + f.t)).sort((a, b) => a.t < b.t ? -1 : 1);
  const err = res.find(x => x.err);
  body.adb = { n, hit, err: err ? err.err : '', left: (res.find(x => x.left) || {}).left || '' };
}
/* liste des vols (sans cache). withRegs = immatriculations AeroDataBox (pas pour la tâche planifiée : quota) */
async function buildVols(env, withRegs) {
  const now = new Date(), today = parisDay(now);
  const stopDay = parisDay(new Date(now.getTime() + 2 * 86400000)); // on garde aujourd'hui et demain
  const [dep, arr] = await Promise.all([fetchBoard('departures', stopDay), fetchBoard('arrivals', stopDay)]);
  if (!dep.rows.length && !arr.rows.length) throw new Error("tableau de l'aéroport vide ou illisible");
  const keep = r => r.t.slice(0, 10) >= today;
  // arrivées de la veille à partir de 14 h (heure de Paris) : pour retrouver les nightstops (arrivée la veille, départ ce matin)
  const veille = parisDay(new Date(now.getTime() - 86400000)) + 'T14:00';
  const body = { at: now.toISOString(), today, source: 'marseille.aeroport.fr (tableau public des vols)',
    maj: dep.maj || arr.maj, dep: dep.rows.filter(keep), arr: arr.rows.filter(r => r.t >= veille) };
  if (withRegs) await addRegs(env, body, now).catch(() => {});
  return body;
}
// Dernière liste valable gardée 24 h : si le site de l'aéroport tombe, l'appli la reçoit avec stale:true et l'erreur.
async function vols(origin, ctx, env) {
  const cache = caches.default, key = new Request('https://notam-cache.local/vols'), lastKey = new Request('https://notam-cache.local/vols-last');
  const hit = await cache.match(key);
  if (hit) return json(await hit.json(), 200, origin, { 'X-Cache': 'HIT' });
  try {
    const body = await buildVols(env, true), s = JSON.stringify(body);
    ctx.waitUntil(Promise.all([
      cache.put(key, new Response(s, { headers: { 'Cache-Control': `max-age=${VOLS_CACHE_SECONDS}` } })),
      cache.put(lastKey, new Response(s, { headers: { 'Cache-Control': 'max-age=86400' } }))]));
    return json(body, 200, origin, { 'X-Cache': 'MISS' });
  } catch (e) {
    const last = await cache.match(lastKey);
    if (last) { const b = await last.json(); b.stale = true; b.err = String(e.message || e); return json(b, 200, origin, { 'X-Cache': 'STALE' }); }
    return json({ error: String(e.message || e) }, 502, origin);
  }
}

/* ---------- Statut en direct d'UN vol : AeroDataBox, à la demande (bouton « Vérifier » de l'appli) ----------
   Appel : ?vol=KL1469&date=2026-11-27 → décollage réel / estimé à la provenance, arrivée estimée. 1 appel AeroDataBox,
   réponse gardée 5 min (plusieurs téléphones = un seul appel). Ajouté le 27 nov. 2026 (le site de l'aéroport affichait
   « A l'heure » pour un vol pas encore parti). */
const VOL_MAX_PER_HOUR = 30; // vérifications « en direct » nouvelles par heure, tous téléphones confondus (protège le quota)
async function volStatus(origin, env, nb, date) {
  nb = String(nb || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!/^[A-Z0-9]{2}\d{1,5}[A-Z]?$/.test(nb) || !/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return json({ error: 'paramètres invalides' }, 400, origin);
  if (!env.ADB_KEY) return json({ error: 'AeroDataBox non branché (secret ADB_KEY)' }, 500, origin);
  // réservé à l'appli (consomme le quota AeroDataBox) : origine vérifiée + plafond d'appels par heure
  if (!ORIGINS.includes(origin)) return json({ error: 'refusé' }, 403, origin);
  const cache = caches.default, key = new Request(`https://notam-cache.local/vol/${nb}/${date}`);
  const hit = await cache.match(key);
  if (hit) return json(await hit.json(), 200, origin, { 'X-Cache': 'HIT' });
  const hourKey = new Request(`https://notam-cache.local/vol-count/${Math.floor(Date.now() / 3600e3)}`);
  const used = +(await (await cache.match(hourKey) || new Response('0')).text()) || 0;
  if (used >= VOL_MAX_PER_HOUR) return json({ error: `trop de vérifications cette heure-ci (${VOL_MAX_PER_HOUR} max), réessaie un peu plus tard` }, 429, origin);
  await cache.put(hourKey, new Response(String(used + 1), { headers: { 'Cache-Control': 'max-age=3700' } }));
  const wait = adbLast + 2500 - Date.now(); if (wait > 0) await new Promise(r => setTimeout(r, wait)); adbLast = Date.now();
  const r = await fetch(`https://aerodatabox.p.rapidapi.com/flights/number/${nb}/${date}?withAircraftImage=false&withLocation=false`,
    { headers: { 'X-RapidAPI-Key': env.ADB_KEY, 'X-RapidAPI-Host': 'aerodatabox.p.rapidapi.com' } });
  if (r.status === 204) { const b = { nb, date, legs: [], at: Date.now() }; await cache.put(key, new Response(JSON.stringify(b), { headers: { 'Cache-Control': 'max-age=300' } })); return json(b, 200, origin); }
  if (!r.ok) return json({ error: 'AeroDataBox ' + r.status }, 502, origin);
  const z = x => x && x.utc ? x.utc.slice(0, 16).replace(' ', 'T') : '';
  const mv = m => m ? { icao: (m.airport || {}).icao || '', iata: (m.airport || {}).iata || '', ville: (m.airport || {}).municipalityName || (m.airport || {}).name || '',
    sched: z(m.scheduledTime), rev: z(m.revisedTime), runway: z(m.runwayTime), gate: m.gate || '', term: m.terminal || '' } : null;
  const legs = (await r.json()).map(f => ({ st: f.status || '', dep: mv(f.departure), arr: mv(f.arrival), reg: ((f.aircraft || {}).reg || '').replace(/-/g, '').toUpperCase(), model: (f.aircraft || {}).model || '' }));
  const b = { nb, date, legs, at: Date.now(), left: r.headers.get('x-ratelimit-requests-remaining') || '' };
  await cache.put(key, new Response(JSON.stringify(b), { headers: { 'Cache-Control': 'max-age=300' } }));
  return json(b, 200, origin, { 'X-Cache': 'MISS' });
}

/* ---------- Trafic en direct autour de LFML : OpenSky Network (ADS-B), pour repérer un avion en approche non prévu ----------
   Appel : ?traffic=1 → avions dans un carré d'environ 40 NM autour de Marseille-Provence (indicatif, altitude, vitesse verticale,
   distance). Réponse partagée 90 s (plusieurs téléphones = un seul appel OpenSky). Identifiants OAuth2 facultatifs (secrets
   OPENSKY_CLIENT_ID / OPENSKY_CLIENT_SECRET : 4 000 crédits par jour au lieu de 400 sans compte). Ajouté le 27 nov. 2026. */
const LFML_POS = [43.4393, 5.2214];
let osTok = null;
async function osToken(env) {
  if (!env.OPENSKY_CLIENT_ID || !env.OPENSKY_CLIENT_SECRET) return null;
  if (osTok && osTok.exp > Date.now() + 60e3) return osTok.t;
  const r = await fetch('https://auth.opensky-network.org/auth/realms/opensky-network/protocol/openid-connect/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: env.OPENSKY_CLIENT_ID, client_secret: env.OPENSKY_CLIENT_SECRET }), signal: AbortSignal.timeout(5000) });
  if (!r.ok) return null;
  const j = await r.json(); osTok = { t: j.access_token, exp: Date.now() + (j.expires_in || 1800) * 1000 }; return osTok.t;
}
const nmTo = (lat, lon) => { const rad = Math.PI / 180, [a0, b0] = LFML_POS, dl = (lat - a0) * rad, dn = (lon - b0) * rad;
  const x = Math.sin(dl / 2) ** 2 + Math.cos(lat * rad) * Math.cos(a0 * rad) * Math.sin(dn / 2) ** 2; return Math.round(3440 * 2 * Math.asin(Math.sqrt(x)) * 10) / 10; };
/* la / lo : position seulement près de LFML (8 NM), pour savoir laquelle des deux pistes parallèles est utilisée (30 déc. 2026) ;
   écartée si la précision annoncée est mauvaise (nic < 7) */
const near = (la, lo, d, nic) => d <= 8 && (nic == null || nic >= 7) ? { la: +la.toFixed(5), lo: +lo.toFixed(5) } : {};
async function trafficOpenSky(env) {
  const [la, lo] = LFML_POS, tok = await osToken(env).catch(() => null);
  const url = `https://opensky-network.org/api/states/all?lamin=${(la - .7).toFixed(2)}&lomin=${(lo - .95).toFixed(2)}&lamax=${(la + .7).toFixed(2)}&lomax=${(lo + .95).toFixed(2)}`;
  const r = await fetch(url, { headers: tok ? { Authorization: 'Bearer ' + tok } : {}, signal: AbortSignal.timeout(5000) });
  if (!r.ok) throw new Error('OpenSky ' + r.status);
  const j = await r.json();
  // states : [icao24, callsign, pays, t_pos, t_contact, lon, lat, alt_baro (m), au sol, vitesse (m/s), route, vz (m/s), …, alt_geo, squawk]
  const ac = (j.states || []).filter(x => x[5] != null && x[6] != null).map(x => ({ id: x[0], cs: (x[1] || '').trim(), pays: x[2] || '',
    alt: x[7] != null ? Math.round(x[7] * 3.281) : null, sol: !!x[8], gs: x[9] != null ? Math.round(x[9] * 1.944) : null, trk: x[10] != null ? Math.round(x[10]) : null,
    vz: x[11] != null ? Math.round(x[11] * 196.85) : null, sq: x[14] || '', d: nmTo(x[6], x[5]), ...near(x[6], x[5], nmTo(x[6], x[5])) }));
  return { at: Date.now(), t: j.time || 0, src: 'opensky', auth: !!tok, ac, left: r.headers.get('x-rate-limit-remaining') || '' };
}
// adsb.lol : rayon 40 NM autour de LFML, format readsb (alt_baro en ft ou « ground », baro_rate en ft/min)
async function trafficAdsbLol() {
  const W = await adsbWide();
  const ac = W.ac.map(x => { const sol = x.alt_baro === 'ground';
    return { id: x.hex || '', cs: String(x.flight || '').trim(), pays: '', alt: sol ? 0 : (typeof x.alt_baro === 'number' ? Math.round(x.alt_baro) : null), sol,
      gs: x.gs != null ? Math.round(x.gs) : null, trk: x.track != null ? Math.round(x.track) : null,
      vz: x.baro_rate != null ? Math.round(x.baro_rate) : x.geom_rate != null ? Math.round(x.geom_rate) : null, sq: x.squawk || '', d: nmTo(x.lat, x.lon), ...near(x.lat, x.lon, nmTo(x.lat, x.lon), x.nic) }; }).filter(a => a.d <= 40);
  return { at: W.at, t: Math.floor((W.now || Date.now()) / 1000), src: 'adsb.lol', auth: false, ac, left: W.left };
}
async function traffic(origin, env) {
  if (!ORIGINS.includes(origin)) return json({ error: 'refusé' }, 403, origin);
  const cache = caches.default, key = new Request('https://notam-cache.local/traffic');
  const hit = await cache.match(key);
  if (hit) { const hb = await hit.json(); return json(hb, hb.error ? 502 : 200, origin, { 'X-Cache': 'HIT' }); }
  // 1) OpenSky (compte de Raph si secrets présents) ; 2) secours adsb.lol (sans clé, licence ODbL) si OpenSky échoue ou est épuisé
  // OpenSky injoignable depuis Cloudflare (522 constaté le 29/11/2026) : après un échec, on le saute 30 min (pas 5 s d'attente à chaque fois)
  let body = null, osErr = '';
  const osDown = new Request('https://notam-cache.local/opensky-down'), down = await cache.match(osDown);
  if (down) osErr = (await down.text()) + ' (pause 30 min)';
  else { try { body = await trafficOpenSky(env); } catch (e) { osErr = String(e.message || e);
    await cache.put(osDown, new Response(osErr, { headers: { 'Cache-Control': 'max-age=1800' } })); } }
  if (!body) {
    try { body = await trafficAdsbLol(); body.secours = osErr; }
    catch (e) { const eb = { error: `${osErr} ; secours ${String(e.message || e)}` }; // échec gardé 1 min : pas un appel par téléphone
      await cache.put(key, new Response(JSON.stringify(eb), { headers: { 'Cache-Control': 'max-age=60' } })); return json(eb, 502, origin); }
  }
  await cache.put(key, new Response(JSON.stringify(body), { headers: { 'Cache-Control': 'max-age=90' } }));
  return json(body, 200, origin, { 'X-Cache': 'MISS' });
}


/* ---------- Position d'un avion par son immatriculation (demandé le 4 déc. 2026 : un vol retardé avait fait demi-tour vers FRA) ----------
   Appel : ?pos=D-AIJM (et &cs=LHX1086 en secours). Source adsb.lol (sans clé, ODbL). Réponse gardée 60 s par immatriculation. */
// Lecture LARGE d'adsb.lol (rayon 250 NM autour de LFML, ~380 avions en un appel), gardée 150 s et partagée entre le trafic
// (?traffic, filtré à 40 NM) et « Où est l'avion ? » (?pos) : le quota adsb.lol (500 / jour, partagé entre sites Cloudflare)
// ne permet pas un appel par avion. Ajouté le 4 déc. 2026 (session Mac) à la place d'un appel par immatriculation.
async function adsbWide() {
  const cache = caches.default, key = new Request('https://notam-cache.local/adsb-wide'), hit = await cache.match(key);
  if (hit) return hit.json();
  const [la, lo] = LFML_POS, r = await fetch(`https://api.adsb.lol/v2/point/${la}/${lo}/250`, { headers: { 'User-Agent': 'coa-outils-worker' }, signal: AbortSignal.timeout(9000) });
  if (!r.ok) throw new Error('adsb.lol ' + r.status);
  const j = await r.json(), body = { at: Date.now(), now: j.now || Date.now(), left: r.headers.get('x-ratelimit-remaining') || '', ac: (j.ac || []).filter(x => x.lat != null && x.lon != null) };
  await cache.put(key, new Response(JSON.stringify(body), { headers: { 'Cache-Control': 'max-age=150' } }));
  return body;
}
function posItem(x, reg) {
  const sol = x.alt_baro === 'ground', R = 6371, rad = d => d * Math.PI / 180, [la2, lo2] = LFML_POS;
  const dLa = rad(la2 - x.lat), dLo = rad(lo2 - x.lon), A = Math.sin(dLa / 2) ** 2 + Math.cos(rad(x.lat)) * Math.cos(rad(la2)) * Math.sin(dLo / 2) ** 2;
  const km = Math.round(2 * R * Math.asin(Math.sqrt(A))), brg = Math.round((Math.atan2(Math.sin(dLo) * Math.cos(rad(la2)), Math.cos(rad(x.lat)) * Math.sin(rad(la2)) - Math.sin(rad(x.lat)) * Math.cos(rad(la2)) * Math.cos(dLo)) * 180 / Math.PI + 360) % 360);
  return { found: true, reg: x.r || reg, cs: String(x.flight || '').trim(), lat: x.lat, lon: x.lon, sol, alt: sol ? 0 : (typeof x.alt_baro === 'number' ? Math.round(x.alt_baro) : null),
    gs: x.gs != null ? Math.round(x.gs) : null, trk: x.track != null ? Math.round(x.track) : null, vz: x.baro_rate != null ? Math.round(x.baro_rate) : null,
    sq: x.squawk || '', seen: x.seen_pos != null ? Math.round(x.seen_pos) : (x.seen != null ? Math.round(x.seen) : null), km, brg, at: Date.now() };
}
/* Position par immatriculation : ?pos=EI-DWO,F-HBNH (30 au plus ; réponse { list: { EIDWO: {...}, … } }), ou ?pos=EI-DWO seul (ancien
   format). D'abord dans la lecture large ; sinon (avion loin, au sol à sa provenance…) recherche individuelle /v2/reg, 3 par appel
   et 30 par heure au plus, gardée 10 min. */
async function position(origin, sp) {
  if (!ORIGINS.includes(origin)) return json({ error: 'refusé' }, 403, origin);
  const regs = [...new Set(String(sp.get('pos') || '').toUpperCase().split(',').map(x => x.replace(/[^A-Z0-9-]/g, '').slice(0, 10)).filter(Boolean))].slice(0, 30);
  if (!regs.length) return json({ error: 'immatriculation manquante' }, 400, origin);
  const norm = x => x.replace(/-/g, ''), cache = caches.default, list = {};
  let wide = null, err = '';
  try { wide = await adsbWide(); } catch (e) { err = String(e.message || e); }
  const idx = {}; if (wide) for (const x of wide.ac) if (x.r) idx[norm(String(x.r).toUpperCase())] = x;
  const hourKey = new Request(`https://notam-cache.local/pos-count/${Math.floor(Date.now() / 3600e3)}`);
  let used = +(await (await cache.match(hourKey) || new Response('0')).text()) || 0, calls = 0;
  for (const reg of regs) {
    const n = norm(reg); if (idx[n]) { list[n] = posItem(idx[n], reg); continue; }
    const k1 = new Request('https://notam-cache.local/pos1/' + n), h1 = await cache.match(k1);
    if (h1) { list[n] = await h1.json(); continue; }
    if (!reg.includes('-') || calls >= 3 || used >= 30) { list[n] = { found: false, reg, far: true, at: Date.now() }; continue; } // pas vu dans 250 NM
    calls++; used++;
    let item = { found: false, reg, at: Date.now() };
    try { const r = await fetch('https://api.adsb.lol/v2/reg/' + encodeURIComponent(reg), { headers: { 'User-Agent': 'coa-outils-worker' }, signal: AbortSignal.timeout(8000) });
      if (r.ok) { const x = ((await r.json()).ac || []).find(a => a.lat != null && a.lon != null); if (x) item = posItem(x, reg); } } catch (e) {}
    list[n] = item; await cache.put(k1, new Response(JSON.stringify(item), { headers: { 'Cache-Control': 'max-age=600' } }));
  }
  if (calls) await cache.put(hourKey, new Response(String(used), { headers: { 'Cache-Control': 'max-age=3700' } }));
  if (regs.length === 1 && !String(sp.get('pos')).includes(',')) { const one = list[norm(regs[0])] || { found: false, reg: regs[0] }; return json({ ...one, err }, 200, origin); } // ancien format
  return json({ list, err, at: Date.now() }, 200, origin);
}

/* ---------- Météo des provenances / destinations : aviationweather.gov (NOAA), sans clé ---------- */
// Appel : ?wx=LFPG,LFPO,EGSS (40 codes OACI au plus). Réponse gardée 10 min.
// METAR + TAF de plusieurs terrains (cache 10 min), utilisé par la route ?wx= et par les alertes météo LFML
async function wxFetch(ids) {
  const cache = caches.default, key = new Request('https://notam-cache.local/wx/' + ids.join(','));
  const hit = await cache.match(key);
  if (hit) return hit.json();
  const q = ids.join(','), h = { headers: { 'User-Agent': 'coa-outils-worker' } };
  const [m, t] = await Promise.all([fetch(`https://aviationweather.gov/api/data/metar?ids=${q}&format=json`, h),
    fetch(`https://aviationweather.gov/api/data/taf?ids=${q}&format=json`, h)]);
  if (!m.ok) throw new Error('aviationweather ' + m.status);
  const mj = m.status === 204 ? [] : await m.json(), tj = t.ok && t.status !== 204 ? await t.json().catch(() => []) : [];
  const st = {};
  for (const x of mj) { if (!x.icaoId) continue; const o = st[x.icaoId] ||= {}; if (o.obs && o.obs >= x.obsTime) continue;
    Object.assign(o, { metar: x.rawOb || '', obs: x.obsTime || 0, cat: x.fltCat || '', vis: x.visib ?? '', wx: x.wxString || '',
      wspd: x.wspd ?? null, wgst: x.wgst ?? null, clouds: x.clouds || [], name: x.name || '' }); }
  for (const x of tj) { if (!x.icaoId) continue; const o = st[x.icaoId] ||= {}; if (!o.taf) o.taf = x.rawTAF || ''; }
  const body = { at: new Date().toISOString(), source: 'aviationweather.gov (NOAA)', st };
  await cache.put(key, new Response(JSON.stringify(body), { headers: { 'Cache-Control': 'max-age=600' } }));
  return body;
}
async function wxMulti(origin, ctx, raw) {
  const ids = [...new Set(String(raw).split(',').map(x => x.trim().toUpperCase()).filter(x => /^[A-Z]{4}$/.test(x)))].sort().slice(0, 40);
  if (!ids.length) return json({ error: 'codes OACI manquants' }, 400, origin);
  try { return json(await wxFetch(ids), 200, origin); }
  catch (e) { return json({ error: String(e.message || e) }, 502, origin); }
}

/* ---------- Alertes NOTAM importants et météo LFML (tâche planifiée) ---------- */
// NOTAM : aire de mouvement (pistes, voies, aires de trafic, postes) et ILS, fermés / hors service / limités / travaux.
// Alerte quand un tel NOTAM apparaît, puis quand il entre en vigueur. NOTAM relus dans le cache commun (30 min).
const NOTAM_SUBJ = /^(M[RXNKPSTDUA]|I[A-Z])$/, NOTAM_COND = /^(LC|AS|AU|LT|LH|LW|HW)$/;
async function notamsCached(env) {
  const cache = caches.default, key = new Request('https://notam-cache.local/LFML');
  const hit = await cache.match(key);
  if (hit) return (await hit.json()).notams || [];
  if (!(env.AR_EMAIL && env.AR_PASSWORD)) return null;
  const notams = await fetchAutorouter('LFML', env);
  const body = { icao: 'LFML', at: new Date().toISOString(), source: 'autorouter.aero (base NOTAM européenne EAD)', count: notams.length, notams };
  await cache.put(key, new Response(JSON.stringify(body), { headers: { 'Cache-Control': `max-age=${CACHE_SECONDS}` } }));
  return notams;
}
const fmtZ = ms => { const d = new Date(ms); return `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')} ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}Z`; };
function notamEvents(list, sent, now) {
  const ev = [], first = !sent._ninit;
  for (const n of list) {
    const subj = (n.q || '').slice(1, 3), cond = (n.q || '').slice(3, 5);
    if (!NOTAM_SUBJ.test(subj) || !NOTAM_COND.test(cond)) continue;
    const st = Date.parse(n.start) || 0, perm = /PERM/i.test(n.end || ''), en = perm ? Infinity : (Date.parse(n.end) || Infinity);
    if (en < now) continue;
    const what = String(n.text || '').replace(/\s+/g, ' ').trim().slice(0, 100), active = st <= now;
    const when = perm ? `depuis le ${fmtZ(st)}, permanent` : active ? `jusqu'au ${fmtZ(en)}` : `du ${fmtZ(st)} au ${fmtZ(en)}`;
    if (!sent['nn|' + n.id]) {
      if (first) { sent['nn|' + n.id] = now; if (active) sent['na|' + n.id] = now; continue; } // 1re fois : on mémorise sans envoyer
      ev.push({ k: 'nn|' + n.id, type: 'notam', txt: `${active ? 'NOTAM en vigueur' : 'Nouveau NOTAM'} ${n.id} : ${what} (${when})` });
      if (active) sent['na|' + n.id] = now;
    } else if (active && !sent['na|' + n.id] && st > now - 3 * 3600e3) {
      ev.push({ k: 'na|' + n.id, type: 'notam', txt: `NOTAM en vigueur ${n.id} : ${what} (${when})` });
    }
  }
  sent._ninit = 1;
  return ev;
}
// Météo LFML : LVP (visibilité < 800 m ou plafond ≤ 200 ft), orage, vent ≥ 30 kt ou rafales ≥ 40 kt.
// Observé (METAR) ou prévu avec certitude au TAF dans les 3 h (les PROB ne déclenchent rien).
// Une alerte au début de l'épisode, puis rien tant qu'il dure ; nouvelle alerte possible 2 h après la fin.
function wxFlags(raw) {
  const w = raw.split(/\s+/), cavok = /\bCAVOK\b/.test(raw), vt = raw.match(/(?:^|\s)(\d{4})(?:NDV)?(?=\s|$)/);
  const vis = cavok ? 9999 : vt ? +vt[1] : null, ceil = Math.min(...[...raw.matchAll(/\b(BKN|OVC|VV)(\d{3})/g)].map(x => +x[2] * 100));
  const wm = raw.match(/\b(\d{3}|VRB)(\d{2,3})(?:G(\d{2,3}))?KT\b/);
  return { lvp: (vis != null && vis < 800) || ceil <= 200, ts: w.some(x => /^[+-]?(VC)?TS/.test(x)), wind: !!wm && (+wm[2] >= 30 || +(wm[3] || 0) >= 40),
    det: { vis, ceil, wind: wm ? `${+wm[2]} kt${wm[3] ? ' rafales ' + (+wm[3]) + ' kt' : ''}` : '' } };
}
function tafGroups(taf, nowMs) {
  const now = new Date(nowMs), Y = now.getUTCFullYear(), M = now.getUTCMonth(), D0 = now.getUTCDate();
  const at = (dd, hh) => { let m = M; if (+dd < D0 - 15) m++; else if (+dd > D0 + 15) m--; return Date.UTC(Y, m, +dd, +hh); };
  const body = String(taf).replace(/\s+/g, ' ').replace(/^TAF (AMD |COR )?\w{4} \d{6}Z /, '');
  const parts = body.split(/ (?=(?:PROB\d{2}|BECMG|FM\d{6})\b)|(?<!PROB\d{2}) (?=TEMPO\b)/), out = [];
  parts.forEach((g, i) => { let a, b; const fm = g.match(/^FM(\d{2})(\d{2})(\d{2})/), pr = g.match(/(\d{2})(\d{2})\/(\d{2})(\d{2})/);
    if (fm) { a = at(fm[1], fm[2]); const nx = (parts.slice(i + 1).find(x => /^FM/.test(x)) || '').match(/^FM(\d{2})(\d{2})/); b = nx ? at(nx[1], nx[2]) : Infinity; }
    else if (pr) { a = at(pr[1], pr[2]); b = at(pr[3], pr[4]); } else return;
    out.push({ a, b, prob: /^PROB/.test(g), kind: (g.match(/^(PROB\d{2} TEMPO|PROB\d{2}|TEMPO|BECMG|FM)/) || ['base'])[0], txt: g.replace(/^(PROB\d{2} )?(TEMPO |BECMG )?(FM\d{6} )?\d{4}\/\d{4} ?/, '') }); });
  return out;
}
function wxEvents(o, sent, now) {
  const ev = []; if (!o || !o.metar) return ev;
  const obsRaw = o.metar.replace(/^(METAR|SPECI)\s+\w{4}\s+\d{6}Z\s+(AUTO\s+)?/, '').split(/\s+(?:TEMPO|BECMG|NOSIG)\b/)[0];
  const obs = wxFlags(obsRaw), fc = { lvp: null, ts: null, wind: null };
  for (const g of tafGroups(o.taf || '', now)) { if (g.prob || g.b < now || g.a > now + 3 * 3600e3) continue; const f = wxFlags(g.txt);
    for (const k of ['lvp', 'ts', 'wind']) if (f[k] && !fc[k]) fc[k] = { g, f }; }
  const label = { lvp: 'conditions LVP', ts: 'orage', wind: 'vent fort' };
  const detail = (k, d) => k === 'lvp' ? [d.vis != null && d.vis < 800 ? `visibilité ${d.vis} m` : '', d.ceil <= 200 ? `plafond ${d.ceil} ft` : ''].filter(Boolean).join(', ') : k === 'wind' ? d.wind : '';
  for (const k of ['lvp', 'ts', 'wind']) {
    const on = obs[k] || !!fc[k], key = 'w|' + k;
    if (!on) { if (sent[key + '|on']) { delete sent[key + '|on']; sent[key + '|off'] = now; } continue; }
    if (sent[key + '|on'] || now - (sent[key + '|off'] || 0) < 2 * 3600e3 && sent[key]) continue;
    sent[key + '|on'] = 1; sent[key] = now;
    const txt = obs[k] ? `LFML : ${label[k]} observé${k === 'lvp' ? 'es' : ''}${detail(k, obs.det) ? ' (' + detail(k, obs.det) + ')' : ''}`
      : `LFML : ${label[k]} prévu${k === 'lvp' ? 'es' : ''} au TAF d'ici 3 h (${fc[k].g.kind === 'base' ? '' : fc[k].g.kind + ' '}${fmtZ(Math.max(fc[k].g.a, now)).slice(6)}${detail(k, fc[k].f.det) ? ', ' + detail(k, fc[k].f.det) : ''})`;
    ev.push({ k: key + '|' + now, type: 'meteo', txt });
  }
  return ev;
}


/* ---------- Risques LVP / dégivrage ≥ 90 % (demandé le 30 nov. 2026) : même calcul que l'appli (riskCalc, plus bas) ----------
   Un épisode : notification quand le risque atteint 90 %, rien de plus tant qu'il ne redescend pas sous 70 %, puis 2 h de pause. */
async function omCached(env) {
  try { const c = JSON.parse(await env.PUSH.get('om') || 'null'); if (c && Date.now() - c.at < 30 * 60e3) return c.h; } catch (e) {}
  try { const r = await fetch('https://api.open-meteo.com/v1/forecast?latitude=43.4393&longitude=5.2214&hourly=visibility,temperature_2m,dew_point_2m,wind_speed_10m,cloud_cover_low,cloud_cover,precipitation,snowfall,weather_code&forecast_hours=36&timezone=UTC&wind_speed_unit=kn');
    const j = await r.json(); if (j.hourly) { await env.PUSH.put('om', JSON.stringify({ at: Date.now(), h: j.hourly })); return j.hourly; } } catch (e) {}
  return null;
}
function riskEvents(R, sent, now) {
  const ev = [];
  for (const [k, r, lab] of [['lvp', R.lvp, 'risque LVP sur 12 h'], ['ice', R.ice, 'risque dégivrage ' + (R.ice && R.ice.label || '')]]) {
    if (!r || !r.ok) continue; const key = 'rk|' + k;
    if (r.pct < 70) { if (sent[key + '|on']) { delete sent[key + '|on']; sent[key + '|off'] = now; } continue; }
    if (r.pct < 90 || sent[key + '|on'] || now - (sent[key + '|off'] || 0) < 2 * 3600e3) continue;
    sent[key + '|on'] = 1;
    if (k === 'lvp' && sent['w|lvp|on']) continue; // déjà signalé par l'alerte « conditions LVP » (pas de doublon)
    const zf = t => String(t).replace(/\b(\d{2})Z\s?[–-]\s?(\d{2})Z\b/g, '$1:00–$2:00 Z').replace(/\b(\d{2})Z\b/g, '$1:00 Z'); // « 09Z » → « 09:00 Z »
    ev.push({ k: key + '|' + now, type: 'meteo', txt: `LFML : ${lab} ${r.pct} %${r.reasons && r.reasons[0] ? ' (' + zf(r.reasons[0][1]) + ')' : ''}` });
  }
  return ev;
}

/* ---------- Notifications (Web Push) : annulations, déroutements, retards ≥ 60 min, source en panne ---------- */
// Réglages Cloudflare : espace KV lié sous le nom PUSH ; variable VAPID_PUBLIC ; secret VAPID_PRIVATE ;
// déclencheur cron « */5 * * * * ». Sans eux, rien n'est envoyé (le reste du worker marche normalement).
// KV : « subs » = { id: { sub, prefs, at } }, « sent » = { clé d'alerte: horodatage } (gardé 36 h).
const PUSH_HOSTS = /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com|[a-z0-9.-]+\.push\.apple\.com)$/;
const PUSH_TYPES = ['annul', 'derout', 'retard', 'src', 'notam', 'meteo', 'lvp', 'ice'];
const PUSH_MAX_SUBS = 35; // offre gratuite : 50 sous-requêtes par exécution (vols, NOTAM, météo + 1 par téléphone)
const b64u = {
  enc: b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''),
  dec: s => { s = String(s).replace(/-/g, '+').replace(/_/g, '/'); s += '='.repeat((4 - s.length % 4) % 4); return Uint8Array.from(atob(s), c => c.charCodeAt(0)); },
};
const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
async function vapidAuth(env, endpoint) {
  const pub = b64u.dec(env.VAPID_PUBLIC), te = new TextEncoder();
  const key = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', d: env.VAPID_PRIVATE, x: b64u.enc(pub.slice(1, 33)), y: b64u.enc(pub.slice(33, 65)), ext: true },
    { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const part = o => b64u.enc(te.encode(JSON.stringify(o)));
  const unsigned = part({ typ: 'JWT', alg: 'ES256' }) + '.' + part({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: 'https://planning-equipe-coa.github.io/Outil-COA/' });
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, te.encode(unsigned));
  return `vapid t=${unsigned}.${b64u.enc(sig)}, k=${env.VAPID_PUBLIC}`;
}
// chiffrement du message (RFC 8291, aes128gcm)
async function pushEncrypt(sub, text) {
  const te = new TextEncoder(), uaPub = b64u.dec(sub.keys.p256dh), auth = b64u.dec(sub.keys.auth);
  const as = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPub = new Uint8Array(await crypto.subtle.exportKey('raw', as.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', uaPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, as.privateKey, 256));
  const hkdf = async (salt, ikm, info, len) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info },
    await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']), len * 8));
  const ikm = await hkdf(auth, ecdh, cat(te.encode('WebPush: info\0'), uaPub, asPub), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, te.encode('Content-Encoding: nonce\0'), 12);
  const k = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, k, cat(te.encode(text), new Uint8Array([2]))));
  const rs = new Uint8Array(4); new DataView(rs.buffer).setUint32(0, 4096);
  return cat(salt, rs, new Uint8Array([asPub.length]), asPub, ct);
}
async function pushSend(env, sub, msg) {
  const r = await fetch(sub.endpoint, { method: 'POST', body: await pushEncrypt(sub, JSON.stringify(msg)),
    headers: { 'TTL': '3600', 'Urgency': 'high', 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', 'Authorization': await vapidAuth(env, sub.endpoint) } });
  return r.status;
}
const pushOk = env => !!(env.PUSH && env.VAPID_PUBLIC && env.VAPID_PRIVATE);
async function subId(endpoint) { return b64u.enc(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(endpoint))).slice(0, 22); }
function validSub(s) {
  try { const u = new URL(s.endpoint); return u.protocol === 'https:' && PUSH_HOSTS.test(u.hostname) && s.endpoint.length < 1000 &&
    /^[A-Za-z0-9_-]{80,100}$/.test(s.keys.p256dh) && /^[A-Za-z0-9_-]{16,30}$/.test(s.keys.auth); } catch (e) { return false; }
}
/* Alertes seulement pendant le service : chaque téléphone en mode « shift » a un code de liaison (16 caractères) ;
   ses horaires de service sont dans KV « shifts:<code> » = { at, src, win: [[début ms, fin ms], …] }, envoyés par le
   Planning COA (automatique) ou par les cases cochées dans la Boîte à outils. Que des dates et heures, aucun nom. */
const normLink = x => String(x || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const linkOk = x => /^[A-HJ-NP-Z2-9]{16}$/.test(normLink(x));
const SHIFT_MARGIN = 15 * 60e3; // alertes dès 15 min avant la prise de service
const inWin = (w, t) => t >= w[0] - SHIFT_MARGIN && t < w[1];
async function shiftsPut(b, origin, env) {
  if (!b || !linkOk(b.link) || !Array.isArray(b.win) || b.win.length > 200) return json({ error: 'horaires invalides' }, 400, origin);
  const now = Date.now(), win = [];
  for (const w of b.win) { if (!Array.isArray(w) || w.length !== 2) continue; const [s0, e0] = w.map(Number);
    if (!(e0 > s0) || e0 - s0 > 16 * 3600e3 || s0 < now - 3 * 86400e3 || s0 > now + 75 * 86400e3) continue; win.push([s0, e0]); }
  win.sort((x, y) => x[0] - y[0]);
  await env.PUSH.put('shifts:' + normLink(b.link), JSON.stringify({ at: now, src: b.src === 'planning' ? 'planning' : 'manuel', win }), { expirationTtl: 90 * 86400 });
  return json({ ok: true, n: win.length }, 200, origin);
}
async function pushApi(request, origin, env, action) {
  if (action === 'key') return json({ key: env.VAPID_PUBLIC || '', ok: pushOk(env) }, 200, origin);
  if (request.method !== 'POST' || !ORIGINS.includes(origin)) return json({ error: 'refusé' }, 403, origin);
  if (!pushOk(env)) return json({ error: 'notifications pas encore configurées sur le relais' }, 503, origin);
  let b; try { b = await request.json(); } catch (e) { return json({ error: 'requête illisible' }, 400, origin); }
  if (action === 'shifts') return shiftsPut(b, origin, env);
  const sub = b && b.sub; if (!sub || !validSub(sub)) return json({ error: 'abonnement invalide' }, 400, origin);
  const id = await subId(sub.endpoint), subs = JSON.parse(await env.PUSH.get('subs') || '{}');
  if (action === 'unsub') { if (subs[id]) { delete subs[id]; await env.PUSH.put('subs', JSON.stringify(subs)); } return json({ ok: true }, 200, origin); }
  const prefs = (Array.isArray(b.prefs) ? b.prefs : PUSH_TYPES).filter(x => PUSH_TYPES.includes(x));
  if (action === 'sub') {
    if (!subs[id] && Object.keys(subs).length >= PUSH_MAX_SUBS) return json({ error: `liste pleine (${PUSH_MAX_SUBS} téléphones)` }, 409, origin);
    const link = linkOk(b.link) ? normLink(b.link) : '', mode = b.mode === 'shift' && link ? 'shift' : 'all';
    const risk = {}; for (const k of ['lvp', 'ice']) { const v = +(b.risk && b.risk[k]); risk[k] = [50, 70, 90].includes(v) ? v : 70; }
    subs[id] = { sub: { endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth } }, prefs, mode, link, risk, rk: (subs[id] && subs[id].rk) || {}, at: Date.now(), follow: (subs[id] && subs[id].follow) || [] };
    await env.PUSH.put('subs', JSON.stringify(subs));
    return json({ ok: true, n: Object.keys(subs).length, prefs, mode: subs[id].mode }, 200, origin);
  }
  if (action === 'follow') { // vols suivis par ce téléphone : [{ n: 'AF 7337', t: '2026-12-03T14:45', d: 'A'|'D' }], 10 au plus
    if (!subs[id]) return json({ error: "active d'abord les notifications sur ce téléphone" }, 404, origin);
    const old = subs[id].follow || [], list = (Array.isArray(b.follow) ? b.follow : []).slice(0, 10)
      .filter(f => f && /^[A-Z0-9]{2}\s?\d{1,5}[A-Z]?$/.test(f.n) && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(f.t) && (f.d === 'A' || f.d === 'D'))
      .map(f => { const t = f.t.slice(0, 16), o = old.find(x => x.n === f.n && x.t === t && x.d === f.d); return { n: f.n, t, d: f.d, last: o ? o.last : null }; });
    subs[id].follow = list; await env.PUSH.put('subs', JSON.stringify(subs));
    return json({ ok: true, n: list.length }, 200, origin);
  }
  if (action === 'status') {
    const r = subs[id]; if (!r) return json({ error: "ce téléphone n'est pas inscrit" }, 404, origin);
    const sh = r.link ? JSON.parse(await env.PUSH.get('shifts:' + r.link) || 'null') : null, now = Date.now();
    const next = sh ? (sh.win.find(w => w[1] > now) || null) : null;
    return json({ ok: true, mode: r.mode || 'all', prefs: r.prefs, shifts: sh ? { at: sh.at, src: sh.src, n: sh.win.filter(w => w[1] > now).length, next, now: !!sh.win.find(w => inWin(w, now)) } : null }, 200, origin);
  }
  if (action === 'test') {
    if (!subs[id]) return json({ error: "ce téléphone n'est pas inscrit" }, 404, origin);
    const st = await pushSend(env, subs[id].sub, { title: 'Boîte à outils COA', body: 'Notification de test : tout fonctionne.', tag: 'coa-test' });
    return json({ ok: st >= 200 && st < 300, status: st }, 200, origin);
  }
  return json({ error: 'action inconnue' }, 400, origin);
}
// heure locale de Paris « 2026-11-25T13:50:00 » → ms
function parisMs(t) {
  const g = Date.parse(t + 'Z'); if (isNaN(g)) return 0;
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
    .formatToParts(new Date(g)).reduce((o, x) => (o[x.type] = x.value, o), {});
  return g - (Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute) - g);
}
function delayMin(v) {
  const m = String(v.st).match(/(\d{1,2}):(\d{2})/); if (!m) return 0;
  let d = (+m[1] * 60 + +m[2]) - (+v.t.slice(11, 13) * 60 + +v.t.slice(14, 16)); if (d < -720) d += 1440; if (d > 720) d -= 1440; return d;
}
// Résumé de prise de service : fermetures / hors service (aire de mouvement, ILS) en cours ou qui commencent pendant le
// service, et météo LFML (LVP, orage, vent fort) observée ou prévue avec certitude d'ici la fin du service. [] si rien.
function briefing(prefs, nl, wx, now, end) {
  const L = [], short = t => String(t || '').replace(/\s+/g, ' ').trim().replace(/\.$/, '').slice(0, 70);
  if (prefs.includes('notam') && nl) {
    const span = n => [Date.parse(n.start) || 0, /PERM/i.test(n.end || '') ? Infinity : (Date.parse(n.end) || Infinity)];
    const c = nl.filter(n => NOTAM_SUBJ.test((n.q || '').slice(1, 3)) && /^(LC|AS|AU|LH)$/.test((n.q || '').slice(3, 5)) && span(n)[0] < end && span(n)[1] > now)
      .sort((a, b) => span(a)[0] - span(b)[0]);
    c.slice(0, 4).forEach(n => { const [st, en] = span(n); L.push(`${short(n.text)} (${st <= now ? (en === Infinity ? 'permanent' : "jusqu'au " + fmtZ(en)) : 'à partir du ' + fmtZ(st)})`); });
    if (c.length > 4) L.push(`… et ${c.length - 4} autre${c.length - 4 > 1 ? 's' : ''} NOTAM de fermeture`);
  }
  if (prefs.includes('meteo') && wx && wx.metar) {
    const obs = wxFlags(wx.metar.replace(/^(METAR|SPECI)\s+\w{4}\s+\d{6}Z\s+(AUTO\s+)?/, '').split(/\s+(?:TEMPO|BECMG|NOSIG)\b/)[0]);
    const lab = { lvp: 'conditions LVP', ts: 'orage', wind: 'vent fort' }, got = [];
    for (const k of ['lvp', 'ts', 'wind']) if (obs[k]) got.push(lab[k] + ' en ce moment');
    for (const g of tafGroups(wx.taf || '', now)) { if (g.prob || g.b < now || g.a > end) continue; const f = wxFlags(g.txt);
      for (const k of ['lvp', 'ts', 'wind']) if (f[k] && !obs[k] && !got.some(x => x.startsWith(lab[k]))) got.push(`${lab[k]} prévu${k === 'lvp' ? 'es' : ''} (${g.kind === 'base' ? '' : g.kind + ' '}${fmtZ(Math.max(g.a, now)).slice(6)})`); }
    if (got.length) L.push('Météo LFML : ' + got.join(', '));
  }
  return L;
}
async function pushRun(env) {
  if (!pushOk(env)) return;
  const subs = JSON.parse(await env.PUSH.get('subs') || '{}'); if (!Object.keys(subs).length) return;
  const sent = JSON.parse(await env.PUSH.get('sent') || '{}'), now = Date.now(), ev = [];
  let body = null, srcErr = '';
  try { body = await buildVols(env, false); } catch (e) { srcErr = String(e.message || e); }
  if (srcErr) ev.push({ k: 'src|' + parisDay(new Date()) + '|' + Math.floor(now / 3 / 3600e3), type: 'src', txt: "Vols du jour : le site de l'aéroport ne répond plus (" + srcErr.slice(0, 80) + ')' });
  else {
    for (const [list, arr] of [[body.dep, false], [body.arr, true]]) for (const v of list) {
      if (v.t.slice(0, 10) !== body.today) continue;
      const ms = parisMs(v.t), lbl = `${v.n} ${arr ? 'de' : 'vers'} ${v.ville} (${v.t.slice(11, 16)})`;
      if (v.cls === 'annulee') { if (ms > now - 3600e3) ev.push({ k: 'c|' + v.n + '|' + v.t, type: 'annul', txt: 'Annulé : ' + lbl }); }
      else if (/d[ée]rout|divert|d[ée]tourn/i.test(v.st + ' ' + v.cls)) { if (ms > now - 3 * 3600e3) ev.push({ k: 'd|' + v.n + '|' + v.t, type: 'derout', txt: 'Dérouté : ' + lbl }); }
      else if (v.cls !== 'vol-take-off') { const d = delayMin(v); if (d >= 60 && ms + d * 60e3 > now) ev.push({ k: 'r|' + v.n + '|' + v.t, type: 'retard', txt: `Retard +${d} min : ${lbl}` }); }
    }
  }
  // NOTAM importants et météo LFML (une source en panne n'empêche pas les autres alertes)
  let nl = null, wxo = null;
  // NOTAM : dernière réussite gardée dans KV (« nt-ok ») ; source en panne depuis plus d'1 h → alerte « src » (au plus toutes les 3 h)
  try { nl = await notamsCached(env); if (nl) { ev.push(...notamEvents(nl, sent, now)); if (now - (+(await env.PUSH.get('nt-ok')) || 0) > 30 * 60e3) await env.PUSH.put('nt-ok', String(now)); } }
  catch (e) { try { const ok = +(await env.PUSH.get('nt-ok')) || 0; if (ok && now - ok > 3600e3)
    ev.push({ k: 'ntsrc|' + Math.floor(now / (3 * 3600e3)), type: 'src', txt: `NOTAM LFML : source en panne depuis ${new Date(ok).toISOString().slice(11, 16)} Z (${String(e.message || e).slice(0, 70)}). Vérifier sur SOFIA.` }); } catch (x) {} }
  try { wxo = ((await wxFetch(['LFML'])).st || {}).LFML; ev.push(...wxEvents(wxo, sent, now)); } catch (e) {}
  // risques LVP / dégivrage : seuil choisi par chaque téléphone, envoyés seulement en service (5 déc. 2026, demandé) → boucle des abonnés
  let RR = null; try { if (wxo) RR = riskCalc({ metar: wxo.metar || '', taf: wxo.taf || '', om: await omCached(env), at: now }); } catch (e) {}
  const first = !sent._init, fresh = ev.filter(e => !sent[e.k]);
  // NOTAM gardés 90 jours (sinon un NOTAM long redeviendrait « nouveau »), le reste 36 h
  for (const k of Object.keys(sent)) if (k[0] !== '_' && !/\|o(n|ff)$/.test(k) && now - sent[k] > (/^n[na]\|/.test(k) ? 90 * 86400e3 : 36 * 3600e3)) delete sent[k];
  fresh.forEach(e => { sent[e.k] = now; }); sent._init = 1;
  let changed = false;
  // vols suivis : comparaison au relevé précédent, une notification par changement (statut / heure, porte, tapis, embarquement)
  const follow = {};
  if (body && !first) for (const [id, s] of Object.entries(subs)) {
    if (!s.follow || !s.follow.length) continue;
    const keep = [];
    for (const f of s.follow) {
      if (parisMs(f.t) < now - 6 * 3600e3) { changed = true; continue; } // vol passé depuis 6 h : suivi terminé
      keep.push(f);
      const v = (f.d === 'A' ? body.arr : body.dep).find(x => x.n === f.n && x.t.slice(0, 16) === f.t); if (!v) continue;
      const snap = { st: v.st || '', porte: v.porte || '', tapis: v.tapis || '', emb: v.emb || '' };
      if (!f.last) { f.last = snap; changed = true; continue; }
      const diff = [];
      if (snap.st !== f.last.st) diff.push(snap.st || 'statut effacé');
      if (snap.porte !== f.last.porte && snap.porte) diff.push(`porte ${f.last.porte ? f.last.porte + ' → ' : ''}${snap.porte}`);
      if (snap.tapis !== f.last.tapis && snap.tapis) diff.push(`tapis ${snap.tapis}`);
      if (snap.emb !== f.last.emb && snap.emb) diff.push(snap.emb);
      if (diff.length) { (follow[id] ||= []).push(`${v.n} ${f.d === 'A' ? 'de' : 'vers'} ${v.ville} (${v.t.slice(11, 16)}) : ${diff.join(' · ')}`); f.last = snap; changed = true; }
    }
    if (keep.length !== s.follow.length) s.follow = keep;
  }
  for (const [id, lines] of Object.entries(follow)) {
    const s = subs[id], msg = { title: lines.length > 1 ? `Vols suivis · ${lines.length} changements` : 'Vol suivi', body: lines.slice(0, 5).join('\n'), tag: 'coa-suivi-' + now, url: './#vols' };
    try { const st = await pushSend(env, s.sub, msg); if (st === 404 || st === 410) { delete subs[id]; } } catch (e) {}
  }
  const shiftCache = {};
  const shiftsOf = async l => l in shiftCache ? shiftCache[l] : (shiftCache[l] = JSON.parse(await env.PUSH.get('shifts:' + l) || 'null'));
  if (!first) for (const [id, s] of Object.entries(subs)) {
    const prefs = (s.prefs || PUSH_TYPES).concat(s.prefs && s.prefs.includes('meteo') && !s.risk ? ['lvp', 'ice'] : []);
    let mine = fresh.filter(e => prefs.includes(e.type)), brief = [];
    // mode « en service » : rien hors service ; résumé à la prise de service (ce qui a pu tomber pendant le repos)
    if (s.mode === 'shift' && s.link) {
      const sh = await shiftsOf(s.link).catch(() => null);
      if (sh && sh.win && sh.win.length) {           // pas encore d'horaires reçus : alertes à toute heure (l'appli le signale)
        const w = sh.win.find(x => inWin(x, now));
        if (!w) mine = [];
        else if (now <= w[0] + 30 * 60e3 && !sent['ps|' + s.link + '|' + w[0]]) { sent['ps|' + s.link + '|' + w[0]] = now; brief = briefing(prefs, nl, wxo, now, w[1]); }
      }
    }
    // risques LVP / dégivrage (types 'lvp' / 'ice') : seuil du téléphone (50, 70 ou 90 %), seulement pendant un service connu
    // (horaires du Planning COA ou jours cochés ; sans horaires reçus : à toute heure). Un épisode = une alerte ; fin quand le risque
    // repasse 20 points sous le seuil ; nouvelle alerte au plus tôt 2 h après.
    if (RR) { const sh = s.link ? await shiftsOf(s.link).catch(() => null) : null, onDuty = !(sh && sh.win && sh.win.length) || !!sh.win.find(x => inWin(x, now));
      s.rk = s.rk || {};
      for (const [k, r, lab] of [['lvp', RR.lvp, 'Risque LVP sur 12 h'], ['ice', RR.ice, 'Risque dégivrage ' + (RR.ice && RR.ice.label || '')]]) {
        if (!prefs.includes(k) || !r || !r.ok) continue; const thr = (s.risk && +s.risk[k]) || 70, st = s.rk[k] || {};
        if (r.pct < thr - 20) { if (st.on) { s.rk[k] = { off: now }; changed = true; } continue; }
        if (r.pct < thr || st.on || !onDuty || now - (st.off || 0) < 2 * 3600e3) continue;
        s.rk[k] = { on: now }; changed = true;
        const zf = t => String(t).replace(/\b(\d{2})Z\s?[–-]\s?(\d{2})Z\b/g, '$1:00–$2:00 Z').replace(/\b(\d{2})Z\b/g, '$1:00 Z');
        mine.push({ type: 'meteo', txt: `LFML : ${lab} ${r.pct} %${r.reasons && r.reasons[0] ? ' (' + zf(r.reasons[0][1]) + ')' : ''}` });
      } }
    if (!mine.length && !brief.length) continue;
    const kinds = [...new Set(mine.map(e => e.type === 'notam' ? 'notam' : e.type === 'meteo' ? 'wx' : 'vols'))];
    const name = kinds.length > 1 ? 'Boîte à outils COA' : { notam: 'NOTAM LFML', wx: 'Météo LFML', vols: 'Vols MRS' }[kinds[0]];
    const lines = [...brief, ...mine.map(e => e.txt)];
    const msg = brief.length ? { title: 'Début de service', body: lines.slice(0, 7).join('\n') + (lines.length > 7 ? '\n…' : '') }
      : mine.length === 1 ? { title: name, body: mine[0].txt } : { title: `${name} · ${mine.length} alertes`, body: lines.slice(0, 5).join('\n') + (lines.length > 5 ? '\n…' : '') };
    msg.tag = 'coa-' + (brief.length ? 'service' : kinds.join('-')) + '-' + now; msg.url = './#' + (brief.length || kinds.length > 1 ? 'home' : kinds[0]);
    try { const st = await pushSend(env, s.sub, msg); if (st === 404 || st === 410) { delete subs[id]; changed = true; } } catch (e) {}
  }
  await env.PUSH.put('sent', JSON.stringify(sent)); // alertes vues, épisodes météo, NOTAM déjà vus, résumés de prise de service envoyés
  if (changed) await env.PUSH.put('subs', JSON.stringify(subs));
}

/* ---------- Plan Parking LFML : saisies partagées entre appareils (31 déc. 2026) ----------
   L'appli chiffre ses saisies (postes, blocs, liens, indisponibilités, table des portes) avec une clé tirée du code
   MUA avant de les envoyer : le relais ne garde qu'un bloc illisible. L'identifiant (64 caractères hexadécimaux) est
   tiré du même code : sans le code, on ne peut ni lire ni écraser. GET ?pp=<id> → { rev, at, iv, ct } (ou { rev: 0 }) ;
   POST ?pp=<id> { base, iv, ct } → refusé (409) si quelqu'un a écrit depuis la version `base` : l'appli relit, fusionne
   et renvoie. Écritures plafonnées par jour (quota KV gratuit : 1000 écritures/jour pour tout le compte, partagé avec
   les notifications de la Boîte à outils). */
const PP_MAX_BYTES = 512 * 1024, PP_WRITES_PER_DAY = 300, PP_TTL = 30 * 86400;
async function ppApi(request, origin, env, id) {
  if (!ORIGINS.includes(origin)) return json({ error: 'refusé' }, 403, origin);
  if (!/^[0-9a-f]{64}$/.test(id || '')) return json({ error: 'identifiant invalide' }, 400, origin);
  if (!env.PUSH) return json({ error: 'stockage du relais absent (KV PUSH)' }, 503, origin);
  const k = 'pp:' + id, noStore = { 'Cache-Control': 'no-store' };
  const cur = await env.PUSH.get(k);
  if (request.method === 'GET') return new Response(cur || '{"rev":0}', { status: 200, headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors(origin), ...noStore } });
  if (request.method !== 'POST') return json({ error: 'méthode refusée' }, 405, origin);
  const txt = await request.text();
  if (txt.length > PP_MAX_BYTES) return json({ error: 'saisies trop volumineuses' }, 413, origin);
  let b; try { b = JSON.parse(txt); } catch (e) { return json({ error: 'requête illisible' }, 400, origin); }
  if (!b || !Number.isInteger(b.base) || typeof b.iv !== 'string' || b.iv.length > 32 || typeof b.ct !== 'string' || !b.ct) return json({ error: 'requête invalide' }, 400, origin);
  let rev = 0; try { rev = cur ? JSON.parse(cur).rev || 0 : 0; } catch (e) {}
  if (b.base !== rev) return json({ error: 'conflit', rev }, 409, origin, noStore);
  const cache = caches.default, dayKey = new Request(`https://notam-cache.local/pp-count/${id}/${Math.floor(Date.now() / 86400e3)}`);
  const used = +(await (await cache.match(dayKey) || new Response('0')).text()) || 0;
  if (used >= PP_WRITES_PER_DAY) return json({ error: `trop d'envois aujourd'hui (${PP_WRITES_PER_DAY} max), les saisies restent sur l'appareil` }, 429, origin);
  await cache.put(dayKey, new Response(String(used + 1), { headers: { 'Cache-Control': 'max-age=90000' } }));
  const rec = { rev: rev + 1, at: Date.now(), iv: b.iv, ct: b.ct };
  await env.PUSH.put(k, JSON.stringify(rec), { expirationTtl: PP_TTL });
  return json({ ok: true, rev: rec.rev, at: rec.at }, 200, origin, noStore);
}

export default {
  async scheduled(event, env, ctx) { ctx.waitUntil(pushRun(env)); },
  async fetch(request, env, ctx) {
    const origin = request.headers.get('Origin') || '';
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) });
    const sp = new URL(request.url).searchParams;
    if (sp.has('vols')) return vols(origin, ctx, env);
    if (sp.has('vol')) return volStatus(origin, env, sp.get('vol'), sp.get('date'));
    if (sp.has('traffic')) return traffic(origin, env);
    if (sp.has('pos')) return position(origin, sp);
    if (sp.has('wx')) return wxMulti(origin, ctx, sp.get('wx'));
    if (sp.has('push')) return pushApi(request, origin, env, sp.get('push'));
    if (sp.has('pp')) return ppApi(request, origin, env, sp.get('pp'));
    const icao = (new URL(request.url).searchParams.get('icao') || 'LFML').toUpperCase();
    if (!ALLOWED.includes(icao)) return json({ error: 'code non autorisé' }, 400, origin);
    const useAr = env.AR_EMAIL && env.AR_PASSWORD, useFaa = env.FAA_CLIENT_ID && env.FAA_CLIENT_SECRET;
    if (!useAr && !useFaa) return json({ error: 'identifiants manquants (secrets du worker)' }, 500, origin);

    const cache = caches.default;
    const key = new Request(`https://notam-cache.local/${icao}`);
    const hit = await cache.match(key);
    if (hit) { const body = await hit.json(); return json(body, 200, origin, { 'X-Cache': 'HIT' }); }

    try {
      const notams = useAr ? await fetchAutorouter(icao, env) : await fetchFaa(icao, env);
      const source = useAr ? 'autorouter.aero (base NOTAM européenne EAD)' : 'API NOTAM de la FAA';
      const body = { icao, at: new Date().toISOString(), source, count: notams.length, notams };
      ctx.waitUntil(cache.put(key, new Response(JSON.stringify(body), { headers: { 'Cache-Control': `max-age=${CACHE_SECONDS}` } })));
      return json(body, 200, origin, { 'X-Cache': 'MISS' });
    } catch (e) {
      return json({ error: String(e.message || e) }, 502, origin);
    }
  },
};

// RISK-START (généré par tools/sync_risk.py depuis index.html : ne pas modifier ici)
function riskCalc(S) {
function wxTok(toks){let vis=null,ceil=null,fg=false,br=false;
  for(const t of toks){let m;if(/^\d{4}$/.test(t)&&vis==null)vis=+t;else if(t==="CAVOK")vis=9999;
    else if(m=/^(BKN|OVC|VV)(\d{3})/.exec(t)){const h=+m[2]*100;if(ceil==null||h<ceil)ceil=h}
    else if(/^(\+|-|VC)?(MI|BC|PR|FZ)?FG$/.test(t))fg=!/^(VC|MI|BC|PR)/.test(t)||fg;else if(/BR$/.test(t))br=true}
  return {vis,ceil,fg,br}}
function tafWin(g,start){const d=/(\d{2})(\d{2})\/(\d{2})(\d{2})/.exec(g),f=/^FM(\d{2})(\d{2})(\d{2})/.exec(g),base=new Date(),Y=base.getUTCFullYear(),M=base.getUTCMonth();
  const at=(dd,hh,mm)=>{let t=Date.UTC(Y,M,+dd,+hh,+(mm||0));if(t-Date.now()>20*864e5)t=Date.UTC(Y,M-1,+dd,+hh,+(mm||0));if(Date.now()-t>20*864e5)t=Date.UTC(Y,M+1,+dd,+hh,+(mm||0));return t};
  if(f)return [at(f[1],f[2],f[3]),null];if(d)return [at(d[1],d[2]),at(d[3],d[4])];return [start,null]}
function lvpRisk(){const now=Date.now(),H12=now+12*3600e3,reasons=[];let pct=0,when=null,ipct=0,iwhen=null,metarClear=false;
  const bump=(p,txt,t)=>{reasons.push([p,txt]);if(p>pct){pct=p;when=t||null}},ibump=(p,txt,t)=>{reasons.push([p,txt,1]);if(p>ipct){ipct=p;iwhen=t||null}};
  if(S.metar&&now-S.at<3*3600e3){const [obs,...tr]=S.metar.split(/\s+(?=(?:TEMPO|BECMG|NOSIG)\b)/),o=wxTok(obs.split(/\s+/));
    if((o.vis!=null&&o.vis<800)||(o.ceil!=null&&o.ceil<300))bump(100,`Critères LVO atteints (METAR : ${[o.vis!=null&&o.vis<800?"visibilité "+o.vis+" m":"",o.ceil!=null&&o.ceil<300?"plafond "+o.ceil+" ft":""].filter(Boolean).join(", ")}) : seuil AMP RVR < 800 m / plafond < 300 ft`,"maintenant");
    else if(o.fg)bump(85,"Brouillard observé (METAR)","maintenant");
    else if((o.vis!=null&&o.vis<=1500)||(o.ceil!=null&&o.ceil<=500))bump(60,`Phase de préparation des LVO (METAR : ${o.vis!=null&&o.vis<=1500?"visibilité "+o.vis+" m":"plafond "+o.ceil+" ft"} ; seuil AMP ≤ 1 500 m / ≤ 1 000 ft)`,"maintenant");
    else if(o.ceil!=null&&o.ceil<=1000)bump(35,`Phase de préparation des LVO (METAR : plafond ${o.ceil} ft ≤ 1 000 ft)`,"maintenant");
    else if(o.br)bump(30,"Brume observée (METAR)","maintenant");
    tr.forEach(g=>{const x=wxTok(g.split(/\s+/));if(x.fg||(x.vis!=null&&x.vis<800)||(x.ceil!=null&&x.ceil<300))bump(/^TEMPO/.test(g)?60:80,`Tendance METAR (2 h) : ${/^TEMPO/.test(g)?"par moments":"devenant"} ${x.fg?"brouillard":x.vis!=null&&x.vis<800?"visibilité "+x.vis+" m":"plafond "+x.ceil+" ft"}`,"dans les 2 h")});
    const m=/\s(M?\d{2})\/(M?\d{2})\s/.exec(" "+obs+" "),w=/(\d{3}|VRB)(\d{2})(G\d{2})?KT/.exec(obs);
    if(m){const T=+m[1].replace("M","-"),Td=+m[2].replace("M","-"),sp=T-Td,kt=w?+w[2]:null,h=new Date().getUTCHours(),night=h>=17||h<=8;
      metarClear=!o.fg&&!o.br&&(o.vis==null||o.vis>=5000)&&(o.ceil==null||o.ceil>=1500)&&/NOSIG/.test(S.metar);
      if(sp<=1&&(kt==null||kt<=4)&&night)ibump(40,`Air saturé : écart température / point de rosée ${sp} °C, vent faible, de nuit (METAR)`);
      else if(sp<=2&&(kt==null||kt<=5)&&night)ibump(22,`Écart température / point de rosée faible (${sp} °C), de nuit (METAR)`)}}
  if(S.taf){const body=S.taf.replace(/^TAF\s+(AMD\s+|COR\s+)?LFML\s+\d{6}Z\s+/,""),val=/^(\d{4})\/(\d{4})/.exec(body);
    const parts=body.split(/(?<!PROB\d{2})\s+(?=(?:BECMG|TEMPO|PROB\d{2}|FM\d{6})\b)/);let prevEnd=null;
    parts.forEach((g,i)=>{const x=wxTok(g.split(/\s+/));let [a,b]=tafWin(i===0&&val?val[0]+"/"+val[1]:g,now);if(b==null)b=a+12*3600e3;
      if(b<now||a>H12)return;const lv=x.fg||(x.vis!=null&&x.vis<800)||(x.ceil!=null&&x.ceil<300),near=!lv&&((x.vis!=null&&x.vis<=1500)||(x.ceil!=null&&x.ceil<=1000));
      if(!lv&&!near)return;const pr=/^PROB(\d{2})/.exec(g),k=pr?+pr[1]:/^TEMPO/.test(g)?60:85,p=lv?k:Math.round(k*.4);
      const z=t=>new Date(t).toISOString().slice(11,13)+"Z";
      bump(p,`TAF : ${pr?`probabilité ${pr[1]} %`:/^TEMPO/.test(g)?"par moments":/^BECMG/.test(g)?"devenant":"prévu"} ${lv?(x.fg?"brouillard":x.vis!=null&&x.vis<800?"visibilité "+x.vis+" m":"plafond "+x.ceil+" ft"):("préparation LVO, "+(x.vis!=null&&x.vis<=1500?"visibilité "+x.vis+" m":"plafond "+x.ceil+" ft"))} de ${z(Math.max(a,now))} à ${z(b)}`,`${z(Math.max(a,now))}–${z(b)}`)})}
  if(S.om&&Date.now()-S.at<3*3600e3){const H=S.om,lowH=[];
    H.time.forEach((t,i)=>{const ms=Date.parse(t+":00Z");if(ms<now-3600e3||ms>H12)return;const v=H.visibility[i],sp=H.temperature_2m[i]-H.dew_point_2m[i],kt=H.wind_speed_10m[i];
      if(v<1000||(sp<=0.5&&kt<=3))lowH.push(t.slice(11,13)+"Z")});
    const minV=Math.min(...H.time.map((t,i)=>{const ms=Date.parse(t+":00Z");return ms>=now-3600e3&&ms<=H12?H.visibility[i]:99999}));
    if(lowH.length)ibump(Math.min(55,25+lowH.length*7),`Prévision des modèles : visibilité basse ou air saturé vers ${lowH.slice(0,4).join(", ")}${lowH.length>4?"…":""} (min. ${Math.round(minV)} m)`,lowH[0]+(lowH.length>1?"–"+lowH[lowH.length-1]:""));
    else if(minV<3000)ibump(15,`Prévision des modèles : visibilité jusqu'à ${Math.round(minV)} m`)}
  if(S.metar&&now-S.at<3*3600e3){const o=wxTok(S.metar.split(/\s+(?=(?:TEMPO|BECMG|NOSIG)\b)/)[0].split(/\s+/));if(o.vis!=null&&o.vis<350)reasons.unshift([101,"Visibilité sous 350 m : message 2 et follow-me (voir la fiche LVP)"])}
  /* calage du 30 nov. 2026 (retour de Raph) : signes indirects (air saturé, modèles) minorés quand le TAF du prévisionniste ne prévoit
     ni brouillard ni visibilité basse et que le METAR est dégagé avec NOSIG ; bonus +10 seulement avec un signe direct (METAR/TAF) */
  const direct=reasons.filter(r=>!r[2]&&r[0]>=30).length,tafSilent=!!S.taf&&!reasons.some(r=>/^TAF/.test(r[1]));
  if(ipct&&tafSilent&&metarClear&&!pct){ipct=Math.round(ipct*.6);reasons.forEach(r=>{if(r[2])r[0]=Math.round(r[0]*.6)});reasons.push([0,"Le TAF ne prévoit pas de brouillard et le METAR est dégagé (NOSIG) : signes des modèles minorés"])}
  if(ipct>pct){pct=ipct;when=iwhen}
  if(pct<95&&direct>=1&&reasons.filter(r=>r[0]>=30).length>=2)pct=Math.min(95,pct+10);
  const lvl=pct>=70?"élevé":pct>=40?"probable":pct>=15?"possible":"faible";
  return {pct,lvl,when,reasons:reasons.sort((a,b)=>b[0]-a[0]),ok:!!(S.metar||S.taf||S.om)}}
function icePoint(T,Td,o){/* o: {fz,sn,ra,fg,clear,night} → [pct, texte] */const sp=T-Td;
  if(o.fz)return [95,"précipitations verglaçantes"];if(o.sn)return [90,"neige ou grésil"];
  if(o.fg&&T<=0)return [80,`brouillard/brume à ${T} °C`];if(o.ra&&T<=3)return [70,`pluie ou bruine à ${T} °C`];
  if(o.night&&o.clear!==false&&T<=0&&sp<=3)return [75,`givre probable (${T} °C, point de rosée ${Td} °C)`];
  if(o.night&&T<=2&&sp<=2)return [60,`givre possible (${T} °C, point de rosée ${Td} °C)`];
  if(o.night&&T<=3)return [30,`températures proches du gel (${T} °C)`];
  if(o.night&&o.clear!==false&&T<=5)return [15,`nuit fraîche (${T} °C)`];return [0,""]}
function morningWin(){const now=Date.now(),d=new Date(now);let end=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate(),9);if(end<=now)end+=864e5;
  const lh=parseInt(new Intl.DateTimeFormat("en-GB",{hour:"2-digit",hourCycle:"h23",timeZone:"Europe/Paris"}).format(d),10);
  return {A:Math.max(now,end-7*3600e3),B:end,label:lh<10?"ce matin":"demain matin"}}
function givreRisk(){const now=Date.now(),W=morningWin(),A=W.A,B=W.B,reasons=[];let pct=0,when=null;
  const bump=(p,txt,t)=>{if(!p)return;reasons.push([p,txt]);if(p>pct){pct=p;when=t||null}},hr=new Date().getUTCHours(),isNight=h=>h>=16||h<=8;
  const kinds=toks=>{const j=" "+toks.join(" ")+" ";return {fz:/\s[-+]?(FZRA|FZDZ)\b/.test(j)||/\sFZ(RA|DZ)/.test(j),sn:/\s[-+]?(SH|BL|DR)?(SN|SG|PL|GS|GR)\b/.test(j)||/RASN|SNRA/.test(j),
    ra:/\s[-+]?(SH|TS)?(RA|DZ)\b/.test(j),fg:/\s(FZ)?FG\b|\sBR\b/.test(j)||/\sFZFG\b/.test(j),fzfg:/\sFZFG\b/.test(j)}};
  if(S.metar&&now-S.at<3*3600e3&&A-now<3*3600e3){const [obs,...tr]=S.metar.split(/\s+(?=(?:TEMPO|BECMG|NOSIG)\b)/),toks=obs.split(/\s+/),k=kinds(toks),m=/\s(M?\d{2})\/(M?\d{2})\s/.exec(" "+obs+" ");
    if(m){const T=+m[1].replace("M","-"),Td=+m[2].replace("M","-"),clear=!/(BKN|OVC)0[0-4]\d/.test(obs);
      if(k.fzfg)bump(85,"Brouillard givrant observé (METAR)","maintenant");
      const [p,t]=icePoint(T,Td,{...k,clear,night:true});bump(p,`METAR : ${t}`,"maintenant")}
    tr.forEach(g=>{const k2=kinds(g.split(/\s+/));if(k2.fz||k2.sn)bump(/^TEMPO/.test(g)?60:80,`Tendance METAR (2 h) : ${k2.fz?"précipitations verglaçantes":"neige ou grésil"}`,"dans les 2 h")})}
  if(S.taf){const body=S.taf.replace(/^TAF\s+(AMD\s+|COR\s+)?LFML\s+\d{6}Z\s+/,""),val=/^(\d{4})\/(\d{4})/.exec(body),z=t=>new Date(t).toISOString().slice(11,13)+"Z";
    body.split(/(?<!PROB\d{2})\s+(?=(?:BECMG|TEMPO|PROB\d{2}|FM\d{6})\b)/).forEach((g,i)=>{const k=kinds(g.split(/\s+/));if(!k.fz&&!k.sn&&!k.fzfg)return;
      let [a,b]=tafWin(i===0&&val?val[0]+"/"+val[1]:g,now);if(b==null)b=a+12*3600e3;if(b<A||a>B)return;
      const pr=/^PROB(\d{2})/.exec(g),w=pr?+pr[1]:/^TEMPO/.test(g)?60:85,p=Math.round(w*(k.fz?1:k.sn?.95:.85));
      bump(p,`TAF : ${pr?`probabilité ${pr[1]} %`:/^TEMPO/.test(g)?"par moments":/^BECMG/.test(g)?"devenant":"prévu"} ${k.fz?"précipitations verglaçantes":k.sn?"neige ou grésil":"brouillard givrant"} de ${z(Math.max(a,A))} à ${z(Math.min(b,B))}`,`${z(Math.max(a,A))}–${z(Math.min(b,B))}`)});
    const tn=/\bTN(M?\d{2})\/(\d{2})(\d{2})Z/.exec(S.taf);if(tn){const T=+tn[1].replace("M","-"),[a]=tafWin(`${tn[2]}${tn[3]}/${tn[2]}${tn[3]}`,now);
      if(a>=A-3*3600e3&&a<=B){const p=T<=0?55:T<=2?35:T<=4?15:0;bump(p,`TAF : température minimale prévue ${T} °C vers ${z(a)}`,z(a))}}}
  if(S.om&&S.om.weather_code&&Date.now()-S.at<3*3600e3){const H=S.om;let best=[0,""],bt=null,hrs=[];
    H.time.forEach((t,i)=>{const ms=Date.parse(t+":00Z");if(ms<A-3600e3||ms>B)return;const T=Math.round(H.temperature_2m[i]),Td=Math.round(H.dew_point_2m[i]),wc=H.weather_code[i],pr=H.precipitation[i]>0;
      const r=icePoint(T,Td,{fz:[56,57,66,67].includes(wc),sn:H.snowfall[i]>0||[71,73,75,77,85,86].includes(wc),ra:pr,fg:[45,48].includes(wc)||H.visibility[i]<1500,clear:H.cloud_cover[i]<60,night:isNight(+t.slice(11,13))});
      if(r[0]>=30)hrs.push(t.slice(11,13)+"Z");if(r[0]>best[0]){best=r;bt=t.slice(11,13)+"Z"}});
    if(best[0])bump(Math.min(best[0],best[0]>=60?best[0]-10:best[0]),`Prévision des modèles : ${best[1]} vers ${bt}${hrs.length>1?` (de ${hrs[0]} à ${hrs[hrs.length-1]})`:""}`,hrs.length>1?hrs[0]+"–"+hrs[hrs.length-1]:bt)}
  const strong=reasons.filter(r=>r[0]>=30).length;if(pct<95&&strong>=2)pct=Math.min(95,pct+10);
  const lvl=pct>=70?"élevé":pct>=40?"probable":pct>=15?"possible":"faible";
  return {pct,lvl,when,label:W.label,win:new Date(A).toISOString().slice(11,13)+"Z–09Z",reasons:reasons.sort((a,b)=>b[0]-a[0]),ok:!!(S.metar||S.taf||S.om)}}
return { lvp: lvpRisk(), ice: givreRisk() };
}
// RISK-END
