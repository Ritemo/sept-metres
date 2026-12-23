// Le monde autour de Rioz : à chaque intersaison, les autres clubs bougent aussi
// Chaque club garde un écart de niveau (delta), ses départs et ses arrivées. Les transferts se font entre vrais joueurs.
let MONDE = {};
const activerMonde = p => { MONDE = (p && p.monde && p.monde.clubs) || {}; return p; };
const etatMonde = id => MONDE[id] || null;
const nomComplet = j => `${j.prenom} ${j.nom}`;
// Les joueurs d'un club aujourd'hui : l'effectif réel, moins les départs, plus les arrivées
function joueursClub(id) {
  const c = clubDonnees(id); if (!c) return [];
  const st = etatMonde(id); if (!st) return c.joueurs;
  const partis = new Set(st.departs);
  return c.joueurs.filter(j => !partis.has(nomComplet(j))).concat(st.arrivees);
}
const deltaClub = id => { const st = etatMonde(id); return st ? st.delta : 0; };
function etatClub(p, id) {
  const cl = (p.monde = p.monde || { clubs: {}, journal: [] }).clubs;
  return cl[id] || (cl[id] = { delta: 0, departs: [], arrivees: [], humeur: null });
}
// Un joueur change de club (vrai nom) : on le retire de l'un, on l'ajoute à l'autre
function transfererJoueur(p, j, de, vers) {
  const a = etatClub(p, de), nom = nomComplet(j);
  const i = a.arrivees.findIndex(x => nomComplet(x) === nom);
  if (i >= 0) a.arrivees.splice(i, 1); else if (!a.departs.includes(nom)) a.departs.push(nom);
  if (vers) { const b = etatClub(p, vers); b.departs = b.departs.filter(x => x !== nom); b.arrivees.push(Object.assign({}, j, { venu: de })); }
}
const DIVS_MONDE = () => ['hon'].concat(Object.keys(DIVISIONS_REELLES));
function evoluerMonde(p) {
  p.monde = p.monde || { clubs: {}, journal: [] };
  const alea = smAlea(p.graine + p.saison * 7717), news = [], divs = DIVS_MONDE();
  const tous = divs.flatMap((div, i) => clubsDeDivision(div).filter(c => c.id !== 'rioz').map(c => ({ c, div, i })));
  for (const { c } of tous) {
    const st = etatClub(p, c.id);
    st.delta = Math.round(st.delta * 0.55 + (alea() - 0.5) * 6); st.humeur = null;
    const r = alea();
    if (r < 0.1) { st.delta += 5; st.humeur = 'ambition'; news.push({ id: c.id, type: 'ambition', txt: `${c.ville} affiche ses ambitions : nouveau partenaire, le club vise le haut du tableau.` }); }
    else if (r < 0.19) { st.delta -= 4; st.humeur = 'reconstruction'; news.push({ id: c.id, type: 'crise', txt: `Saison de reconstruction à ${c.ville} : plusieurs cadres ont raccroché.` }); }
    st.delta = Math.max(-8, Math.min(9, st.delta));
  }
  // Les transferts de l'été : de vrais joueurs passent d'un club à l'autre, souvent vers plus ambitieux
  activerMonde(p);
  for (let k = 0; k < 16; k++) {
    const src = tous[Math.floor(alea() * tous.length)], pool = joueursClub(src.c.id).filter(j => !j.gb && (j.m == null || j.m >= 3));
    if (pool.length < 9) continue;
    const j = pool[Math.floor(alea() * pool.length)];
    const cand = tous.filter(x => x.c.id !== src.c.id && Math.abs(x.i - src.i) <= 1).sort((a, b) => (b.i - a.i) * 3 + deltaClub(b.c.id) - deltaClub(a.c.id) + (alea() - 0.5) * 10);
    const dest = cand[Math.floor(alea() * Math.min(5, cand.length))]; if (!dest) continue;
    transfererJoueur(p, j, src.c.id, dest.c.id); activerMonde(p);
    news.push({ id: dest.c.id, de: src.c.id, type: 'transfert', txt: `${nomComplet(j)} quitte ${src.c.ville} pour ${dest.c.ville}${dest.i > src.i ? ` (${NOMS_DIV[dest.div]})` : ''}.` });
  }
  p.monde.journal = news; p.monde.saison = p.saison;
  return news;
}
// Les nouvelles qui concernent la poule de Rioz d'abord
function journalMonde(p, n = 6) {
  if (!p.monde || !p.monde.journal) return [];
  const poule = new Set(p.poule ? p.poule.clubs : []);
  return p.monde.journal.slice().sort((a, b) => (poule.has(b.id) || poule.has(b.de) ? 1 : 0) - (poule.has(a.id) || poule.has(a.de) ? 1 : 0) || (a.type === 'transfert') - (b.type === 'transfert')).slice(0, n);
}
