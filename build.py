"""Assemble Sept Mètres en un seul fichier : docs/index.html (plus sw.js, manifest, icône).
Lancer : python3 build.py"""
import json, re, os, shutil
ICI = os.path.dirname(os.path.abspath(__file__))
src = lambda f: open(os.path.join(ICI, 'src', f), encoding='utf-8').read()
ordre = json.loads(src('ordre.json'))
VERSION = re.search(r"sept-metres-(v\d+)", open(os.path.join(ICI, 'pwa', 'sw.js'), encoding='utf-8').read()).group(1)
jeu = '\n'.join(src(f) for f in ordre['moteur'])
ecrans = '\n'.join(src(f) for f in ordre['ecrans']).replace('__VERSION__', VERSION)
html = src('page.html').replace('__CSS__', src('style.css')).replace('__JEU__', jeu).replace('__ECRANS__', ecrans)
assert '—' not in html, 'tiret cadratin interdit'
assert not re.search(r'__(CSS|JEU|ECRANS|VERSION)__', html), 'marqueur non remplacé'
assert 'carton-plein-' not in html, 'Sept Mètres ne doit pas toucher aux clés de Carton Plein'
_noms = re.findall(r'^(?:async )?function ([A-Za-z_$][\w$]*)\s*\(', html, re.M)
_doubles = sorted({n for n in _noms if _noms.count(n) > 1})
assert not _doubles, 'fonctions définies deux fois : ' + ', '.join(_doubles)
_decl = re.findall(r'^(?:const|let) ([A-Za-z_$][\w$]*)\s*=', html, re.M)
_ddup = sorted({n for n in _decl if _decl.count(n) > 1})
assert not _ddup, f'Déclarations const/let en double : {_ddup}'
_croise = sorted(set(_noms) & set(_decl))
assert not _croise, f'Nom déclaré à la fois en function et en const/let : {_croise}'
sortie = os.path.join(ICI, 'docs'); os.makedirs(sortie, exist_ok=True)
open(os.path.join(sortie, 'index.html'), 'w', encoding='utf-8').write(html)
for f in ('sw.js', 'manifest.json', 'icone.svg'):
    shutil.copy(os.path.join(ICI, 'pwa', f), sortie)
shutil.copytree(os.path.join(ICI, 'pwa', 'logos'), os.path.join(sortie, 'logos'), dirs_exist_ok=True)  # logos des clubs de la poule
print(f'docs/index.html : {len(html.encode()) // 1024} Ko')
