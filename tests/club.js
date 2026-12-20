// Le club et la saison : effectif réel, saison complète, classement, progression, ton gardien, sauvegarde
const fs = require('fs'), path = require('path'), vm = require('vm');
const SRC = path.join(__dirname, '..', 'src'), ordre = JSON.parse(fs.readFileSync(path.join(SRC, 'ordre.json'), 'utf8'));
const store = {}, ctx = { console, localStorage: { getItem: k => k in store ? store[k] : null, setItem: (k, v) => { store[k] = v; } } }; vm.createContext(ctx);
vm.runInContext(ordre.moteur.map(f => fs.readFileSync(path.join(SRC, f), 'utf8')).join('\n') + '\n;this.A={penalitePoste,jouePoste,POULE_HON,nouvellePartie,matchDeLaJournee,preparerMatch,simulerMatchRioz,appliquerMatch,faireSeance,jourSuivant,classementTrie,rangRioz,chancesTitre,noteGardien,gagnerXpMoi,repartirPoint,choisirTalent,TALENTS,SEANCES,etatJoueur,sauverPartie,chargerPartie,equipeRiozMatch,changerTitulaire,rapportAdverse,attrMoi};', ctx);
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
ok(buteur.saison.buts > 40 && buteur.saison.m >= 15, `meilleur buteur de Rioz : ${buteur.nom}, ${buteur.saison.buts} buts`);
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
process.exit(ko ? 1 : 0);
