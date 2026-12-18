// Moteur de match : réalisme des scores, reproductibilité, effet des choix
const fs = require('fs'), path = require('path'), vm = require('vm');
const SRC = path.join(__dirname, '..', 'src'), ordre = JSON.parse(fs.readFileSync(path.join(SRC, 'ordre.json'), 'utf8'));
const ctx = { console, localStorage: { getItem: () => null, setItem() { } } }; vm.createContext(ctx);
vm.runInContext(ordre.moteur.map(f => fs.readFileSync(path.join(SRC, f), 'utf8')).join('\n') + '\n;this.API={genererEquipe,simulerMatch,nouveauMatch,jouerSequence,matchFini,choixParDefaut,planValide,coutPlan,SYSTEMES,PLANS_TYPES,smAlea,forces};', ctx);
const A = ctx.API;
let ko = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'ÉCHEC ') + m); if (!c) ko++; };
const equipe = (nom, niv, g) => A.genererEquipe(nom, nom.slice(0, 3).toUpperCase(), niv, A.smAlea(g));

// 1. Scores réalistes à niveau égal (critère de la spec : 50 à 60 buts, écart moyen 3 à 6)
let tot = 0, ecart = 0; const N = 1000;
for (let i = 0; i < N; i++) { const m = A.simulerMatch(equipe('Rioz', 60, i * 2 + 1), equipe('Lure', 60, i * 2 + 2), 1000 + i); tot += m.score[0] + m.score[1]; ecart += Math.abs(m.score[0] - m.score[1]); }
const moyTot = tot / N, moyEcart = ecart / N;
ok(moyTot >= 50 && moyTot <= 60, `buts par match : ${moyTot.toFixed(1)} (50 à 60)`);
ok(moyEcart >= 3 && moyEcart <= 6, `écart moyen : ${moyEcart.toFixed(1)} (3 à 6)`);

// 2. Structure d'un match
const m = A.simulerMatch(equipe('Rioz', 60, 1), equipe('Lure', 60, 2), 42);
ok(m.sequences.length === 6 && A.matchFini(m), '6 séquences de 10 minutes');
ok(m.sequences.reduce((s, q) => s + q.buts[0], 0) === m.score[0], 'les séquences s’additionnent au score final');
ok(m.evenements.every(e => e.min >= 1 && e.min <= 60), 'minutes entre 1 et 60');
const buts = Object.values(m.stats).reduce((s, x) => s + x.buts, 0);
ok(buts === m.score[0] + m.score[1], 'chaque but a un buteur');

// 3. Reproductible : même graine, même match
const m2 = A.simulerMatch(equipe('Rioz', 60, 1), equipe('Lure', 60, 2), 42);
ok(JSON.stringify(m2.score) === JSON.stringify(m.score) && m2.evenements.length === m.evenements.length, 'même graine, même match');

// 4. Le niveau compte
let v = 0; for (let i = 0; i < 300; i++) { const r = A.simulerMatch(equipe('Fort', 72, i + 1), equipe('Faible', 55, i + 900), 5000 + i); if (r.score[0] > r.score[1]) v++; }
ok(v / 300 > 0.75, `une équipe nettement plus forte gagne souvent : ${Math.round(v / 3)} %`);

// 5. Les choix comptent : contre un 6-0, viser son point faible (9 m) bat viser son point fort (pénétration)
const contre60 = plan => { let b = 0; for (let i = 0; i < 400; i++) { const mm = A.nouveauMatch(equipe('Rioz', 60, i + 1), equipe('Lure', 60, i + 700), 9000 + i); while (!A.matchFini(mm)) A.jouerSequence(mm, { systeme: '6-0', agressivite: 'normale', plan }, { systeme: '6-0', agressivite: 'normale', plan: A.PLANS_TYPES[0] }); b += mm.score[0]; } return b / 400; };
const bon = contre60([{ poste: 'DC', action: 'passe' }, { poste: 'ARG', action: 'suspension' }]);
const mauvais = contre60([{ poste: 'DC', action: 'passe' }, { poste: 'DC', action: 'penetration' }]);
ok(bon > mauvais * 1.08, `contre un 6-0, le tir à 9 m rapporte plus que la pénétration : ${bon.toFixed(1)} contre ${mauvais.toFixed(1)} buts`);

// 6. Plans
ok(A.PLANS_TYPES.every(A.planValide), 'tous les plans types sont valables');
ok(!A.planValide([{ poste: 'AG', action: 'yago' }]), 'un ailier ne peut pas faire un Yago');
ok(A.coutPlan([{ poste: 'DC', action: 'passe' }, { poste: 'ARG', action: 'suspension' }]) === 2, 'coût d’un plan');

if (ko) { console.log(ko + ' échec(s)'); process.exit(1); } else console.log('Moteur : tout est bon');
