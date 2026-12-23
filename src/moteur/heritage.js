// L'héritage du club : légendes, maillots retirés, records, nom de la salle, et le projet du président sur 5 saisons
function initHeritage(p) {
  if (!p.heritage) { p.heritage = { legendes: [], maillots: [], records: {}, salle: null, projet: null, jeunesLances: 0, aProposer: [] }; p.heritage.projet = nouveauProjet(p); }
  return p.heritage;
}
// ---------- Le projet du président : 3 objectifs sur 5 saisons ----------
const OBJECTIFS_PROJET = {
  division: { txt: v => `Jouer en ${NOMS_DIV[v]}`, cible: p => DIV_ORDRE[Math.min(DIV_ORDRE.length - 1, DIV_ORDRE.indexOf(divisionDe(p)) + 2)], ok: (p, v) => DIV_ORDRE.indexOf(divisionDe(p)) >= DIV_ORDRE.indexOf(v) || (p.palmares || []).some(x => DIV_ORDRE.indexOf(x.div) >= DIV_ORDRE.indexOf(v)) },
  ecole: { txt: v => `École de hand niveau ${v}`, cible: p => Math.min(INSTALLATIONS.ecole.niveaux.length - 1, niv(p, 'ecole') + 2), ok: (p, v) => niv(p, 'ecole') >= v },
  jeunes: { txt: v => `Lancer ${v} jeunes du club en équipe première`, cible: () => 3, ok: (p, v) => (p.heritage.jeunesLances || 0) >= v },
  tresor: { txt: v => `Finir une saison avec ${v.toLocaleString('fr-FR')} € en caisse`, cible: p => Math.max(8000, Math.round((p.club.budget + 6000) / 1000) * 1000), ok: (p, v) => (p.heritage.records.budgetFin || -1e9) >= v },
  public: { txt: v => `Attirer ${v} spectateurs de moyenne sur une saison`, cible: p => Math.round((capacite(p) + 80) / 10) * 10, ok: (p, v) => (p.heritage.records.affluenceSaison || 0) >= v },
  coupe: { txt: () => 'Atteindre les quarts de la Coupe de France régionale', cible: () => 1, ok: p => !!p.heritage.records.quartsCoupe }
};
function nouveauProjet(p) {
  const alea = smAlea(p.graine + p.saison * 4243), ids = Object.keys(OBJECTIFS_PROJET).filter(k => k !== 'division'), choisis = ['division'];
  while (choisis.length < 3) choisis.push(ids.splice(Math.floor(alea() * ids.length), 1)[0]);
  return { debut: p.saison, fin: p.saison + 4, objectifs: choisis.map(id => ({ id, v: OBJECTIFS_PROJET[id].cible(p), fait: false })) };
}
function majProjet(p) {
  const pr = initHeritage(p).projet; if (!pr) return null;
  for (const o of pr.objectifs) if (!o.fait && OBJECTIFS_PROJET[o.id].ok(p, o.v)) { o.fait = p.saison; noteClub(p, `Projet du président : objectif atteint (${OBJECTIFS_PROJET[o.id].txt(o.v)}).`); }
  return pr;
}
// ---------- Fin de saison : records, légendes, bilan du projet ----------
function heritageFinSaison(p, f) {
  const h = initHeritage(p), r = h.records;
  for (const j of p.joueurs) {
    j.saisonsClub = (j.saisonsClub || 0) + 1;
    j.butsClub = (j.butsClub || 0) + (j.saison ? j.saison.buts || 0 : 0);
    if (j.saison && (j.saison.buts || 0) > (r.buteur ? r.buteur.buts : 0)) r.buteur = { nom: `${j.prenom} ${j.nom}`, buts: j.saison.buts, saison: p.saison };
    if (j.moi && j.saison && (j.saison.arrets || 0) > (r.arrets ? r.arrets.n : 0)) r.arrets = { n: j.saison.arrets, saison: p.saison };
  }
  const c = p.classement.rioz; if (c && (!r.points || c.Pts > r.points.n)) r.points = { n: c.Pts, saison: p.saison, div: f.div };
  const fr = p.club.frequentation || []; if (fr.length) r.affluenceSaison = Math.max(r.affluenceSaison || 0, Math.round(fr.reduce((a, b) => a + b, 0) / fr.length));
  r.budgetFin = Math.max(r.budgetFin == null ? -1e9 : r.budgetFin, p.club.budget);
  if (p.coupe && p.coupe.parcours && p.coupe.parcours.some(x => /quart|demi|finale/.test(x.tour || ''))) r.quartsCoupe = true;
  majProjet(p);
  // Le bilan du projet quand les 5 saisons sont passées
  let bilan = null;
  if (h.projet && p.saison >= h.projet.fin) {
    const n = h.projet.objectifs.filter(o => o.fait).length;
    if (n >= 2) { p.club.budget += 2000; p.club.confiance = Math.min(100, p.club.confiance + 15); debloquer(p, 'batisseur'); }
    else p.club.confiance = Math.max(0, p.club.confiance - 15);
    bilan = { n, prime: n >= 2 ? 2000 : 0 }; h.ancienProjet = Object.assign({}, h.projet, { bilan }); h.projet = null;
  }
  return bilan;
}
// Un joueur qui part après au moins 4 saisons au club devient une légende ; on peut retirer son numéro
function departLegende(p, j, raison) {
  const h = initHeritage(p);
  if ((j.saisonsClub || 0) >= 4 || (j.butsClub || 0) >= 200) {
    h.legendes.push({ nom: `${j.prenom} ${j.nom}`, num: j.num, saisons: j.saisonsClub || 0, buts: j.butsClub || 0, depart: p.saison, raison });
    h.aProposer.push({ nom: `${j.prenom} ${j.nom}`, num: j.num });
  }
}
function retirerMaillot(p, nom, oui) {
  const h = initHeritage(p), i = h.aProposer.findIndex(x => x.nom === nom); if (i < 0) return false;
  const x = h.aProposer.splice(i, 1)[0];
  if (oui) { h.maillots.push({ num: x.num, nom: x.nom, saison: p.saison }); noteClub(p, `Le numéro ${x.num} de ${x.nom} est retiré : il flottera au plafond du gymnase.`); p.club.reputation += 2; }
  return true;
}
const numerosRetires = p => new Set(((p.heritage && p.heritage.maillots) || []).map(m => m.num));
// ---------- Le nom de la salle ----------
const NOMS_SALLE = p => {
  const h = initHeritage(p), l = h.legendes.slice().sort((a, b) => b.saisons - a.saisons).slice(0, 2).map(x => `Gymnase ${x.nom}`);
  return l.concat(['Salle du Pays Riolais', 'Le Chaudron riolais']);
};
const salleOfferte = p => { const h = initHeritage(p); return !h.salle && (p.saison >= 4 || (p.palmares || []).some(x => /monte/.test(x.issue))) ; };
function nommerSalle(p, nom) { const h = initHeritage(p); if (h.salle || !NOMS_SALLE(p).includes(nom)) return false; h.salle = nom; p.club.reputation += 3; noteClub(p, `Le gymnase s’appelle désormais « ${nom} ».`); return true; }
const nomSalle = p => (p.heritage && p.heritage.salle) || 'Gymnase du Collège';

Object.assign(TROPHEES, { batisseur: { nom: 'Bâtisseur', texte: 'Réussir le projet du président sur 5 saisons.' } });
