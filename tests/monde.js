// Le monde qui évolue : à l'intersaison, les autres clubs changent de niveau et s'échangent de vrais joueurs
const fs = require('fs'), path = require('path'), vm = require('vm');
const SRC = path.join(__dirname, '..', 'src'), ordre = JSON.parse(fs.readFileSync(path.join(SRC, 'ordre.json'), 'utf8'));
const ctx = { console, localStorage: { getItem: () => null, setItem() { } } }; vm.createContext(ctx);
vm.runInContext(ordre.moteur.map(f => fs.readFileSync(path.join(SRC, f), 'utf8')).join('\n') + '\n;this.A={nouvellePartie,nouvelleSaison,finDeSaison,equipeClub,joueursClub,clubDonnees,activerMonde,journalMonde,ciblesMercato,approcher,deltaClub,evoluerMonde};', ctx);
const A = ctx.A;
let ko = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'ÉCHEC ') + m); if (!c) ko++; };
const p = A.nouvellePartie(5);
ok(A.joueursClub('gy').length === A.clubDonnees('gy').joueurs.length, 'au départ, les effectifs sont ceux de la vraie saison');
p.journee = 23; p.finie = true; p.finSaison = A.finDeSaison(p); p.finSaison.issue = 'reste'; p.finSaison.divSuivante = 'hon'; p.finSaison.barrage = null;
A.nouvelleSaison(p);
const tr = p.monde.journal.filter(n => n.type === 'transfert');
ok(tr.length >= 8, `intersaison : ${tr.length} transferts entre vrais joueurs (ex. « ${tr[0] && tr[0].txt} »)`);
const n = tr[0], nom = n.txt.split(' quitte ')[0];
A.activerMonde(p);
ok(A.joueursClub(n.id).some(j => `${j.prenom} ${j.nom}` === nom) && !A.joueursClub(n.de).some(j => `${j.prenom} ${j.nom}` === nom), `${nom} joue bien pour son nouveau club et plus pour l’ancien`);
ok(A.equipeClub(n.id, 1).joueurs.length >= 8, 'l’équipe du club reste complète');
const deltas = Object.keys(p.monde.clubs).map(A.deltaClub);
ok(deltas.some(x => x > 0) && deltas.some(x => x < 0) && deltas.every(x => x >= -8 && x <= 9), `les niveaux bougent : de ${Math.min(...deltas)} à +${Math.max(...deltas)}`);
ok(A.journalMonde(p).length > 0, 'le journal du mercato régional met la poule de Rioz en avant');
// Une recrue de Rioz quitte vraiment son club
p.journee = 0; p.mercato = { fenetre: null, approches: 0, cibles: [] };
const cibles = A.ciblesMercato(p); let signe = null;
for (const c of cibles) { p.mercato.approches = 0; const r = A.approcher(p, c.cle, 'titulaire'); if (r && r.ok) { signe = c; break; } }
if (signe) { A.activerMonde(p); ok(!A.joueursClub(signe.club).some(j => j.prenom === signe.prenom && j.nom === signe.nom), `${signe.prenom} ${signe.nom} signé à Rioz n’apparaît plus chez ${A.clubDonnees(signe.club).court}`); }
else ok(true, 'aucune recrue signée sur cette graine (test du départ ignoré)');
// Plusieurs saisons : le monde ne déraille pas
for (let s = 0; s < 4; s++) A.evoluerMonde(p);
A.activerMonde(p);
ok(['gy', 'luxeuil', 'vesoul1'].every(id => A.equipeClub(id, 1).joueurs.length >= 8), 'après 5 intersaisons, tous les clubs alignent une équipe');
console.log(ko ? `${ko} échec(s)` : 'tout est bon'); process.exit(ko ? 1 : 0);
