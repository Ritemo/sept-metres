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
| `src/style.css`, `src/page.html` | Apparence (direction « Parquet de salle ») et squelette de page |
| `pwa/` | Fichiers de l'appli installable (`sw.js`, `manifest.json`, icône) |
| `docs/` | Le jeu assemblé, servi par GitHub Pages. Ne pas modifier à la main |
| `tests/` | Vérifications automatiques et robots |

## Indépendance avec Carton Plein

Les deux jeux sont sur le même site (ritemo.github.io), donc ils partagent le stockage du navigateur. Pour qu'ils ne se gênent jamais :
- adresses disjointes (`/sept-metres/` et `/carton-plein/`) : l'installation de l'un ne remplace pas l'autre ;
- clés de stockage toutes préfixées `sept-metres-` ;
- le service worker ne supprime que ses propres caches.

Le code repris de Carton Plein (sauvegarde cloud) y est copié, pas partagé.

## Suivi

Spec : https://claude.ai/artifact/BoZuxjqiY2w9wSEp3UvKMX · Tickets : jalon « Sept Mètres v1 ».
