// La carrière sur plusieurs saisons : quatre divisions (Honneur, Excellence, Prénationale, Nationale 3),
// montée du 1er, descente du dernier, barrage aller-retour pour le 2e contre l'avant-dernier de la division au-dessus,
// salle à mettre aux normes pour monter. Les clubs et leurs joueurs sont les vrais (poules 2026-2027).

const DIV_ORDRE = ['hon', 'exc', 'pn', 'n3'];
const NOMS_DIV = { hon: 'Honneur', exc: 'Excellence', pn: 'Prénationale', n3: 'Nationale 3' };
// Ce que la fédération exige de la salle pour jouer dans la division (niveaux d'installations)
const EXIGENCES_SALLE = { hon: {}, exc: { tribune: 1 }, pn: { tribune: 2, tableau: 1 }, n3: { tribune: 3, tableau: 2, vestiaires: 1 } };
const NOMS_EXIGENCES = { tribune: 'la tribune', tableau: 'le tableau d’affichage', vestiaires: 'les vestiaires' };
// Objectif du bureau selon la division : on vise la montée en bas, le maintien en haut
const OBJECTIFS_DIV = { hon: { rang: 3, texte: 'Finir dans les 3 premiers' }, exc: { rang: 6, texte: 'Finir dans la première moitié' }, pn: { rang: 9, texte: 'Se maintenir sans barrage' }, n3: { rang: 10, texte: 'Se maintenir' } };

const tousClubsReels = () => POULE_HON.clubs.concat(...Object.values(DIVISIONS_REELLES).map(d => d.clubs));
const clubDonnees = id => tousClubsReels().find(c => c.id === id) || null;
const divisionDe = p => p.division || 'hon';
const nomDivision = p => NOMS_DIV[divisionDe(p)];
const clubsDeDivision = div => div === 'hon' ? POULE_HON.clubs : DIVISIONS_REELLES[div].clubs;
const ajouterJours = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

// Calendrier aller-retour à 12 clubs (méthode du cercle), un match par club chaque samedi
function calendrierAllerRetour(ids, saison, alea) {
  const l = ids.slice(); for (let i = l.length - 1; i > 0; i--) { const k = Math.floor(alea() * (i + 1)); [l[i], l[k]] = [l[k], l[i]]; }
  const n = l.length, tours = [], debut = ajouterJours('2026-09-12', 364 * (saison - 1));
  for (let t = 0; t < n - 1; t++) {
    const tour = [];
    for (let i = 0; i < n / 2; i++) { const a = l[i], b = l[n - 1 - i]; tour.push(t % 2 ? [b, a] : [a, b]); }
    tours.push(tour); l.splice(1, 0, l.pop());
  }
  const cal = [];
  tours.forEach((tour, t) => tour.forEach(([a, b]) => cal.push([t + 1, ajouterJours(debut, 7 * t), a, b])));
  tours.forEach((tour, t) => tour.forEach(([a, b]) => cal.push([t + n, ajouterJours(debut, 7 * (t + n - 1)), b, a])));
  return cal;
}
// La poule d'une saison : l'Honneur réel la première saison, puis Rioz et 11 vrais clubs de sa division
function pouleInitiale() { return { div: 'hon', clubs: POULE_HON.clubs.map(c => c.id), calendrier: POULE_HON.calendrier }; }
function composerPoule(div, saison, graine) {
  const alea = smAlea(graine + saison * 7717);
  let ids = clubsDeDivision(div).map(c => c.id);
  if (!ids.includes('rioz')) ids = ['rioz'].concat(clubsDeDivision(div).slice().sort((a, b) => a.niveau - b.niveau).slice(1).map(c => c.id)); // Rioz prend la place du plus faible
  return { div, clubs: ids, calendrier: calendrierAllerRetour(ids, saison, alea) };
}
// Deux amicaux de présaison contre deux clubs du milieu de la poule
function amicauxDe(p) {
  const l = (p.poule ? p.poule.clubs : POULE_HON.clubs.map(c => c.id)).filter(id => id !== 'rioz').map(clubDonnees).sort((a, b) => a.niveau - b.niveau);
  const debut = ajouterJours('2026-08-29', 364 * ((p.saison || 1) - 1));
  if (divisionDe(p) === 'hon' && (p.saison || 1) === 1) return { '-1': { date: debut, adv: 'ponta' }, '0': { date: ajouterJours(debut, 7), adv: 'franois' } };
  return { '-1': { date: debut, adv: l[5].id }, '0': { date: ajouterJours(debut, 7), adv: l[6].id } };
}

// La salle est-elle aux normes de la division visée ?
function salleConforme(p, div) {
  const ex = EXIGENCES_SALLE[div] || {}, manque = [];
  for (const k in ex) if (niv(p, k) < ex[k]) manque.push({ k, nom: NOMS_EXIGENCES[k], requis: ex[k], actuel: niv(p, k) });
  return { ok: !manque.length, manque };
}

// Un barrage aller-retour : Rioz contre un vrai club, simulé avec le moteur de match
function jouerBarrage(p, adv, monte) {
  const g = (p.graine + p.saison * 911) >>> 0;
  const aller = simulerMatch(equipeRiozMatch(p), equipeClub(adv, NB_JOURNEES), g), retour = simulerMatch(equipeClub(adv, NB_JOURNEES), equipeRiozMatch(p), g + 1);
  const pour = aller.score[0] + retour.score[1], contre = aller.score[1] + retour.score[0];
  const gagne = pour > contre || (pour === contre && retour.score[1] > aller.score[1]) || (pour === contre && retour.score[1] === aller.score[1] && smAlea(g + 7)() < 0.5);
  return { adv, monte, aller: aller.score.slice(), retour: [retour.score[1], retour.score[0]], pour, contre, gagne };
}

// Fin de saison : le rang décide, la salle peut bloquer une montée
function finDeSaison(p) {
  const div = divisionDe(p), i = DIV_ORDRE.indexOf(div), r = rangRioz(p), n = p.poule ? p.poule.clubs.length : 12;
  const haut = DIV_ORDRE[i + 1], bas = DIV_ORDRE[i - 1];
  const f = { saison: p.saison, div, rang: r, issue: 'reste', divSuivante: div, barrage: null, salle: null };
  if (haut && (r === 1 || r === 2)) {
    f.salle = salleConforme(p, haut);
    if (!f.salle.ok) { f.issue = 'refus'; return f; }
    if (r === 1) { f.issue = 'monte'; f.divSuivante = haut; return f; }
    const adv = clubsDeDivision(haut).slice().sort((a, b) => a.niveau - b.niveau)[1].id; // l'avant-dernier de la division au-dessus
    f.barrage = jouerBarrage(p, adv, true); f.issue = f.barrage.gagne ? 'monte-barrage' : 'barrage-perdu'; if (f.barrage.gagne) f.divSuivante = haut;
    return f;
  }
  if (bas && r === n) { f.issue = 'descend'; f.divSuivante = bas; return f; }
  if (bas && r === n - 1) {
    const adv = clubsDeDivision(bas).filter(c => c.id !== 'rioz').sort((a, b) => b.niveau - a.niveau)[1].id; // le 2e de la division du dessous
    f.barrage = jouerBarrage(p, adv, false); f.issue = f.barrage.gagne ? 'maintien-barrage' : 'descend-barrage'; if (!f.barrage.gagne) f.divSuivante = bas;
  }
  return f;
}
const TEXTES_ISSUE = {
  monte: f => `Champion ! Rioz monte en ${NOMS_DIV[f.divSuivante]}`, 'monte-barrage': f => `Barrage gagné : Rioz monte en ${NOMS_DIV[f.divSuivante]}`,
  'barrage-perdu': f => `Barrage perdu : Rioz reste en ${NOMS_DIV[f.div]}`, refus: f => `Montée refusée : la salle n’est pas aux normes`,
  descend: f => `Rioz descend en ${NOMS_DIV[f.divSuivante]}`, 'descend-barrage': f => `Barrage perdu : Rioz descend en ${NOMS_DIV[f.divSuivante]}`,
  'maintien-barrage': f => `Barrage gagné : Rioz se maintient en ${NOMS_DIV[f.div]}`, reste: f => `Rioz termine ${f.rang}${f.rang === 1 ? 'er' : 'e'} et reste en ${NOMS_DIV[f.div]}`
};

// La saison suivante : même club, même effectif, nouvelle poule
function nouvelleSaison(p) {
  const f = p.finSaison || finDeSaison(p);
  (p.palmares = p.palmares || []).push({ saison: p.saison, div: f.div, rang: f.rang, issue: f.issue, coupe: !!(p.coupe && p.coupe.gagnee) });
  p.bilanVie = finSaisonVie(p, f);
  p.saison++; p.division = f.divSuivante;
  p.poule = composerPoule(p.division, p.saison, p.graine);
  p.classement = {}; for (const id of p.poule.clubs) p.classement[id] = { J: 0, V: 0, N: 0, D: 0, BP: 0, BC: 0, Pts: 0, forme: [] };
  p.resultats = []; p.buteurs = {}; p.seances = []; p.derniereSeance = null; p.dernierMatch = null;
  p.journee = -1; p.jour = 0; p.finie = false; p.finSaison = null; p.bilanClub = null;
  for (const j of p.joueurs) { // la fiche carrière garde la saison passée, puis on repart de zéro
    const s = j.saison || {}, notes = s.notes || [];
    (j.carriere = j.carriere || []).push({ saison: f.saison, club: 'RIOZ', div: f.div, m: s.m || 0, buts: s.buts || 0, arrets: s.arrets || 0, note: notes.length ? Math.round(notes.reduce((a, b) => a + b, 0) / notes.length * 10) / 10 : null });
    j.fatigue = 0; j.forme = 60; j.saison = { m: 0, buts: 0, tirs: 0, excl: 0, arrets: 0, notes: [] };
  }
  p.club.objectif = Object.assign({}, OBJECTIFS_DIV[p.division]);
  nouvelleCoupe(p); compoParDefaut(p); reglerSemaine(p); semaineVie(p);
  return p;
}
