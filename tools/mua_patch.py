"""Remplace des fiches MUA une par une dans le MUA chiffré, sans reconstruire depuis les 86 PDF (23 déc. 2026).

  MUA_CODE="…" python3 tools/mua_patch.py PATCH.json

PATCH.json (HORS du dépôt : document interne) :
  {"sheets": [{"poste": "7B", "date": "04/11/2026", "page": "13",
               "image": "/chemin/fiche.jpg" ou null (garde l'image en ligne),
               "avions": [{"t": "A350-900", "rdn": "A", "info": "…"}],
               "consignes": [{"n": "1", "t": "…"}],
               "synth": {… entrée de idx.synth.postes, voir mua_build.py} ou absent (synthèse inchangée)}]}

Pour chaque poste : la fiche (une seule fiche par poste) est remplacée, la nouvelle image chiffrée sous un nouvel id, l'ancienne
supprimée, l'alias de recherche et le texte recalculés, la synthèse remplacée si fournie. Les postes remplacés sont notés dans
idx["patched"] {poste: date} : un mua_build.py lancé ensuite depuis des PDF plus anciens s'arrête (sécurité « fiche plus ancienne »),
il faut alors ajouter les nouvelles fiches à la source (PDF) ou relancer ce script.
Code incorrect → arrêt sans rien toucher. Rien n'est écrit en clair dans le dépôt.
"""
import os, sys, json, base64, hashlib, secrets, io
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); out = os.path.join(here, '..', 'mua')
sys.path.insert(0, here)
from mua_build import aliases  # même calcul des alias de types que la construction complète

def main(path):
    code = os.environ.get('MUA_CODE', '').strip()
    if not code: sys.exit('MUA_CODE manquant')
    meta = json.load(open(os.path.join(out, 'meta.json')))
    aes = AESGCM(hashlib.pbkdf2_hmac('sha256', code.encode(), base64.b64decode(meta['salt']), meta['iter'], 32))
    enc = lambda b: (lambda iv: iv + aes.encrypt(iv, b, None))(os.urandom(12))
    raw = open(os.path.join(out, 'index.enc'), 'rb').read()
    try: idx = json.loads(aes.decrypt(raw[:12], raw[12:], None))
    except Exception: sys.exit('Code incorrect : rien n\'a été modifié.')
    patch = json.load(open(path)); todo = []
    for p in patch['sheets']:
        hits = [s for s in idx['sheets'] if p['poste'] in (s.get('postes') or [s['poste']])]
        if len(hits) != 1: sys.exit(f"Poste {p['poste']} : {len(hits)} fiche(s) trouvée(s), il en faut une. Rien n'a été modifié.")
        todo.append((p, hits[0]))
    drop = []
    for p, s in todo:
        if p.get('image'):
            im = Image.open(p['image']).convert('RGB'); buf = io.BytesIO()
            im.save(buf, 'JPEG', quality=80, optimize=True, progressive=True)
            nid = secrets.token_hex(6); open(os.path.join(out, nid + '.enc'), 'wb').write(enc(buf.getvalue()))
            drop.append(s['id']); s['id'] = nid; s['w'], s['h'] = im.size
        s['date'] = p['date']; s['page'] = p.get('page', s.get('page', ''))
        s['avions'] = p['avions']; s['consignes'] = p.get('consignes', [])
        s['alias'] = ' '.join(aliases(a['t']) for a in s['avions'])
        s['text'] = ' '.join([f"Poste {p['poste']} Départ avec repoussage"] + [f"{a['t']} {a['rdn']} {a['info']}" for a in s['avions']]
                             + [f"({c['n']}) {c['t']}" for c in s['consignes']])
        if p.get('synth'): idx.setdefault('synth', {}).setdefault('postes', {})[p['poste']] = p['synth']
        idx.setdefault('patched', {})[p['poste']] = p['date']
        print(f"{p['poste']} : fiche du {p['date']}, {len(s['avions'])} ligne(s) d'avions{' , nouvelle image' if p.get('image') else ''}")
    if 'retraits' in idx:
        from mua_retrait import apply_retraits
        print('retraits réappliqués :', apply_retraits(idx), 'ligne(s)')
    open(os.path.join(out, 'index.enc'), 'wb').write(enc(json.dumps(idx, ensure_ascii=False).encode()))
    for i in drop:
        f = os.path.join(out, i + '.enc')
        if os.path.exists(f): os.remove(f)
    print('index.enc réécrit ;', len(drop), 'ancienne(s) image(s) supprimée(s)')

if __name__ == '__main__':
    main(sys.argv[1])
