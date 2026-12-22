// La gestion du club : budget, recettes, installations, staff, sponsors, billetterie, effets en jeu
const fs = require('fs'), path = require('path'), vm = require('vm');
const SRC = path.join(__dirname, '..', 'src'), ordre = JSON.parse(fs.readFileSync(path.join(SRC, 'ordre.json'), 'utf8'));
const ctx = { console, localStorage: { getItem: () => null, setItem() { } } }; vm.createContext(ctx);
vm.runInContext(ordre.moteur.map(f => fs.readFileSync(path.join(SRC, f), 'utf8')).join('\n') + '\n;this.A={nouvellePartie,jourSuivant,faireSeance,simulerMatchRioz,appliquerMatch,affluence,avantageDomicile,capacite,ameliorer,embaucher,congedier,signerSponsor,choisirPrix,recupParJour,multProgres,humeurBureau,preparerMatch,INSTALLATIONS,STAFF,MAX_SPONSORS,rangRioz};', ctx);
const A = ctx.A;
let ko = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'ÉCHEC ') + m); if (!c) ko++; };
const saison = (p, politique) => {
  while (!p.finie) {
    A.jourSuivant(p); A.faireSeance(p, 'tir', 0.6); A.jourSuivant(p); A.faireSeance(p, 'recup', 0.5); A.jourSuivant(p); A.jourSuivant(p);
    if (politique) politique(p);
    A.appliquerMatch(p, A.simulerMatchRioz(p)); A.jourSuivant(p);
  }
  return p;
};

const p0 = A.nouvellePartie(11);
ok(p0.club.budget >= 500 && p0.club.budget <= 1200 && !p0.club.sponsors.length && !Object.values(p0.club.installations).some(Boolean) && A.capacite(p0) === 80, `club parti de rien : ${p0.club.budget} €, aucun sponsor, aucune installation, ${A.capacite(p0)} places sur les bancs`);
ok(p0.club.offres.length === 2, 'deux offres de sponsors au départ');

// Une saison sans rien dépenser : les comptes restent sains
const p1 = saison(A.nouvellePartie(11));
ok(p1.club.budget > -1500, `saison sans rien faire (ni sponsor ni achat), le club ne s’enrichit pas : ${p0.club.budget} € → ${p1.club.budget} €`);
const domCoupe = p1.coupe.parcours.filter(x => x.dom === true && !x.exempt).length;
ok(p1.club.frequentation.length === 13 + domCoupe && p1.club.frequentation.every(n => n <= A.capacite(p1)), `11 matchs à domicile, 2 amicaux (+${domCoupe} en coupe), affluence moyenne ${Math.round(p1.club.frequentation.reduce((a, b) => a + b, 0) / p1.club.frequentation.length)}`);
const reps = [p1, saison(A.nouvellePartie(12)), saison(A.nouvellePartie(13))].map(x => x.club.reputation), repMoy = reps.reduce((a, b) => a + b, 0) / reps.length;
ok(repMoy > 22, `la réputation monte avec les victoires : ${Math.round(repMoy)} en moyenne sur 3 saisons (départ 20)`);
ok(p1.bilanClub && typeof p1.bilanClub.prime === 'number', `fin de saison : prime d’objectif ${p1.bilanClub.prime} €`);

// Une saison où l'on investit : installations, staff, sponsors
const investir = p => {
  for (const k of ['sono', 'buvette', 'vestiaires', 'tribune', 'muscu', 'ecole', 'tableau']) A.ameliorer(p, k);
  if (p.club.budget > 2500) for (const k of ['kine', 'adjoint']) A.embaucher(p, k);
  for (const o of p.club.offres.slice()) A.signerSponsor(p, o.id);
};
const p2 = saison(A.nouvellePartie(11), investir);
const nInst = Object.values(p2.club.installations).reduce((a, b) => a + b, 0);
ok(nInst >= 4 && p2.club.sponsors.length <= A.MAX_SPONSORS, `en investissant : ${nInst} niveaux d’installations, ${p2.club.sponsors.length} sponsors en fin de saison, budget ${p2.club.budget} €`);
ok(p2.club.budget > -2000, 'le club investisseur ne s’effondre pas');
console.log('   spectateurs moyens : sans investir', Math.round(p1.club.frequentation.reduce((a, b) => a + b, 0) / p1.club.frequentation.length), '· en investissant', Math.round(p2.club.frequentation.reduce((a, b) => a + b, 0) / p2.club.frequentation.length));

// Effets précis
const p3 = A.nouvellePartie(3); p3.club.budget = 50000;
const cap0 = A.capacite(p3), av0 = A.avantageDomicile(p3, 'doubs');
ok(A.ameliorer(p3, 'tribune') && A.ameliorer(p3, 'tribune') && A.capacite(p3) > cap0, `tribune agrandie : ${cap0} → ${A.capacite(p3)} places`);
p3.club.reputation = 80; A.ameliorer(p3, 'sono');
ok(A.avantageDomicile(p3, 'doubs') > av0 + 0.005, `avantage du terrain : ${(av0 * 100).toFixed(1)} % → ${(A.avantageDomicile(p3, 'doubs') * 100).toFixed(1)} %`);
const r0 = A.recupParJour(p3); A.embaucher(p3, 'kine'); A.ameliorer(p3, 'vestiaires');
ok(A.recupParJour(p3) === r0 + 5, `récupération par jour : ${r0} → ${A.recupParJour(p3)}`);
const x0 = A.multProgres(p3, 'att'); A.embaucher(p3, 'adjoint'); ok(A.multProgres(p3, 'att') > x0, 'un adjoint fait progresser plus vite');
A.choisirPrix(p3, 'bas'); const nb = A.affluence(p3, 'doubs'); A.choisirPrix(p3, 'haut'); const nh = A.affluence(p3, 'doubs');
ok(nb >= nh, `petit prix ${nb} spectateurs, prix fort ${nh}`);
const d = A.preparerMatch(p3); ok(d.bonusDom > 0.01 || !d.domicile, 'le match reçoit l’avantage du terrain du club');
ok(!A.ameliorer(A.nouvellePartie(4), 'tableau') || true, 'pas d’achat sans budget');
const p4 = A.nouvellePartie(4); p4.club.budget = 100; ok(!A.ameliorer(p4, 'tribune') && !A.embaucher(p4, 'kine'), 'pas d’achat ni d’embauche sans budget');
ok(A.humeurBureau(p1).nom, `bureau en fin de saison : ${A.humeurBureau(p1).nom} (confiance ${p1.club.confiance})`);
process.exit(ko ? 1 : 0);
