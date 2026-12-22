// Sauvegarde : copie de secours à chaque journée, reprise si la partie est abîmée, validation d'un fichier
const fs = require('fs'), path = require('path'), vm = require('vm');
const SRC = path.join(__dirname, '..', 'src'), ordre = JSON.parse(fs.readFileSync(path.join(SRC, 'ordre.json'), 'utf8'));
const store = {}, ctx = { console, localStorage: { getItem: k => k in store ? store[k] : null, setItem: (k, v) => { store[k] = v; } } }; vm.createContext(ctx);
vm.runInContext(ordre.moteur.map(f => fs.readFileSync(path.join(SRC, f), 'utf8')).join('\n') + '\n;this.A={nouvellePartie,sauverPartie,chargerPartie,secoursDispo,partieValide};', ctx);
const A = ctx.A;
let ko = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'ÉCHEC ') + m); if (!c) ko++; };
const p = A.nouvellePartie(11);
A.sauverPartie(p);
ok(!!A.secoursDispo(), 'copie de secours écrite');
p.journee = 3; A.sauverPartie(p);
ok(A.secoursDispo().p.journee === 3, 'la copie de secours suit la journée');
store['sept-metres-partie'] = '{abîmé';
const q = A.chargerPartie();
ok(q && q.journee === 3, 'reprise depuis le secours si la partie est illisible');
ok(!A.partieValide({ v: 2 }), 'fichier sans partie refusé');
ok(A.partieValide(JSON.parse(JSON.stringify(p))), 'partie exportée acceptée');
console.log(ko ? `${ko} échec(s)` : 'tout est bon'); process.exit(ko ? 1 : 0);
