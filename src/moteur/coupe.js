// La Coupe de France régionale, sans affichage. Format calqué sur le règlement FFHandball (édition 2023-24,
// dates recalées sur la saison 2026-2027, aux week-ends libres du calendrier de Rioz) :
// 4 tours régionaux en matchs secs, puis les finales de secteur (16e et 8e le même jour), les finales de zone
// (quart et demie le même jour) et la finale. Un nul se règle aux tirs au but, sans prolongation.

const TOURS_COUPE = [
  { id: 't1', nom: '1er tour', date: '2026-10-17', niv: [50, 57], zone: 'bfc' },
  { id: 't2', nom: '2e tour', date: '2026-11-21', niv: [52, 59], zone: 'bfc' },
  { id: 't3', nom: '3e tour', date: '2026-12-19', niv: [54, 61], zone: 'bfc' },
  { id: 't32', nom: '32e de finale', date: '2027-01-30', niv: [56, 62], zone: 'bfc' },
  { id: 't16', nom: '16e de finale', date: '2027-02-20', niv: [57, 63], zone: 'nat', etape: 'Finales de secteur', enchaine: true },
  { id: 't8', nom: '8e de finale', date: '2027-02-20', niv: [58, 64], zone: 'nat', etape: 'Finales de secteur', memeJour: true },
  { id: 'tq', nom: 'Quart de finale', date: '2027-04-10', niv: [59, 65], zone: 'nat', etape: 'Finales de zone', enchaine: true },
  { id: 'td', nom: 'Demi-finale', date: '2027-04-10', niv: [60, 66], zone: 'nat', etape: 'Finales de zone', memeJour: true },
  { id: 'tf', nom: 'Finale', date: '2027-04-24', niv: [61, 67], zone: 'nat', etape: 'Finale' }
];
// Clubs de Bourgogne-Franche-Comté hors de la poule de Rioz (vrais noms, effectifs fictifs)
const CLUBS_BFC = [
  ['longvic', 'ALC Longvic Handball', 'Longvic', 'LONGVIC'], ['mamirolle', 'Entente Saône Mamirolle HB', 'Mamirolle', 'MAMIR.'], ['orchamps', 'HB Orchamps-Vennes', 'Orchamps-Vennes', 'ORCHAMPS'],
  ['bavans', 'Bavans Audincourt Seloncourt HB', 'Bavans', 'BAVANS'], ['morteau', 'CA Morteau HB', 'Morteau', 'MORTEAU'], ['morez', 'Handball Morez Haut-Jura', 'Morez', 'MOREZ'],
  ['stmarcel', 'HB Saint-Marcel', 'Saint-Marcel', 'ST-MARCEL'], ['valsaone', 'HBC Val de Saône', 'Val de Saône', 'VAL SAÔNE'], ['vauzelles', 'A.S.A. Vauzelles', 'Vauzelles', 'VAUZELLES'],
  ['talant', 'HBC Talant', 'Talant', 'TALANT'], ['gray', 'Val de Gray HB', 'Gray', 'GRAY'], ['luxeuil', 'Luxeuil Handball', 'Luxeuil', 'LUXEUIL'],
  ['stvit', 'US Saint-Vit Handball', 'Saint-Vit', 'ST-VIT'], ['meursault', 'HBC Meursault', 'Meursault', 'MEURSAULT'], ['semur', 'HBC Semur-en-Auxois', 'Semur-en-Auxois', 'SEMUR'],
  ['clamecy', 'AS Clamecycoise', 'Clamecy', 'CLAMECY'], ['ognon', 'HBC Val de l’Ognon', 'Val de l’Ognon', 'OGNON'], ['nuits', 'Handball Pays Nuiton', 'Nuits-Saint-Georges', 'NUITON'],
  ['pontailler', 'HBC Pontailler-Mirebeau', 'Pontailler', 'PONTAIL.'], ['amancey', 'HB Amancey', 'Amancey', 'AMANCEY'], ['sens', 'HBC Sens', 'Sens', 'SENS'],
  ['genlis', 'CSI de la Tille Genlis', 'Genlis', 'GENLIS'], ['chatillon', 'LA Châtillonnaise HB', 'Châtillon-sur-Seine', 'CHÂTILLON'], ['noidans', 'HBC Noidans', 'Noidans', 'NOIDANS']
].map(([id, nom, ville, court]) => ({ id, nom, ville, court, region: 'Bourgogne-Franche-Comté' }));
// Phase nationale : clubs des autres ligues. Noms inventés pour l'instant, à remplacer par de vrais clubs.
const CLUBS_NAT = [
  ['moselle', 'AS Moselle Est HB', 'Moselle Est', 'MOSELLE', 'Grand Est'], ['vosges', 'HBC Hautes-Vosges', 'Hautes-Vosges', 'VOSGES', 'Grand Est'],
  ['savoie', 'HB Pays de Savoie Nord', 'Savoie Nord', 'SAVOIE', 'Auvergne-Rhône-Alpes'], ['forez', 'Entente Forez Handball', 'Forez', 'FOREZ', 'Auvergne-Rhône-Alpes'],
  ['brie', 'Entente Brie Val-de-Marne', 'Brie', 'BRIE', 'Île-de-France'], ['opale', 'HB Côte d’Opale', 'Côte d’Opale', 'OPALE', 'Hauts-de-France'],
  ['bocage', 'AL Bocage Normand HB', 'Bocage Normand', 'BOCAGE', 'Normandie'], ['loire', 'HBC Loire Océan', 'Loire Océan', 'LOIRE', 'Pays de la Loire'],
  ['garonne', 'Stade Garonne HB', 'Garonne', 'GARONNE', 'Occitanie'], ['finistere', 'Cercle Finistère Nord', 'Finistère Nord', 'FINIST.', 'Bretagne'],
  ['sologne', 'US Sologne Handball', 'Sologne', 'SOLOGNE', 'Centre-Val de Loire'], ['provence', 'HB Haute-Provence', 'Haute-Provence', 'PROVENCE', 'Provence-Alpes-Côte d’Azur']
].map(([id, nom, ville, court, region]) => ({ id, nom, ville, court, region }));

const tourCoupe = p => p.coupe && TOURS_COUPE[p.coupe.tour];
// Un club, qu'il soit de la poule ou rencontré en coupe (niveau propre à la partie, fixé au tirage)
function clubParId(id, p) {
  const c = POULE_HON.clubs.find(x => x.id === id); if (c) return c;
  const x = CLUBS_BFC.concat(CLUBS_NAT).find(k => k.id === id); if (!x) return null;
  const niv = p && p.coupe && p.coupe.niveaux ? p.coupe.niveaux[id] : null;
  return Object.assign({}, x, { niveau: niv || 56, joueurs: null });
}
function nouvelleCoupe(p) { p.coupe = { tour: 0, elimine: false, gagnee: false, semaine: false, enchainer: false, parcours: [], niveaux: {}, adv: null, dom: true }; tirerAdversaire(p); }
// Le tirage d'un tour : un club pas encore rencontré, du bon niveau ; le premier club tiré reçoit (terrain neutre en phase nationale)
function tirerAdversaire(p) {
  const c = p.coupe, t = TOURS_COUPE[c.tour]; if (!t) { c.adv = null; return; }
  const alea = smAlea(p.graine + p.saison * 3301 + c.tour * 97), vus = c.parcours.map(x => x.adv);
  const pool = t.zone === 'bfc' ? POULE_HON.clubs.filter(x => x.id !== 'rioz').map(x => x.id).concat(CLUBS_BFC.map(x => x.id)) : CLUBS_NAT.map(x => x.id);
  const libres = pool.filter(id => !vus.includes(id));
  c.adv = smPioche(alea, libres.length ? libres : pool);
  if (!POULE_HON.clubs.some(x => x.id === c.adv)) c.niveaux[c.adv] = Math.round(t.niv[0] + alea() * (t.niv[1] - t.niv[0]));
  c.dom = t.zone === 'bfc' ? alea() < 0.5 : null; // null : terrain neutre
}
// L'équipe du club adverse : les vrais joueurs pour un club de la poule, un effectif fictif sinon
function equipeCoupe(p, id) {
  if (POULE_HON.clubs.some(x => x.id === id)) return equipeClub(id);
  const c = clubParId(id, p), eq = genererEquipe(c.ville, c.court, c.niveau, smAlea(p.graine + id.length * 7919 + c.niveau));
  return Object.assign(eq, { id, nom: c.ville });
}
// Le match du week-end : championnat ou coupe
function matchDuWeekend(p) {
  const c = p.coupe;
  if (c && c.semaine && !c.elimine && tourCoupe(p)) {
    const t = tourCoupe(p);
    return { coupe: true, tour: t, j: 100 + c.tour, date: t.date, domicile: c.dom === true, neutre: c.dom === null, adv: c.adv, club: clubParId(c.adv, p) };
  }
  return matchDeLaJournee(p);
}
// Faut-il une semaine de coupe avant le prochain match de championnat ?
function coupeAvant(p) {
  const c = p.coupe; if (!c || c.elimine || c.gagnee || !tourCoupe(p)) return false;
  const mj = p.journee <= NB_JOURNEES ? matchDeLaJournee(p) : null;
  return !mj || tourCoupe(p).date < mj.date;
}
// Tirs au but : 5 tireurs chacun puis mort subite. Tes réflexes sur 7 m comptent pour les tirs adverses.
function tirsAuBut(p, d) {
  const alea = smAlea(p.graine + p.coupe.tour * 7 + d.score[0] * 31 + d.score[1]);
  const nos = d.dom.joueurs.filter(j => j.poste !== 'GB').sort((a, b) => b.att - a.att), leurs = d.ext.joueurs.filter(j => j.poste !== 'GB').sort((a, b) => b.att - a.att);
  const gbAdv = d.ext.joueurs.find(j => j.poste === 'GB' && j.titulaire) || { def: 55 }, sept = attrMoi(p, 'sept');
  const serie = { nous: [], eux: [] };
  const tir = (t, contre) => alea() < Math.max(0.45, Math.min(0.92, 0.72 + (t.att - contre) / 120));
  for (let k = 0; k < 20; k++) {
    const a = nos[k % nos.length], b = leurs[k % leurs.length];
    serie.nous.push({ nom: a.nom, but: tir(a, gbAdv.def) }); serie.eux.push({ nom: b.nom, but: tir(b, sept + 4) });
    const n = serie.nous.filter(x => x.but).length, e = serie.eux.filter(x => x.but).length, rest = Math.max(0, 4 - k);
    if (k < 5 && (n > e + rest || e > n + rest)) break; // plus rattrapable
    if (k >= 4 && n !== e) break;
  }
  const n = serie.nous.filter(x => x.but).length, e = serie.eux.filter(x => x.but).length;
  return { serie, nous: n, eux: e, gagne: n > e, arrets: serie.eux.filter(x => !x.but).length };
}
// Après un match de coupe : progression des joueurs comme en championnat, puis qualification ou élimination
function appliquerMatchCoupe(p, d) {
  const c = p.coupe, t = tourCoupe(p), mj = matchDuWeekend(p), [r, a] = d.score;
  const tab = r === a ? tirsAuBut(p, d) : null, gagne = tab ? tab.gagne : r > a;
  let caisse = reglerMatchClub(p, mj, r, a);
  if (t.memeJour) { // 2e match du jour : on est déjà sur place, pas de deuxième déplacement
    const dep = caisse.find(l => /minibus/.test(l.libelle));
    if (dep) { p.club.budget -= dep.montant; p.club.semaine.splice(p.club.semaine.lastIndexOf(dep), 1); caisse = caisse.filter(l => l !== dep); }
  }
  const prog = suiteMatchJoueurs(p, d, gagne, false);
  if (tab && tab.arrets) gagnerXpMoi(p, tab.arrets * 15);
  const montees = prog.montees.concat(gagne ? gagnerXpMoi(p, 25 + c.tour * 5) : []);
  c.parcours.push({ tour: t.id, adv: c.adv, dom: c.dom, score: [r, a], tab: tab ? [tab.nous, tab.eux] : null, gagne });
  const g = gazette(Object.assign(d, { coupe: true }));
  let titre = g.titre, chapeau = g.chapeau;
  if (tab) { titre = gagne ? `Rioz passe aux tirs au but contre ${d.ext.nom}` : `Rioz sort aux tirs au but contre ${d.ext.nom}`; chapeau += ` Aux tirs au but : ${tab.nous}-${tab.eux}${tab.arrets ? `, avec ${tab.arrets} arrêt${tab.arrets > 1 ? 's' : ''} de Cognard` : ''}.`; }
  p.dernierMatch = { coupe: true, tour: t.nom, etape: t.etape || null, j: mj.j, adv: c.adv, domicile: mj.domicile, neutre: mj.neutre, score: [r, a], tab, gagne, titre, chapeau, xp: d.xp, montees, caisse, spectateurs: mj.domicile ? p.club.spectateurs : 0, notes: g.notes.map(n => ({ nom: n.j.nom, num: n.j.num, poste: n.j.poste, moi: !!n.j.moi, note: +n.note.toFixed(1), ligne: n.ligne })) };
  c.enchainer = false;
  if (!gagne) c.elimine = true;
  else if (c.tour === TOURS_COUPE.length - 1) { c.gagnee = true; c.tour++; c.adv = null; }
  else { c.enchainer = !!t.enchaine; c.tour++; tirerAdversaire(p); p.dernierMatch.suivant = { tour: tourCoupe(p).nom, adv: c.adv, memeJour: c.enchainer }; }
  p.jour = 5;
  return p.dernierMatch;
}
