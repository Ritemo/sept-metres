// L'héritage : projet du président sur 5 saisons, légendes, maillots retirés, nom de la salle
const fs = require('fs'), path = require('path'), vm = require('vm');
const SRC = path.join(__dirname, '..', 'src'), ordre = JSON.parse(fs.readFileSync(path.join(SRC, 'ordre.json'), 'utf8'));
const ctx = { console, localStorage: { getItem: () => null, setItem() { } } }; vm.createContext(ctx);
vm.runInContext(ordre.moteur.map(f => fs.readFileSync(path.join(SRC, f), 'utf8')).join('\n') + '\n;this.A={nouvellePartie,jourSuivant,faireSeance,simulerMatchRioz,appliquerMatch,nouvelleSaison,resoudreBarrage,initHeritage,retirerMaillot,nommerSalle,NOMS_SALLE,salleOfferte,numerosRetires,departLegende,lancerJeune,nouveauxJeunes,OBJECTIFS_PROJET,ameliorer,signerSponsor};', ctx);
const A = ctx.A;
let ko = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'ÉCHEC ') + m); if (!c) ko++; };
const p = A.nouvellePartie(9), h = A.initHeritage(p);
ok(h.projet && h.projet.objectifs.length === 3 && h.projet.fin === 5 && h.projet.objectifs[0].id === 'division', `projet du président : ${h.projet.objectifs.map(o => A.OBJECTIFS_PROJET[o.id].txt(o.v)).join(' ; ')}`);
// Une légende : 5 saisons au club, il part, on retire son numéro
const j = p.joueurs.find(x => !x.moi); j.saisonsClub = 5; j.butsClub = 240; A.departLegende(p, j, 'arrête sa carrière');
ok(h.legendes.length === 1 && h.aProposer.length === 1, `${j.prenom} ${j.nom} entre dans les légendes du club`);
A.retirerMaillot(p, `${j.prenom} ${j.nom}`, true);
ok(h.maillots.length === 1 && A.numerosRetires(p).has(j.num), `numéro ${j.num} retiré`);
p.joueurs = p.joueurs.filter(x => x !== j); A.nouveauxJeunes(p); const y = A.lancerJeune(p, p.jeunes[0].id);
ok(y && y.num !== j.num && h.jeunesLances === 1, `le jeune lancé ne reçoit pas le numéro retiré (${y && y.num})`);
// 5 saisons pour le projet
const saison = q => { while (!q.finie) { for (const k of ['ecole', 'tribune']) if (q.club.budget > 1500) A.ameliorer(q, k); for (const o of q.club.offres.slice()) A.signerSponsor(q, o.id); A.jourSuivant(q); A.faireSeance(q, 'tir', 0.6); A.jourSuivant(q); A.jourSuivant(q); A.jourSuivant(q); A.appliquerMatch(q, A.simulerMatchRioz(q)); A.jourSuivant(q); } };
for (let s = 1; s <= 5; s++) { saison(p); if (s === 4) ok(A.salleOfferte(p) || p.heritage.salle, 'au bout de quelques saisons, la mairie propose de baptiser le gymnase'); A.nouvelleSaison(p); }
ok(h === p.heritage && p.heritage.ancienProjet && p.heritage.ancienProjet.bilan && p.heritage.projet && p.heritage.projet.debut === 6, `bilan du projet après 5 saisons : ${p.heritage.ancienProjet.bilan.n}/3, nouveau projet pour les saisons 6 à 10`);
ok(p.heritage.records.buteur && p.heritage.records.points, `records : ${p.heritage.records.buteur.nom} ${p.heritage.records.buteur.buts} buts, ${p.heritage.records.points.n} points`);
const noms = A.NOMS_SALLE(p); ok(A.nommerSalle(p, noms[0]) && p.heritage.salle === noms[0] && !A.salleOfferte(p), `le gymnase s’appelle « ${noms[0]} »`);
console.log(ko ? `${ko} échec(s)` : 'tout est bon'); process.exit(ko ? 1 : 0);
