# Sept Mètres

Jeu de handball au téléphone : tu entraînes le Pays Riolais HB (Rioz), de l'Honneur jusqu'à la Starligue et la coupe d'Europe. Cousin de [Carton Plein](https://github.com/Ritemo/carton-plein), mais appli totalement indépendante.

Jouer : https://ritemo.github.io/sept-metres/ (s'installe comme une appli)

## Comment ça marche

```
src/  (les sources)
  │   python3 build.py
  ▼
docs/index.html  (le jeu complet en un seul fichier)
  │   GitHub Pages
  ▼
https://ritemo.github.io/sept-metres/
```

| Dossier | Contenu |
| --- | --- |
| `src/moteur/` | Les règles, sans affichage |
| `src/ecrans/` | Tout ce qui s'affiche |
| `src/moteur/poule_honneur.js` | La vraie poule (clubs, joueurs, calendrier), générée par `outils/importer_stats.py` |
| `src/style.css`, `src/page.html` | Apparence (identité « Sol de salle de hand », v2) et squelette de page |
| `pwa/` | Fichiers de l'appli installable (`sw.js`, `manifest.json`, icône, `logos/` des clubs) |
| `outils/` | Import des vraies données depuis le classeur de stats (export xlsx du Google Sheets de stats-hand) |
| `docs/` | Le jeu assemblé, servi par GitHub Pages. Ne pas modifier à la main |
| `tests/` | Vérifications automatiques et robots |

## Indépendance avec Carton Plein

Les deux jeux sont sur le même site (ritemo.github.io), donc ils partagent le stockage du navigateur. Pour qu'ils ne se gênent jamais :
- adresses disjointes (`/sept-metres/` et `/carton-plein/`) : l'installation de l'un ne remplace pas l'autre ;
- clés de stockage toutes préfixées `sept-metres-` ;
- le service worker ne supprime que ses propres caches.

Le code repris de Carton Plein (sauvegarde cloud) y est copié, pas partagé.

## Données réelles

Les joueurs, les notes et le calendrier viennent des feuilles de match FFHandball, via le classeur de stats de Mathieu. Pour les rafraîchir : exporter le Google Sheets en xlsx, puis `python3 outils/importer_stats.py chemin.xlsx` et `python3 build.py`. Les postes de Rioz sont dans `src/moteur/club.js` (`POSTES_RIOZ`). Les logos viennent de l'appli stats-hand.

## Coupe de France régionale

Rioz joue aussi la Coupe de France régionale (`src/moteur/coupe.js`), au format du règlement FFHandball : 4 tours régionaux en matchs secs (1er, 2e, 3e tour, 32e de finale), les finales de secteur (16e et 8e de finale le même jour), les finales de zone (quart et demie le même jour) et la finale. Les dates tombent sur les week-ends libres du calendrier de Rioz. Un nul se règle aux tirs au but (5 tireurs puis mort subite, tes réflexes sur 7 m comptent). Les tours régionaux opposent Rioz aux clubs de sa poule et à d'autres clubs de Bourgogne-Franche-Comté (vrais noms, effectifs fictifs) ; les clubs de la phase nationale (`CLUBS_NAT`) sont pour l'instant inventés. Les matchs de coupe font progresser les joueurs mais ne comptent pas dans les stats de championnat. L'onglet Classement > Coupe montre le parcours.

## Suivi

Spec : https://claude.ai/artifact/BoZuxjqiY2w9wSEp3UvKMX · Tickets : jalon « Sept Mètres v2 ».
