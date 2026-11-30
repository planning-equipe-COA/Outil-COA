"""Recopie le calcul des risques LVP / dégivrage de index.html dans le relais (tools/notam-worker.js).

Usage : python3 tools/sync_risk.py   (à relancer après toute modification de lvpRisk / givreRisk dans index.html,
puis redéployer le worker). Le code est placé entre « // RISK-START » et « // RISK-END », dans une fonction
riskCalc(S) où S = { metar, taf, om (prévision horaire Open-Meteo), at }.
"""
import os, re
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.join(here, '..')
src = open(os.path.join(root, 'index.html'), encoding='utf-8').read()

def grab(name):
    i = src.index('function ' + name + '(')
    j = src.index('{', i); d = 0
    for k in range(j, len(src)):
        if src[k] == '{': d += 1
        elif src[k] == '}':
            d -= 1
            if d == 0: return src[i:k + 1]
    raise SystemExit('fin introuvable : ' + name)

code = '\n'.join(grab(n) for n in ['wxTok', 'tafWin', 'lvpRisk', 'icePoint', 'morningWin', 'givreRisk'])
code = code.replace('WX.metar', 'S.metar').replace('WX.taf', 'S.taf').replace('WX.at', 'S.at').replace('OM.h', 'S.om').replace('OM.at', 'S.at')
block = ('// RISK-START (généré par tools/sync_risk.py depuis index.html : ne pas modifier ici)\n'
         'function riskCalc(S) {\n' + code + '\nreturn { lvp: lvpRisk(), ice: givreRisk() };\n}\n// RISK-END')
wp = os.path.join(here, 'notam-worker.js'); w = open(wp, encoding='utf-8').read()
w = re.sub(r'// RISK-START.*?// RISK-END', lambda m: block, w, flags=re.S) if '// RISK-START' in w else w.rstrip() + '\n\n' + block + '\n'
open(wp, 'w', encoding='utf-8').write(w); print('riskCalc mis à jour dans notam-worker.js')
