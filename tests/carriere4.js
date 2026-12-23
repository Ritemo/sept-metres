// Équilibrage sur 4 saisons : un manager raisonnable (investit, recrute, s'entraîne) doit progresser sans tout rafler
const fs = require('fs'), path = require('path'), vm = require('vm');
const SRC = path.join(__dirname, '..', 'src'), ordre = JSON.parse(fs.readFileSync(path.join(SRC, 'ordre.json'), 'utf8'));
const ctx = { console, localStorage: { getItem: () => null, setItem() { } } }; vm.createContext(ctx);
vm.runInContext(ordre.moteur.map(f => fs.readFileSync(path.join(SRC, f), 'utf8')).join('\n') + '\n;this.A={nouvellePartie,jourSuivant,faireSeance,simulerMatchRioz,appliquerMatch,ameliorer,embaucher,signerSponsor,rangRioz,nouvelleSaison,resoudreBarrage,divisionDe,ciblesMercato,approcher,chanceRecrue,lancerJeune,organiserEvenement,choisirPlan,planEchu,EVENEMENTS_CLUB,repartirPoint,libererJoueur,congedier,DIV_ORDRE,matchDeLaJournee};', ctx);
const A = ctx.A;
let ko = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'ÉCHEC ') + m); if (!c) ko++; };
const MODE = process.argv[2] || 'raisonnable';

function gerer(p) {
  for (const k of ['tribune', 'tableau', 'vestiaires', 'ecole', 'muscu', 'sono', 'buvette']) if (p.club.budget > 1500) A.ameliorer(p, k);
  for (const o of p.club.offres.slice()) A.signerSponsor(p, o.id);
  if (p.club.budget > 3000) for (const k of ['kine', 'adjoint']) A.embaucher(p, k);
  if (p.club.budget < 0) for (const k of ['adjoint', 'kine']) A.congedier(p, k); // un manager prudent coupe les salaires quand ça va mal
  for (const k of ['loto', 'vide']) A.organiserEvenement(p, k);
  if (!p.plan || A.planEchu(p)) A.choisirPlan(p, 'collectif');
  while (p.moi.points) { const av = p.moi.points; for (const a of ['reflexes', 'placement', 'sept', 'relance']) if (p.moi.points) A.repartirPoint(p, a); if (p.moi.points === av) break; }
  // Mercato : on vise les cibles qu'on a une vraie chance d'avoir, en promettant de la rotation
  const cibles = A.ciblesMercato(p).filter(c => !c.reponse).sort((a, b) => b.niveau - a.niveau);
  for (const c of cibles) { if (p.joueurs.length >= 16) break; if (A.chanceRecrue(p, c, 'rotation') > 0.4) A.approcher(p, c.cle, 'rotation'); }
  // Jeunes : on lance les plus prometteurs s'il y a de la place
  for (const y of (p.jeunes || []).slice().sort((a, b) => b.pot - a.pot)) if (p.joueurs.length < 15 && y.pot >= 65) A.lancerJeune(p, y.id);
}
function saison(p) {
  let v = 0, n = 0;
  while (!p.finie) {
    if (MODE !== 'passif') gerer(p);
    A.jourSuivant(p); A.faireSeance(p, 'tactique', 0.6); A.jourSuivant(p); A.faireSeance(p, 'tir', 0.6); A.jourSuivant(p); A.jourSuivant(p);
    const md = A.matchDeLaJournee(p), r = A.simulerMatchRioz(p);
    if (!md.amical) { n++; if (r.score[0] > r.score[1]) v++; }
    A.appliquerMatch(p, r); A.jourSuivant(p);
  }
  return { div: A.divisionDe(p), rang: A.rangRioz(p), v: Math.round(v / Math.max(1, n) * 100), budget: p.club.budget, issue: p.finSaison && (p.finSaison.issue === 'barrage' ? (A.resoudreBarrage(p), p.finSaison.issue) : p.finSaison.issue), effectif: p.joueurs.length, rep: p.club.reputation };
}
const resultats = [];
for (const graine of [21, 22, 23, 24]) {
  const p = A.nouvellePartie(graine), lignes = [];
  for (let s = 1; s <= 4; s++) { const r = saison(p); lignes.push(r); if (s < 4) A.nouvelleSaison(p); }
  console.log(`graine ${graine} : ` + lignes.map(l => `${l.div} ${l.rang}e (${l.v} % V, ${l.issue}, ${l.budget} €, ${l.effectif} j.)`).join(' → '));
  resultats.push(lignes);
}
if (MODE === 'raisonnable') {
  const plusHaut = resultats.map(l => Math.max(...l.map(x => A.DIV_ORDRE.indexOf(x.div))));
  ok(plusHaut.filter(i => i >= 1).length >= 3, `un manager raisonnable quitte l’Honneur en 4 saisons (${plusHaut.filter(i => i >= 1).length}/4 carrières)`);
  ok(plusHaut.filter(i => i >= 3).length <= 1, `mais n’atteint presque jamais la N3 aussi vite (${plusHaut.filter(i => i >= 3).length}/4)`);
  const titres = resultats.flat().filter(x => x.rang === 1).length;
  ok(titres <= 8, `pas de razzia : ${titres} titres sur 16 saisons`);
  const montees = resultats.flatMap(l => l.slice(0, -1).map((x, i) => ({ x, suiv: l[i + 1] }))).filter(o => A.DIV_ORDRE.indexOf(o.suiv.div) > A.DIV_ORDRE.indexOf(o.x.div));
  const dernier = montees.filter(o => o.suiv.rang === 12).length;
  ok(dernier <= Math.ceil(montees.length / 2), `un promu n’est pas condamné à finir dernier (${dernier}/${montees.length} promus derniers)`);
  ok(resultats.flat().every(x => x.budget > (/descend/.test(x.issue) ? -10000 : -4000)), "les comptes tiennent sur 4 saisons (un relégué peut finir dans le rouge, sans dépasser 10 000 € de dette)");
  const v = resultats.flat().map(x => x.v);
  ok(Math.max(...v) <= 92, `aucune saison à presque 100 % de victoires (max ${Math.max(...v)} %)`);
}
console.log(ko ? `${ko} échec(s)` : 'tout est bon'); process.exit(ko ? 1 : 0);
