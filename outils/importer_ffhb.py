"""Importe les poules réelles au-dessus de l'Honneur (Excellence, Prénationale, Nationale 3) depuis les pages de match FFHandball.
Les fichiers outils/ffhb/<division>.txt sont relevés dans Chrome (listes de joueurs et buts de chaque rencontre jouée) :
  une ligne par club : NOM<TAB>J,V,N,D,BP,BC<TAB>PRENOM NOM|matchs|buts|numéros;...
Lancer : python3 outils/importer_ffhb.py   → écrit src/moteur/divisions.js
Mêmes formules que importer_stats.py (Honneur), décalées par division ; sans tirs connus, l'attaque vient des buts par match."""
import json, hashlib, re, unicodedata
DIVS = [('exc', 'Excellence', 'Excellence masculine, poule A (Ligue Bourgogne-Franche-Comté)', 6),
        ('pn', 'Prénationale', 'Prénationale masculine (Ligue Bourgogne-Franche-Comté)', 12),
        ('n3', 'Nationale 3', 'Nationale 3 masculine, poule 6', 18)]
COURTS = {  # nom fédéral : (id, nom court sur le tableau, ville)
 "HBC VAL DE L'OGNON": ('ognon', 'OGNON', "Val de l'Ognon"), 'LUXEUIL HB': ('luxeuil', 'LUXEUIL', 'Luxeuil'),
 'ENT. SAONE MAMIROLLE HB (B)': ('mamir2', 'MAMIROLLE', 'Saône-Mamirolle'), 'HBC LURE VILLERS (B)': ('lure2', 'LURE B', 'Lure Villers'),
 'HB ORCHAMPS VENNES': ('orchamps', 'ORCHAMPS', 'Orchamps-Vennes'), 'GRAND BESANCON DOUBS HB (C)': ('gbdh', 'GBDH', 'Besançon'),
 'JURA SUD HB': ('jurasud', 'JURA SUD', 'Jura Sud'), 'HBC GRANDVILLARS': ('grandv', 'GRANDVIL.', 'Grandvillars'),
 'CA MORTEAU HB': ('morteau', 'MORTEAU', 'Morteau'), 'HBC QUINGEY VAL DE LOUE': ('quingey', 'QUINGEY', 'Quingey'),
 'BEEX-VA PM HB (B)': ('beex2', 'BEEX-VA B', 'Beex-Va'), 'HBC NOIDANS': ('noidans', 'NOIDANS', 'Noidans'),
 'CONV. CHAUSSIN/DOLE (+16M) (A)': ('dole', 'DOLE', 'Chaussin-Dole'), 'CHEVIGNY ST SAUVEUR HB': ('chevigny', 'CHEVIGNY', 'Chevigny'),
 'HBC TALANT': ('talant', 'TALANT', 'Talant'), 'CA PONTARLIER HB': ('ponta1', 'PONTA.', 'Pontarlier'),
 'HBC SEMUR-EN-AUXOIS': ('semur', 'SEMUR', 'Semur-en-Auxois'), 'US LEDONIENNE': ('lons', 'LONS', 'Lons-le-Saunier'),
 'MACON HB': ('macon', 'MÂCON', 'Mâcon'), 'CS FONTAINE-LES-DIJON HB': ('fontaine', 'FONTAINE', 'Fontaine-lès-Dijon'),
 'ALC LONGVIC (B)': ('longvic', 'LONGVIC', 'Longvic'), 'HB ARBOIS POLIGNY': ('arbois', 'ARBOIS', 'Arbois-Poligny'),
 'BEEX-VA PAYS DE MONTBELIARD HB': ('beex1', 'BEEX-VA', 'Montbéliard'), 'CL MARSANNAY HB (B)': ('marsan', 'MARSANNAY', 'Marsannay'),
 'CERCLE SPORTIF VESULIEN HAUTE SAONE': ('vesoul1', 'VESOUL', 'Vesoul'), 'HBC LURE VILLERS': ('lure1', 'LURE', 'Lure Villers'),
 'HOENHEIM': ('hoenheim', 'HOENHEIM', 'Hoenheim'), 'THIONVILLE MOSELLE HANDBALL': ('thionv', 'THIONVILLE', 'Thionville'),
 'SARREBOURG MOSELLE SUD HANDBALL': ('sarreb', 'SARREBOURG', 'Sarrebourg'), 'HAGUENAU': ('haguenau', 'HAGUENAU', 'Haguenau'),
 'HBC FRANOIS': ('franois1', 'FRANOIS', 'Franois'), 'VAL DE GRAY HB': ('gray', 'GRAY', 'Gray'),
 'E. STRASBOURG SCHILTIGHEIM ALSACE HANDBALL': ('strasb', 'STRASBOURG', 'Strasbourg'), 'ENT. NANCY / VILLERS': ('nancy', 'NANCY', 'Nancy'),
 'ENTENTE SAONE MAMIROLLE HB': ('mamir1', 'MAMIROLLE', 'Saône-Mamirolle'), 'ILLKIRCH GRAFFENSTADEN': ('illkirch', 'ILLKIRCH', 'Illkirch')}
def bruit(s, a): return int(hashlib.md5(s.encode()).hexdigest()[:6], 16) % (2 * a + 1) - a
borne = lambda x, a, b: max(a, min(b, round(x)))
def joli(mot): return '-'.join(p.capitalize() for p in mot.split('-'))
def nom_joli(brut, nb_prenoms=1):
    m = brut.replace('--', '-').split(); p = ' '.join(joli(x) for x in m[:nb_prenoms]); f = ' '.join(joli(x) for x in m[nb_prenoms:])
    return p, f
PRENOMS_COMPOSES = {'JEAN', 'PIERRE', 'PAUL'}
GB_NUMS = {'1', '12', '16', '99', '20', '30', '32', '33', '34', '37', '61', '76', '77', '88', '91', '95', '97', '22'}
LOGOS = dict(l.split('=', 1) for l in open('outils/ffhb/logos.txt', encoding='utf-8').read().strip().split('\n'))  # fichiers sur media-logos-clubs.ffhandball.fr/64/
sortie = {}
for cle, nom_div, libelle, decal in DIVS:
    clubs = []
    for ligne in open(f'outils/ffhb/{cle}.txt', encoding='utf-8').read().strip().split('\n'):
        nomc, st, js = ligne.split('\t'); j, v, n, d, bp, bc = map(int, st.split(','))
        pts = v * 3 + n * 2 + d; diff = bp - bc  # barème hand : victoire 3, nul 2, défaite 1
        niveau = borne(54 + decal + (pts / j - 1.8) * 3 + diff / j * 0.2, 46 + decal, 66 + decal)
        jou = []
        for e in js.split(';'):
            brut, m, b, nums = e.split('|'); m, b = int(m), int(b); nums = nums.split('/')
            jou.append({'brut': brut, 'm': m, 'b': b, 'nums': nums})
        gb = sorted([x for x in jou if x['m'] >= 2 and x['b'] / x['m'] <= 0.25 and any(k in GB_NUMS for k in x['nums'])], key=lambda x: -x['m'])[:2]
        if not gb: gb = sorted([x for x in jou if x['m'] >= 3 and x['b'] / x['m'] <= 0.2], key=lambda x: (x['b'] / x['m'], -x['m']))[:2]  # sans numéro typique : les moins buteurs
        gbn = {x['brut'] for x in gb}
        champ = sorted([x for x in jou if x['brut'] not in gbn], key=lambda x: (-x['m'], -x['b']))[:14]
        cid, court, ville = COURTS[nomc]; out = []
        for x in champ + [dict(g, gb=True) for g in gb]:
            mots = x['brut'].split(); np_ = 2 if (len(mots) > 2 and mots[0] in PRENOMS_COMPOSES and mots[1] in {'LOUIS', 'BAPTISTE', 'MARC', 'PAUL', 'FRANCOIS', 'JEAN'}) else 1
            if '-' in mots[0] and mots[0].split('-')[0] in PRENOMS_COMPOSES: np_ = 1
            p, f = nom_joli(x['brut'], np_)
            mj = max(1, x['m'])
            if x.get('gb'): out.append({'prenom': p, 'nom': f, 'm': x['m'], 'def': borne(niveau - 2 + bruit(x['brut'], 3), 38 + decal, 78 + decal), 'gb': 1, 'arrets': 0})
            else: out.append({'prenom': p, 'nom': f, 'm': x['m'], 'att': borne(niveau - 6 + x['b'] / mj * 2.0 + bruit(x['brut'] + 'a', 2), 36 + decal, 80 + decal),
                              'def': borne(niveau + bruit(x['brut'] + 'd', 7), 36 + decal, 80 + decal), 'buts': x['b']})
        if len(gb) == 0: print('pas de gardien repéré :', nomc)
        clubs.append({'id': cid, 'nom': nomc.title(), 'court': court, 'ville': ville, 'niveau': niveau, 'logo': LOGOS.get(nomc), 'joueurs': out})
    sortie[cle] = {'cle': cle, 'nom': nom_div, 'libelle': libelle, 'saison': '2026-2027', 'clubs': clubs}
    print(nom_div, [(c['court'], c['niveau'], len(c['joueurs'])) for c in clubs])
js = ('// Poules réelles au-dessus de l\'Honneur, saison 2026-2027 (pages de match FFHandball, relevées le 21 décembre 2026).\n'
      '// Généré par outils/importer_ffhb.py : ne pas modifier à la main.\n'
      'const DIVISIONS_REELLES = ' + json.dumps(sortie, ensure_ascii=False, separators=(',', ':')) + ';\n')
open('src/moteur/divisions.js', 'w', encoding='utf-8').write(js)
print(len(js) // 1024, 'Ko')
