"""Ajoute ou remplace des procédures dans mua/procedures.enc sans tout reconstruire (les sources de proc_build.py ne sont
pas toutes disponibles). Même code et même chiffrement que le MUA.

Usage : MUA_CODE="…" python3 tools/proc_patch.py PATCH.json        (ajoute / remplace)
        MUA_CODE="…" python3 tools/proc_patch.py --liste            (liste les procédures en ligne)
        MUA_CODE="…" python3 tools/proc_patch.py --retire "Catégorie" "Titre"
PATCH.json = {"items": [{"cat": "…", "title": "…", "date": "JJ/MM/AAAA", "ref": "…", "resume": "…", "etapes": [],
               "glance": [["icône", "libellé", "valeur **gras**"]], "text_file": "chemin du .md (hors dépôt)"}]}
Une procédure de même catégorie et même titre est remplacée (ses pages p-<id>-*.enc sont gardées si elle en avait).
Le fichier PATCH et les textes restent HORS du dépôt (public) : rien n'est écrit en clair ici.
"""
import os, sys, json, gzip, base64, hashlib
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
here = os.path.dirname(os.path.abspath(__file__)); out = os.path.join(here, '..', 'mua')
FIELDS = {'date': '', 'ref': '', 'resume': '', 'etapes': [], 'glance': [], 'finder': [], 'cargo': [], 'live': {}, 'types': [], 'dims': {}}

def key():
    code = os.environ.get('MUA_CODE', '').strip()
    if len(code.split('-')) < 3: sys.exit('MUA_CODE manquant')
    meta = json.load(open(os.path.join(out, 'meta.json')))
    return AESGCM(hashlib.pbkdf2_hmac('sha256', code.encode(), base64.b64decode(meta['salt']), meta['iter'], 32))

def main(args):
    aes = key(); path = os.path.join(out, 'procedures.enc'); b = open(path, 'rb').read()
    try: data = json.loads(aes.decrypt(b[:12], b[12:], None))
    except Exception: sys.exit('Code incorrect : rien n\'a été modifié.')
    items = data['items']
    if args[0] == '--liste':
        for it in items: print(f"{it['cat']} | {it['title']} | {it.get('date','')} | {len(it.get('text',''))} car. | {len(it.get('pages',[]))} page(s)")
        return
    if args[0] == '--retire':
        n = len(items); data['items'] = [it for it in items if not (it['cat'] == args[1] and it['title'] == args[2])]
        if len(data['items']) == n: sys.exit('Procédure introuvable.')
    else:
        base = os.path.dirname(os.path.abspath(args[0]))
        for p in json.load(open(args[0], encoding='utf-8'))['items']:
            it = {k: p.get(k, v) for k, v in FIELDS.items()}
            it.update(cat=p['cat'].strip(), title=p['title'].strip(), pages=[])
            tf = p.get('text_file'); it['text'] = open(os.path.join(base, tf), encoding='utf-8').read().strip() if tf else p.get('text', '')
            old = next((x for x in items if x['cat'] == it['cat'] and x['title'] == it['title']), None)
            if old: it['id'], it['pages'] = old['id'], old.get('pages', []); items[items.index(old)] = it; print('remplacée :', it['title'])
            else: it['id'] = hashlib.sha256((it['cat'] + ' - ' + it['title']).encode()).hexdigest()[:10]; items.append(it); print('ajoutée :', it['title'])
        items.sort(key=lambda x: (x['cat'], x['title']))
    raw = json.dumps(data, ensure_ascii=False).encode(); iv = os.urandom(12)
    open(path, 'wb').write(iv + aes.encrypt(iv, raw, None)); print('procedures.enc réécrit :', len(data['items']), 'procédures')

if __name__ == '__main__':
    if len(sys.argv) < 2: sys.exit(__doc__)
    main(sys.argv[1:])
