"""Importe la poule réelle (Honneur masculine, poule A) depuis le classeur de stats de Mathieu (export xlsx du Google Sheets).
Lancer : python3 outils/importer_stats.py chemin/vers/stats.xlsx   → écrit src/moteur/poule_honneur.js
Les notes de jeu sont calculées à partir des vraies stats (buts par match, réussite, arrêts) et du classement réel."""
import json, sys, hashlib, unicodedata
import openpyxl
wb = openpyxl.load_workbook(sys.argv[1], data_only=True)
COURTS = {'Pays Riolais HB': ('rioz', 'RIOZ', 'Rioz'), 'Doubs Central HB': ('doubs', 'DOUBS C.', 'Doubs Central'), 'HBC des Monts de Gy': ('gy', 'MONTS GY', 'Monts de Gy'),
  'HBC Franois (B)': ('franois', 'FRANOIS', 'Franois'), 'CA Pontarlier HB (B)': ('ponta', 'PONTA.', 'Pontarlier'), 'BEEX-VA PM HB (C)': ('beex', 'BEEX-VA', 'Beex-Va'),
  'HBC Gilley': ('gilley', 'GILLEY', 'Gilley'), 'HBC Danjoutin': ('danj', 'DANJOUT.', 'Danjoutin'), 'JA Maiche': ('maiche', 'MAÎCHE', 'Maîche'),
  'HBC Lure Villers (C)': ('lure', 'LURE', 'Lure Villers'), 'CS Vésulien Haute-Saône (C)': ('vesoul', 'VESOUL', 'Vesoul'), 'Palente Besançon HB (A)': ('palente', 'PALENTE', 'Palente')}
ACCENTS = {'Come': 'Côme'}
def nom_joli(n):
    n = ' '.join(n.split()); mots = n.split(' ')
    fam = [m for m in mots if m.isupper() and len(m) > 1]; pre = [m for m in mots if m not in fam]
    famille = ' '.join(w.capitalize() if '-' not in w else '-'.join(x.capitalize() for x in w.split('-')) for w in fam)
    prenom = ' '.join(ACCENTS.get(p, p) for p in pre)
    return prenom, famille
def bruit(s, a):  # écart stable tiré du nom : même joueur, mêmes notes
    return int(hashlib.md5(s.encode()).hexdigest()[:6], 16) % (2 * a + 1) - a
borne = lambda x, a, b: max(a, min(b, round(x)))
classement = {r[1]: r for r in wb['Classement général'].iter_rows(min_row=4, values_only=True) if r and r[1] and isinstance(r[0], (int, float))}
matchs = {}
for r in wb['_Data_Joueurs_J'].iter_rows(min_row=2, values_only=True):
    if r[0] and r[1]: matchs[(r[0], ' '.join(r[1].split()))] = sum(1 for x in r[3:25] if isinstance(x, (int, float)))  # colonnes B1 à B22 : buts par journée, vide si absent
salles = {}
for r in wb['_Matchs'].iter_rows(min_row=2, values_only=True):
    if r and r[1] and r[4]: salles.setdefault(r[1], r[4])
clubs = []
for nomc, (cid, court, ville) in COURTS.items():
    c = classement[nomc]; pts, j, diff = c[2], c[3], c[9]
    niveau = borne(54 + (pts / j - 1.8) * 3 + diff / j * 0.2, 46, 66)
    joueurs = []
    for r in wb['_Data_Joueurs'].iter_rows(min_row=2, values_only=True):
        if r[0] != nomc or not r[1] or r[1] == 'Non détaillé': continue
        brut = ' '.join(r[1].split()); mj = max(1, matchs.get((nomc, brut), 1)); buts, tirs, excl = r[2] or 0, r[3] or 0, r[5] or 0
        pct = buts / tirs if tirs else 0.5
        att = borne(niveau - 8 + buts / mj * 2.0 + (pct - 0.6) * 25 + bruit(brut + 'a', 2), 36, 80)
        df = borne(niveau + bruit(brut + 'd', 7) + min(3, excl / mj * 3), 36, 80)
        joueurs.append({'brut': brut, 'buts': buts, 'tirs': tirs, 'excl': excl, 'm': mj, 'att': att, 'def': df})
    gardiens = []
    for r in wb['_Data_Gardiens'].iter_rows(min_row=2, values_only=True):
        if r[0] != nomc or not r[1] or r[1] == 'Non détaillé': continue
        brut = ' '.join(r[1].split()); mj = max(1, r[3] or 1)
        gardiens.append({'brut': brut, 'arrets': r[2] or 0, 'm': mj, 'def': borne(niveau - 4 + (r[2] or 0) / mj * 0.9 + bruit(brut, 2), 38, 78)})
    noms_gb = {g['brut'] for g in gardiens}
    joueurs = [x for x in joueurs if x['brut'] not in noms_gb]
    joueurs.sort(key=lambda x: (-x['m'], -x['buts']))
    gardiens.sort(key=lambda x: -x['m'])
    sortie = []
    for x in joueurs[:14] + [dict(g, gb=True) for g in gardiens[:2]]:
        p, f = nom_joli(x['brut'])
        e = {'prenom': p, 'nom': f, 'm': x['m'], 'def': x['def']}
        if x.get('gb'): e.update(gb=1, arrets=x['arrets'])
        else: e.update(att=x['att'], buts=x['buts'], tirs=x['tirs'], excl=x['excl'])
        sortie.append(e)
    clubs.append({'id': cid, 'nom': nomc, 'court': court, 'ville': ville, 'niveau': niveau, 'salle': (salles.get(nomc.upper()) or '').title(), 'joueurs': sortie})
nom_id = {k: v[0] for k, v in COURTS.items()}
cal = [[int(r[0]), r[1].strftime('%Y-%m-%d'), nom_id[r[2]], nom_id[r[3]]] for r in wb['Calendrier'].iter_rows(min_row=2, values_only=True) if r and r[0]]
js = ('// Poule réelle : Honneur masculine, poule A, saison 2026-2027 (feuilles de match FFHandball, via le classeur de stats de Mathieu).\n'
      '// Généré par outils/importer_stats.py : ne pas modifier à la main.\n'
      'const POULE_HON = ' + json.dumps({'nom': 'Honneur masculine, poule A', 'saison': '2026-2027', 'clubs': clubs, 'calendrier': cal}, ensure_ascii=False, separators=(',', ':')) + ';\n')
open('src/moteur/poule_honneur.js', 'w', encoding='utf-8').write(js)
print(len(clubs), 'clubs', sum(len(c['joueurs']) for c in clubs), 'joueurs', len(cal), 'matchs', len(js) // 1024, 'Ko')
for c in clubs: print(c['court'], c['niveau'], c['salle'], len(c['joueurs']))
r = clubs[0]; [print(j['prenom'], j['nom'], j.get('att'), j['def'], j['m'], j.get('buts'), j.get('arrets')) for j in r['joueurs']]
