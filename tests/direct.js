// Match en direct : scores réalistes, attentes (mi-temps, temps forts, situations), banc, notes et journal
const fs = require('fs'), path = require('path'), vm = require('vm');
const SRC = path.join(__dirname, '..', 'src'), ordre = JSON.parse(fs.readFileSync(path.join(SRC, 'ordre.json'), 'utf8'));
const ctx = { console, localStorage: { getItem: () => null, setItem() { } } }; vm.createContext(ctx);
vm.runInContext(ordre.moteur.map(f => fs.readFileSync(path.join(SRC, f), 'utf8')).join('\n') + '\n;this.A={zonePlan,faceA,genererEquipe,equipeRioz,smAlea,nouveauDirect,avancerDirect,simulerDirect,tempsMort,changer,choisirDefense,choisirConsigne,resoudreTF,construireTF,candidatsTF,GENRES_TF,chanceTF,choisirSituation,reprendre,notesMatch,gazette,lectureAdverse,SITUATIONS,MESSAGES_TM,CONSIGNES,SYSTEMES,tx,remplacants,auPoste};', ctx);
const A = ctx.A;
let ko = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'ÉCHEC ') + m); if (!c) ko++; };
const rioz = g => A.equipeRioz(A.smAlea(g), 60), adv = (g, n) => A.genererEquipe('Lure', 'LUR', n || 60, A.smAlea(g));

// 1. Scores réalistes, temps forts et situations présents sans être envahissants
let tot = 0, ecart = 0, tf = 0, sit = 0, gagne = 0, doublon = 0, arr = 0, enc = 0; const N = 600, vusSit = {}, genres = {};
for (let i = 0; i < N; i++) {
  const m = A.simulerDirect(rioz(i * 2 + 1), adv(i * 2 + 2), 7000 + i);
  tot += m.score[0] + m.score[1]; ecart += Math.abs(m.score[0] - m.score[1]); tf += m.tempsForts; sit += m.nbSituations; if (m.score[0] > m.score[1]) gagne++;
  m.journal.forEach(j => vusSit[j.situation] = 1);
  for (const eq of [m.dom, m.ext]) { const gb = A.auPoste(eq, 'GB'); arr += (m.stats[gb.id] || { arrets: 0 }).arrets; enc += m.encaisses[gb.id] || 0; }
  m.genresVus.forEach(g => genres[g] = (genres[g] || 0) + 1); if (new Set(m.genresVus).size !== m.genresVus.length) doublon++;
}
ok(tot / N >= 50 && tot / N <= 62, `buts par match en direct : ${(tot / N).toFixed(1)} (50 à 62)`);
ok(ecart / N >= 3 && ecart / N <= 7, `écart moyen : ${(ecart / N).toFixed(1)} (3 à 7)`);
ok(tf / N >= 2.7 && tf / N <= 3, `temps forts par match : ${(tf / N).toFixed(2)} (3 visés)`);
ok(Object.keys(genres).length === Object.keys(A.GENRES_TF).length, `les ${Object.keys(A.GENRES_TF).length} temps forts apparaissent : ${Object.entries(genres).map(([g, n]) => `${g} ${Math.round(n / N * 100)} %`).join(', ')}`);
ok(doublon === 0, 'jamais deux fois le même temps fort dans un match');
ok(sit / N >= 1.2 && sit / N <= 3, `situations par match : ${(sit / N).toFixed(2)} (1,2 à 3)`);
ok(arr / (arr + enc) > 0.27 && arr / (arr + enc) < 0.38, `gardiens : ${Math.round(arr / (arr + enc) * 100)} % d’arrêts (27 à 38, niveau Honneur)`);
ok(Object.keys(vusSit).length === A.SITUATIONS.length, `toutes les situations apparaissent : ${Object.keys(vusSit).length}/${A.SITUATIONS.length}`);
ok(gagne / N > 0.38 && gagne / N < 0.68, `Rioz gagne ${Math.round(gagne / N * 100)} % à niveau égal (léger avantage du terrain)`);

// 2. Reproductible, fin propre, mi-temps à 30:00
const m = A.simulerDirect(rioz(1), adv(2), 42), m2 = A.simulerDirect(rioz(1), adv(2), 42);
ok(JSON.stringify(m.score) === JSON.stringify(m2.score), 'même graine, même match');
ok(m.fini && m.t === 3600 && m.miTempsFaite, 'match fini à 60:00 après la mi-temps');
const buts = Object.values(m.stats).reduce((s, x) => s + x.buts, 0);
ok(buts === m.score[0] + m.score[1], 'chaque but a un buteur (temps forts compris)');

// 3. Chaque option de chaque situation s'applique sans erreur et laisse un texte
let optOk = true;
for (const s of A.SITUATIONS) s.options.forEach((o, k) => {
  const d = A.nouveauDirect(rioz(5), adv(6), 99); for (let i = 0; i < 70; i++) A.avancerDirect(d), d.attente && d.attente.type !== 'situation' && (d.attente = null);
  const cible = s.id === 'tireur_chaud' ? A.auPoste(d.ext, 'ARG') : A.auPoste(d.dom, 'ARG'), c = { j: cible.id, n: 3, d: 2, pct: 20 };
  d.attente = { type: 'situation', id: s.id, ctx: c };
  try { ['titre', 'texte', 'badge'].forEach(x => A.tx(s[x], d, c)); A.tx(o.desc, d, c); const l = A.choisirSituation(d, k); if (!l || !l.txt) optOk = false; } catch (e) { optOk = false; console.log(s.id, k, e.message); }
});
ok(optOk, 'toutes les options de situation s’appliquent');

// 4. Le banc agit : temps morts limités, changement au même poste, défense et consigne
const d = A.nouveauDirect(rioz(3), adv(4), 5);
ok(A.tempsMort(d, 'respirer') && A.tempsMort(d, 'attaquer') && !A.tempsMort(d, 'defendre'), '2 temps morts au plus par mi-temps');
const t = d.dom.joueurs.find(j => j.titulaire && j.poste === 'PIV'), r = A.remplacants(d.dom, 'PIV')[0], gb = A.remplacants(d.dom, 'GB')[0];
ok(!A.changer(d, t.id, gb.id) && A.changer(d, t.id, r.id) && r.titulaire && !t.titulaire, 'changement seulement au même poste');
ok(A.choisirDefense(d, '5-1') && d.choix[0].systeme === '5-1' && A.choisirConsigne(d, 'vite') && d.consigne === 'vite', 'défense et consigne changent');
const lect = A.lectureAdverse(d); ok(lect.attaque && lect.defense && lect.faible, 'lecture du jeu adverse');

// 5. Les choix comptent : tourner l'effectif bat le fait de laisser les titulaires 60 minutes
const tourner = { tf: () => true, situation: () => 0 };
let avecRot = 0, sansRot = 0;
for (let i = 0; i < 300; i++) {
  const a = A.nouveauDirect(rioz(i + 1), adv(i + 500), 9000 + i);
  while (!a.fini) { A.avancerDirect(a); if (a.attente) { if (a.attente.type === 'mitemps') A.reprendre(a); else if (a.attente.type === 'tf') A.resoudreTF(a, false); else A.choisirSituation(a, 1); }
    for (const j of a.dom.joueurs) if (j.titulaire && j.poste !== 'GB' && j.energie < 55) { const rr = A.remplacants(a.dom, j.poste)[0]; if (rr && rr.energie > 75) A.changer(a, j.id, rr.id); } }
  avecRot += a.score[0] - a.score[1];
  const b = A.simulerDirect(rioz(i + 1), adv(i + 500), 9000 + i, { tf: () => false, situation: () => 1 });
  sansRot += b.score[0] - b.score[1];
}
ok(avecRot / 300 > sansRot / 300 + 0.6, `faire tourner l’effectif rapporte : ${(avecRot / 300).toFixed(2)} contre ${(sansRot / 300).toFixed(2)} buts d’écart`);

// 6. Notes, journal et expérience de ton gardien
const g = A.gazette(m);
ok(g.titre && g.chapeau && g.notes.length >= 4 && g.notes.some(n => n.j.moi), 'la gazette a un titre, un chapeau et des notes avec ton gardien');
ok(m.xp > 0, `expérience gagnée : ${m.xp} XP`);
ok(!JSON.stringify(A.SITUATIONS.map(s => s.options.map(o => o.titre))).includes('—'), 'pas de tiret cadratin');

// 7. La tactique compte : fermer la zone où ils concluent encaisse nettement moins que la laisser ouverte
const sysPour = (d, bon) => Object.keys(A.SYSTEMES).find(k => A.faceA(k, A.zonePlan(d.choix[1].plan)) === (bon ? 1 : -1)) || '6-0';
let encBon = 0, encMauvais = 0, nStaff = 0, nConseil = 0, nIndiceSans = 0;
for (let i = 0; i < 300; i++) for (const bon of [true, false]) {
  const d = A.nouveauDirect(rioz(i + 3), adv(i + 700), 11000 + i); d.indices = !bon; // l'analyste vidéo seulement dans la seconde série
  while (!d.fini) { d.choix[0].systeme = sysPour(d, bon); const l = A.avancerDirect(d); if (bon) { nStaff += l.filter(x => x.ic === 'staff').length; nIndiceSans += l.filter(x => x.conseil || /analyste/i.test(x.txt)).length; } else nConseil += l.filter(x => x.conseil).length;
    if (d.attente) { if (d.attente.type === 'mitemps') A.reprendre(d); else if (d.attente.type === 'tf') A.resoudreTF(d, false); else A.choisirSituation(d, 1); } }
  if (bon) encBon += d.score[1]; else encMauvais += d.score[1];
}
ok(encMauvais / 300 - encBon / 300 > 2, `fermer leur zone : ${(encBon / 300).toFixed(1)} buts encaissés contre ${(encMauvais / 300).toFixed(1)} en la laissant ouverte`);
ok(nStaff / 300 >= 4, `points du staff : ${(nStaff / 300).toFixed(1)} par match`);
ok(nConseil / 300 >= 1, `conseils de l’analyste vidéo quand ta défense laisse faire : ${(nConseil / 300).toFixed(1)} par match`);
ok(nIndiceSans === 0, 'sans analyste vidéo, le staff ne donne que les faits, jamais la solution');
// Temps forts : le contexte décide (consigne, plan adverse, défense), la résolution tient le score et les stats
{
  const part = (regler, g) => { let n = 0, t = 0; for (let i = 0; i < 200; i++) { const d = A.nouveauDirect(rioz(i + 3), adv(i + 4), 900 + i); regler(d); while (!d.fini) { A.avancerDirect(d); if (d.attente) { if (d.attente.type === 'mitemps') A.reprendre(d); else if (d.attente.type === 'tf') { t++; if (d.attente.genre === g) n++; A.resoudreTF(d, false); } else A.choisirSituation(d, 1); } } } return n / t; };
  const sansC = part(() => { }, 'suspension'), avecC = part(d => A.choisirConsigne(d, 'neuf'), 'suspension');
  ok(avecC > sansC * 1.4, `consigne tirs de loin : plus de suspensions (${Math.round(sansC * 100)} % → ${Math.round(avecC * 100)} %)`);
  const sansP = part(() => { }, 'pivot'), avecP = part(d => A.choisirConsigne(d, 'pivot'), 'pivot');
  ok(avecP > sansP * 1.4, `consigne jeu au pivot : plus de temps forts au pivot (${Math.round(sansP * 100)} % → ${Math.round(avecP * 100)} %)`);
  const sansI = part(() => { }, 'interception'), avecI = part(d => A.choisirDefense(d, '3-2-1'), 'interception');
  ok(avecI > sansI * 1.4, `défense 3-2-1 : plus d’interceptions à tenter (${Math.round(sansI * 100)} % → ${Math.round(avecI * 100)} %)`);
  for (const g of Object.keys(A.GENRES_TF)) for (const reussi of [true, false]) {
    const d = A.nouveauDirect(rioz(5), adv(6), 77); d.t = 900; d.dernierRecup = 'arret';
    d.attente = A.construireTF(d, g); const avant = d.score.slice(), camp = A.GENRES_TF[g].camp, l = A.resoudreTF(d, reussi);
    const attendu = camp === 'att' ? (reussi ? [avant[0] + 1, avant[1]] : avant) : (reussi ? avant : [avant[0], avant[1] + 1]);
    const buts = Object.values(d.stats).reduce((s, x) => s + x.buts, 0);
    if (JSON.stringify(d.score) !== JSON.stringify(attendu) || buts !== d.score[0] + d.score[1] || !l || !l.txt || d.attente) { ok(false, `résolution ${g} ${reussi}`); }
  }
  ok(true, 'chaque temps fort résolu tient le score, les buteurs et la ligne du fil');
}
process.exit(ko ? 1 : 0);
