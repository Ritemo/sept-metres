// La Coupe de France régionale : tirage, week-ends de coupe, matchs enchaînés le même jour, tirs au but, élimination, anciennes sauvegardes
const fs = require('fs'), path = require('path'), vm = require('vm');
const SRC = path.join(__dirname, '..', 'src'), ordre = JSON.parse(fs.readFileSync(path.join(SRC, 'ordre.json'), 'utf8'));
const store = {}, ctx = { console, localStorage: { getItem: k => k in store ? store[k] : null, setItem: (k, v) => { store[k] = v; } } }; vm.createContext(ctx);
vm.runInContext(ordre.moteur.map(f => fs.readFileSync(path.join(SRC, f), 'utf8')).join('\n') + '\n;this.A={TOURS_COUPE,nouvellePartie,matchDuWeekend,matchDeLaJournee,simulerMatchRioz,appliquerMatch,jourSuivant,tirsAuBut,preparerMatch,rapportAdverse,clubParId,sauverPartie,chargerPartie,smEcrire,NB_JOURNEES};', ctx);
const A = ctx.A;
let ko = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'ÉCHEC ') + m); if (!c) ko++; };

const p = A.nouvellePartie(11);
ok(p.coupe && p.coupe.tour === 0 && p.coupe.adv && A.clubParId(p.coupe.adv, p), `tirage du 1er tour dès le départ : ${A.clubParId(p.coupe.adv, p).nom}`);
ok(A.TOURS_COUPE.length === 9 && A.TOURS_COUPE[0].date > '2026-10-10' && A.TOURS_COUPE[0].date < '2026-11-07', '9 tours, le 1er sur un week-end libre d’octobre');

// Une saison en forçant Rioz à tout gagner en coupe : les semaines de coupe s'intercalent, les matchs du même jour s'enchaînent
const semaine = () => { for (let k = 0; k < 4; k++) A.jourSuivant(p); };
let garde = 0, coupes = [], memeJour = 0, avant = null;
while (!p.finie && garde++ < 60) {
  semaine();
  const mj = A.matchDuWeekend(p), d = A.simulerMatchRioz(p);
  if (mj.coupe) { d.score = [30, 25]; coupes.push(mj.tour.id); if (avant && avant.coupe && avant.date === mj.date) memeJour++; }
  A.appliquerMatch(p, d); avant = mj;
  A.jourSuivant(p);
}
ok(coupes.join() === A.TOURS_COUPE.map(t => t.id).join(), `tout le parcours joué dans l’ordre (${coupes.length} matchs de coupe)`);
ok(memeJour === 2 && p.club, 'secteur et zone : 2 matchs le même jour, sans entraînement entre les deux');
ok(p.coupe.gagnee && p.coupe.parcours.length === 9 && p.coupe.parcours.every(x => x.gagne), 'Coupe de France régionale gagnée');
ok(p.finie && p.journee === A.NB_JOURNEES + 1 && Object.values(p.classement).every(c => c.J === 22), 'le championnat va au bout : 22 journées');
ok(p.joueurs.every(j => j.saison.m <= 22), 'les matchs de coupe ne comptent pas dans les stats de championnat');

// Élimination : plus de coupe ensuite
const q = A.nouvellePartie(12); let elim = null; garde = 0;
while (!q.finie && garde++ < 60) { for (let k = 0; k < 4; k++) A.jourSuivant(q); const mj = A.matchDuWeekend(q), d = A.simulerMatchRioz(q); if (mj.coupe) { d.score = [20, 28]; elim = mj.tour.id; } A.appliquerMatch(q, d); A.jourSuivant(q); }
ok(elim === 't1' && q.coupe.elimine && q.coupe.parcours.length === 1, 'éliminé au 1er tour : la coupe s’arrête là');

// Tirs au but sur un nul
const r = A.nouvellePartie(13); for (let k = 0; k < 6 * 5 + 4 && !A.matchDuWeekend(r).coupe; k++) A.jourSuivant(r);
let w = 0; while (!A.matchDuWeekend(r).coupe && w++ < 40) { for (let k = 0; k < 6; k++) A.jourSuivant(r); }
const dr = A.simulerMatchRioz(r); dr.score = [26, 26]; const res = A.appliquerMatch(r, dr);
ok(res.tab && res.tab.nous !== res.tab.eux && res.tab.serie.nous.length >= 3 && res.gagne === res.tab.nous > res.tab.eux, `nul en coupe : tirs au but ${res.tab.nous}-${res.tab.eux}`);
const ra = A.rapportAdverse(r, 'moselle'); ok(ra && ra.danger && ra.coupe, 'rapport du staff sur un club hors poule');

// Ancienne sauvegarde (sans coupe), reprise en novembre : exemptée des tours passés
const old = A.nouvellePartie(14); delete old.coupe; old.journee = 7; old.jour = 1; A.smEcrire('partie', old);
const rel = A.chargerPartie();
ok(rel.coupe && rel.coupe.parcours.filter(x => x.exempt).length === 1 && A.TOURS_COUPE[rel.coupe.tour].id === 't2', 'ancienne partie : exemptée du 1er tour, entre au 2e tour');
process.exit(ko ? 1 : 0);
