// Sept Mètres : appli indépendante de Carton Plein (adresse, installation, cache, stockage)
const fs = require('fs'), path = require('path');
const D = path.join(__dirname, '..', 'docs');
let ko = 0; const ok = (c, m) => { if (!c) { ko++; console.log('ÉCHEC', m); } else console.log('ok', m); };
const lire = f => fs.readFileSync(path.join(D, f), 'utf8');
const m = JSON.parse(lire('manifest.json'));
const SITE = 'https://ritemo.github.io/sept-metres/';
const portee = new URL(m.scope || './', SITE).href, debut = new URL(m.start_url, SITE).href;
ok(m.name === 'Sept Mètres', 'nom de l’appli');
// La leçon de l'étape 1 : une appli servie dans le périmètre d'une autre la remplace à l'installation
ok(!portee.startsWith('https://ritemo.github.io/carton-plein/') && !'https://ritemo.github.io/carton-plein/'.startsWith(portee), 'périmètre disjoint de celui de Carton Plein');
ok(debut.startsWith(portee) && portee === SITE, 'l’appli reste dans /sept-metres/');
const html = lire('index.html');
ok(!html.includes('carton-plein-'), 'aucune clé de stockage de Carton Plein');
ok(lire('sw.js').includes("startsWith('sept-metres-')"), 'ne vide jamais les caches de Carton Plein (même site github.io)');
ok(!html.includes('—'), 'pas de tiret cadratin');
if (ko) { console.log(ko + ' échec(s)'); process.exit(1); } else console.log('Sept Mètres : tout est bon');
