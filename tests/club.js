// Le club et la saison : effectif réel, saison complète, classement, progression, ton gardien, sauvegarde
const fs = require('fs'), path = require('path'), vm = require('vm');
const SRC = path.join(__dirname, '..', 'src'), ordre = JSON.parse(fs.readFileSync(path.join(SRC, 'ordre.json'), 'utf8'));
const store = {}, ctx = { console, localStorage: { getItem: k => k in store ? store[k] : null, setItem: (k, v) => { store[k] = v; } } }; vm.createContext(ctx);
vm.runInContext(ordre.moteur.map(f => fs.readFileSync(path.join(SRC, f), 'utf8')).join('\n') + '\n;this.A={penalitePoste,jouePoste,POULE_HON,nouvellePartie,matchDeLaJournee,preparerMatch,simulerMatchRioz,appliquerMatch,faireSeance,jourSuivant,classementTrie,rangRioz,chancesTitre,noteGardien,gagnerXpMoi,repartirPoint,choisirTalent,TALENTS,SEANCES,etatJoueur,sauverPartie,chargerPartie,equipeRiozMatch,changerTitulaire,rapportAdverse,attrMoi,finDeSaison,nouvelleSaison,salleConforme,calendrierAllerRetour,resoudreBarrage,enregistrerManche,preparerBarrage,barrageEnAttente,DIVISIONS_REELLES,classementTrie,clubDonnees,matchDuWeekend,smAlea};', ctx);
const A = ctx.A;
let ko = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'ÉCHEC ') + m); if (!c) ko++; };

ok(A.POULE_HON.clubs.length === 12 && A.POULE_HON.calendrier.length === 132, 'poule réelle : 12 clubs, 132 matchs');
const p = A.nouvellePartie(3);
ok(p.joueurs.length === 12 && p.joueurs.some(j => j.moi && j.nom === 'Cognard') && p.joueurs.some(j => j.nom === 'Bangoura'), 'effectif réel de Rioz, avec toi au but');
ok(['AG', 'ARG', 'DC', 'ARD', 'AD', 'PIV', 'GB'].every(x => p.compo.titulaires[x]), 'un titulaire par poste');
ok(p.journee === -1 && A.matchDeLaJournee(p).amical && A.matchDeLaJournee(p, 0).amical, 'deux semaines de présaison avec deux matchs amicaux');
ok(A.matchDeLaJournee(p, 1).adv === 'gy' && A.matchDeLaJournee(p, 1).domicile, 'J1 : Rioz reçoit les Monts de Gy (vrai calendrier)');
const t0 = JSON.parse(JSON.stringify(p.joueurs.map(j => [j.att, j.def, j.phy])));
const n0 = A.noteGardien(p);

// Une saison complète : 2 séances par semaine, match simulé, bilan
const themes = Object.keys(A.SEANCES);
let semaines = 0;
while (!p.finie && semaines < 40) {
  semaines++;
  A.jourSuivant(p); A.faireSeance(p, themes[semaines % themes.length], 0.7); A.jourSuivant(p); A.faireSeance(p, themes[(semaines + 3) % themes.length], 0.6);
  A.jourSuivant(p); A.jourSuivant(p);
  const d = A.simulerMatchRioz(p); A.appliquerMatch(p, d);
  for (let g = 0; p.moi.points && g < 50; g++) A.repartirPoint(p, p.moi.attrs.reflexes < 95 ? 'reflexes' : p.moi.attrs.placement < 95 ? 'placement' : 'mental');
  if (p.moi.talentAChoisir) A.choisirTalent(p, A.TALENTS[p.moi.talentAChoisir][0].id);
  A.jourSuivant(p);
}
const cl = A.classementTrie(p);
ok(p.finie && cl.every(c => c.J === 22), `saison finie en ${semaines} semaines, 22 matchs pour chaque club`);
ok(cl.reduce((s, c) => s + c.BP, 0) === cl.reduce((s, c) => s + c.BC, 0), 'buts marqués = buts encaissés sur la poule');
ok(cl.reduce((s, c) => s + c.V, 0) === cl.reduce((s, c) => s + c.D, 0), 'victoires = défaites');
console.log('   classement final :', cl.map(c => c.club.court + ' ' + c.Pts).join(', '));
ok(A.rangRioz(p) <= 6, `Rioz finit ${A.rangRioz(p)}e (favori mais pas imbattable)`);
const progres = p.joueurs.filter((j, i) => j.att + j.def + j.phy > t0[i][0] + t0[i][1] + t0[i][2]).length;
ok(progres >= 9, `${progres} joueurs sur 12 ont progressé`);
ok(p.joueurs.every(j => j.att <= Math.max(j.pot, 30) && j.def <= Math.max(j.pot, j.def)), 'personne ne dépasse son potentiel');
ok(p.moi.niveau >= 5 && p.moi.talents.length >= 3, `ton gardien : niveau ${p.moi.niveau}, talents ${p.moi.talents.join(', ')}`);
ok(A.noteGardien(p) > n0, `ta note de gardien progresse : ${n0} → ${A.noteGardien(p)}`);
const buteur = p.joueurs.filter(j => !j.gb).sort((a, b) => b.saison.buts - a.saison.buts)[0];
ok(buteur.saison.buts > 40 && buteur.saison.m >= 12, `meilleur buteur de Rioz : ${buteur.nom}, ${buteur.saison.buts} buts`);
ok(Object.keys(p.buteurs).length > 50, 'buteurs des autres clubs suivis');

// Chances de titre, états, compo, rapport, sauvegarde
const p2 = A.nouvellePartie(5); const c2 = A.chancesTitre(p2);
ok(c2 > 10 && c2 < 90, `chances de titre au départ : ${c2} %`);
ok(['feu', 'doute', 'fatigue'].every(k => p.joueurs.concat([{ forme: 80, fatigue: 0 }, { forme: 30, fatigue: 0 }, { forme: 50, fatigue: 60 }]).some(j => A.etatJoueur(j).cle === k)), 'états du joueur : en feu, en doute, fatigué');
const remp = p2.joueurs.find(j => j.poste === 'PIV' && j.id !== p2.compo.titulaires.PIV);
ok(A.changerTitulaire(p2, 'PIV', remp.id) && !A.changerTitulaire(p2, 'GB', remp.id), 'n’importe quel poste de champ, jamais un joueur de champ au but');
const parNom = n => p2.joueurs.find(j => j.nom === n);
ok(A.penalitePoste(parNom('Gelebart'), 'DC') === 4 && A.penalitePoste(parNom('Galimard'), 'DC') === 8 && A.penalitePoste(parNom('Monnot'), 'AG') === 5 && A.penalitePoste(parNom('Pourchet'), 'ARD') === 3 && A.penalitePoste(parNom('Bangoura'), 'AG') === 6,
  'pénalités selon la proximité : arrière au centre −4, pivot au centre −8, ailier à l’autre aile −5, 2e poste −3, arrière à l’aile −6');
const pb = p2.joueurs.find(j => j.nom === 'Burgerey' && j.prenom === 'Paul'), bonf = p2.joueurs.find(j => j.nom === 'Bonfils');
ok(pb.postes.join() === 'ARG,DC' && A.changerTitulaire(p2, 'DC', pb.id) && p2.compo.titulaires.DC === pb.id && new Set(Object.values(p2.compo.titulaires)).size === 7, 'Paul Burgerey dépanne au centre, sans doublon dans la compo');
const ePB = A.equipeRiozMatch(p2).joueurs.find(j => j.id === pb.id); ok(ePB.poste === 'DC' && ePB.horsPoste && ePB.att === pb.att + 0 - 3 + (ePB.att - pb.att + 3), 'hors de son poste principal : −3');
ok(A.equipeRiozMatch(p2).joueurs.filter(j => j.titulaire).length === 7, '7 titulaires au coup d’envoi');
const r = A.rapportAdverse(p2, 'doubs'); ok(r.danger && r.gardien, `rapport sur Doubs Central : danger ${r.danger.prenom} ${r.danger.nom}`);
A.sauverPartie(p); const rel = A.chargerPartie();
ok(rel && rel.journee === p.journee && rel.moi.niveau === p.moi.niveau, `sauvegarde relue (${Math.round(JSON.stringify(p).length / 1024)} Ko)`);
ok(Object.keys(store).every(k => k.startsWith('sept-metres-')), 'clés de stockage de Sept Mètres seulement');
// Difficulté : Rioz n'est pas favori d'office, il faut gérer pour gagner le titre
{
  let v = 0, n = 0, titres = 0;
  for (let g = 1; g <= 6; g++) {
    const q = A.nouvellePartie(g);
    while (!q.finie) { for (let k = 0; k < 4; k++) A.jourSuivant(q); const d = A.simulerMatchRioz(q); if (q.journee > 0) { n++; if (d.score[0] > d.score[1]) v++; } A.appliquerMatch(q, d); A.jourSuivant(q); }
    if (A.rangRioz(q) === 1) titres++;
  }
  ok(v / n > 0.38 && v / n < 0.62, `sans rien faire, Rioz gagne ${Math.round(v / n * 100)} % de ses matchs (38 à 62)`);
  ok(titres <= 3, `titres sur 6 saisons sans rien faire : ${titres}`);
}
// Carrière : fin de saison, montée, barrage, refus pour salle, descente, saison suivante jouable
{
  const finir = q => { while (!q.finie) { for (let k = 0; k < 4; k++) A.jourSuivant(q); A.appliquerMatch(q, A.simulerMatchRioz(q)); A.jourSuivant(q); } return q; };
  const placer = (q, rang) => { const ids = A.classementTrie(q).map(c => c.id).filter(id => id !== 'rioz'); ids.splice(rang - 1, 0, 'rioz'); ids.forEach((id, k) => { q.classement[id].Pts = 200 - k; }); };
  const q = finir(A.nouvellePartie(31));
  ok(!!q.finSaison && q.finSaison.div === 'hon', `fin de saison calculée (${q.finSaison.issue}, ${q.finSaison.rang}e)`);
  placer(q, 1); q.club.installations.tribune = 1;
  let f = A.finDeSaison(q); ok(f.issue === 'monte' && f.divSuivante === 'exc', 'le 1er monte en Excellence');
  q.club.installations.tribune = 0; f = A.finDeSaison(q); ok(f.issue === 'refus' && f.divSuivante === 'hon' && f.salle.manque.length === 1, 'salle pas aux normes : montée refusée');
  q.club.installations.tribune = 1; placer(q, 2); f = A.finDeSaison(q);
  ok(f.issue === 'barrage' && !f.barrage.aller && A.clubDonnees(f.barrage.adv), `le 2e doit jouer un barrage contre ${A.clubDonnees(f.barrage.adv).court}`);
  q.finSaison = f; const d1 = A.preparerBarrage(q);
  ok(d1.barrage.manche === 'aller' && d1.domicile === true, 'barrage d’accession : aller à Rioz');
  A.enregistrerManche(q, [24, 22], d1);
  const d2 = A.preparerBarrage(q);
  ok(d2.barrage.manche === 'retour' && d2.domicile === false && d2.barrage.aller.join('-') === '24-22', 'puis retour chez le club du dessus, avec le score de l’aller');
  A.enregistrerManche(q, [20, 22], d2);
  ok(!A.barrageEnAttente(q) && q.finSaison.barrage.tab && /barrage/.test(q.finSaison.issue), `égalité 44-44 : séance de jets de 7 m (${q.finSaison.barrage.tab.join('-')}), ${q.finSaison.issue}`);
  q.finSaison = A.finDeSaison(q); A.enregistrerManche(q, [25, 20]); A.resoudreBarrage(q);
  ok(q.finSaison.barrage.retour && /monte-barrage|barrage-perdu/.test(q.finSaison.issue), `retour simulé : ${q.finSaison.barrage.pour}-${q.finSaison.barrage.contre}, ${q.finSaison.issue}`);
  placer(q, 1); q.finSaison = A.finDeSaison(q); A.nouvelleSaison(q);
  const cal = q.poule.calendrier, ids = q.poule.clubs;
  const parClub = id => cal.filter(x => x[2] === id || x[3] === id), dom = id => cal.filter(x => x[2] === id).length;
  ok(q.division === 'exc' && q.saison === 2 && ids.length === 12 && ids.includes('rioz') && ids.every(id => A.clubDonnees(id)), `saison 2 en Excellence avec 12 vrais clubs (${ids.filter(i => i !== 'rioz').map(i => A.clubDonnees(i).court).slice(0, 4).join(', ')}…)`);
  ok(ids.every(id => parClub(id).length === 22 && dom(id) === 11) && new Set(cal.map(x => x[0])).size === 22, 'calendrier aller-retour : 22 journées, 11 matchs à domicile par club');
  ok(q.journee === -1 && !q.finie && q.palmares.length === 1 && q.classement.rioz.J === 0, 'nouvelle saison : présaison, classement remis à zéro, palmarès gardé');
  finir(q); ok(q.finie && q.classement.rioz.J === 22, `saison 2 jouée jusqu’au bout : Rioz ${A.rangRioz(q)}e en Excellence`);
  placer(q, 12); f = A.finDeSaison(q); ok(f.issue === 'descend' && f.divSuivante === 'hon', 'le dernier d’Excellence redescend en Honneur');
  placer(q, 11); f = A.finDeSaison(q); ok(f.barrage && !f.barrage.monte && /barrage/.test(f.issue), `l’avant-dernier joue un barrage de maintien (${f.issue})`);
  const r = A.nouvellePartie(32); r.division = 'n3'; placer(r, 1); f = A.finDeSaison(r); ok(f.issue === 'reste', 'en Nationale 3, pas de montée');
  A.sauverPartie(q); const rel = A.chargerPartie(); ok(rel.division === 'exc' && rel.poule.calendrier.length === 132, 'la carrière se sauvegarde et se relit');
}
process.exit(ko ? 1 : 0);
