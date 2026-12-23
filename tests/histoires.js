// Les histoires sur plusieurs semaines : elles démarrent, s'enchaînent selon les choix, et se terminent
const fs = require('fs'), path = require('path'), vm = require('vm');
const SRC = path.join(__dirname, '..', 'src'), ordre = JSON.parse(fs.readFileSync(path.join(SRC, 'ordre.json'), 'utf8'));
const ctx = { console, localStorage: { getItem: () => null, setItem() { } } }; vm.createContext(ctx);
vm.runInContext(ordre.moteur.map(f => fs.readFileSync(path.join(SRC, f), 'utf8')).join('\n') + '\n;this.A={nouvellePartie,jourSuivant,faireSeance,simulerMatchRioz,appliquerMatch,repondreMessage,HISTOIRES,MESSAGES,messagesHistoires,nouvelleSaison,smAlea};', ctx);
const A = ctx.A;
let ko = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'ÉCHEC ') + m); if (!c) ko++; };
ok(Object.keys(A.MESSAGES).length >= 45, `${Object.keys(A.MESSAGES).length} messages d’une semaine`);
ok(Object.keys(A.HISTOIRES).length >= 7, `${Object.keys(A.HISTOIRES).length} histoires sur plusieurs semaines`);
// Toutes les étapes de toutes les histoires se génèrent et se résolvent sans erreur
let erreurs = 0, etapes = 0;
for (const id in A.HISTOIRES) for (const et in A.HISTOIRES[id].etapes) for (let k = 0; k < 3; k++) {
  const p = A.nouvellePartie(40 + k); p.journee = 6; p.club.sponsors.push({ nom: 'Boulangerie Test', parSemaine: 60, fin: 20 }); p.joueurs[3].jeune = true;
  try { const d = A.HISTOIRES[id].debut(p, A.smAlea(k + 1)) || {}; p.histoires = { [id]: { etape: et, quand: 0, d } };
    const e = A.HISTOIRES[id].etapes[et], m = Object.assign({ id, histoire: id, etape: et, reponse: null }, e.gen(p, d)); p.messages = [m];
    if (k < e.f.length) { A.repondreMessage(p, 0, k); etapes++; } } catch (err) { erreurs++; console.log('   ', id, et, err.message); }
}
ok(!erreurs, `${etapes} étapes jouées sans erreur`);
// Sur 3 saisons de jeu : des histoires démarrent, s'enchaînent sur plusieurs semaines et se terminent
const p = A.nouvellePartie(8); let vues = new Set(), multi = 0, total = 0;
for (let s = 0; s < 3; s++) {
  while (!p.finie) {
    A.jourSuivant(p);
    for (let i = 0; i < p.messages.length; i++) { const m = p.messages[i]; total++; if (m.histoire) { vues.add(m.histoire); if (m.etape !== Object.keys(A.HISTOIRES[m.histoire].etapes)[0]) multi++; } A.repondreMessage(p, i, i % 2); }
    A.faireSeance(p, 'tir', 0.6); A.jourSuivant(p); A.jourSuivant(p); A.jourSuivant(p);
    A.appliquerMatch(p, A.simulerMatchRioz(p)); A.jourSuivant(p);
  }
  A.nouvelleSaison(p);
}
ok(vues.size >= 4, `${vues.size} histoires différentes vécues en 3 saisons`);
ok(multi >= 3, `${multi} suites d’histoires arrivées des semaines plus tard`);
const ids = p.messagesVus.map(x => x.id + x.s); ok(ids.length === new Set(ids).size, `${total} messages lus, aucun en double dans une saison`);
console.log(ko ? `${ko} échec(s)` : 'tout est bon'); process.exit(ko ? 1 : 0);
