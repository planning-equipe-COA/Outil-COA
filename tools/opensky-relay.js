// Relais OpenSky pour la Boîte à outils COA — Val Town (gratuit, val de type HTTP).
// (Deno Deploy, prévu d'abord, ferme : plus d'inscriptions, arrêt en avril 2027.)
// Pourquoi : OpenSky refuse les connexions venant des serveurs Cloudflare (constaté le 29/11/2026), pas celles d'ailleurs.
// Ce relais ne fait qu'une chose : interroger OpenSky (avec le compte de Raph) pour la zone autour de Marseille-Provence
// et renvoyer la réponse brute au relais Cloudflare (coa-notam), qui la met en forme et en cache.
//
// À coller dans Val Town : nouveau val de type HTTP → coller → Save. L'adresse du val (…web.val.run) est le relais.
// Variables d'environnement (Settings → Environment variables du compte Val Town) :
//   OPENSKY_CLIENT_ID, OPENSKY_CLIENT_SECRET  (identifiants « API Client » d'OpenSky)
//   RELAY_KEY  (mot de passe partagé avec le relais Cloudflare : seul lui peut appeler ce relais)
// Appels :
//   https://<val>.web.val.run/?ping=1  → test : OpenSky répond-il depuis Deno ? (sans identifiants, ne renvoie qu'un code)
//   https://<val>.web.val.run/?states=1 avec l'en-tête X-Relay-Key → états des avions autour de LFML (JSON OpenSky)

const BOX = 'lamin=42.74&lomin=4.27&lamax=44.14&lomax=6.17'; // carré ~40 NM autour de LFML
let tok = null;

async function token() {
  const id = Deno.env.get('OPENSKY_CLIENT_ID'), secret = Deno.env.get('OPENSKY_CLIENT_SECRET');
  if (!id || !secret) return null;
  if (tok && tok.exp > Date.now() + 60e3) return tok.t;
  const r = await fetch('https://auth.opensky-network.org/auth/realms/opensky-network/protocol/openid-connect/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: id, client_secret: secret }),
    signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error('jeton OpenSky ' + r.status);
  const j = await r.json(); tok = { t: j.access_token, exp: Date.now() + (j.expires_in || 1800) * 1000 }; return tok.t;
}

const out = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8' } });

export default async function (req) {
  const q = new URL(req.url).searchParams;
  if (q.has('ping')) { // test d'accès : OpenSky sans compte, puis le jeton du compte si les identifiants sont déjà saisis
    try { const r = await fetch(`https://opensky-network.org/api/states/all?lamin=43.3&lomin=5.0&lamax=43.5&lomax=5.4`, { signal: AbortSignal.timeout(8000) });
      let jeton = "pas encore d'identifiants"; try { jeton = (await token()) ? 'ok' : jeton; } catch (e) { jeton = String(e.message || e); }
      return out({ opensky: r.status, ok: r.ok, jeton, cle: !!Deno.env.get('RELAY_KEY') }); }
    catch (e) { return out({ opensky: 0, ok: false, erreur: String(e.message || e) }); }
  }
  if (!q.has('states')) return out({ error: 'appel inconnu' }, 404);
  const key = Deno.env.get('RELAY_KEY');
  if (!key || req.headers.get('X-Relay-Key') !== key) return out({ error: 'refusé' }, 403);
  try {
    const t = await token();
    const r = await fetch(`https://opensky-network.org/api/states/all?${BOX}`, { headers: t ? { Authorization: 'Bearer ' + t } : {}, signal: AbortSignal.timeout(8000) });
    if (!r.ok) return out({ error: 'OpenSky ' + r.status }, 502);
    const j = await r.json();
    return out({ time: j.time || 0, states: j.states || [], auth: !!t, left: r.headers.get('x-rate-limit-remaining') || '' });
  } catch (e) { return out({ error: String(e.message || e) }, 502); }
}
