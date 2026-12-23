// La gestion du club, sans affichage : budget, recettes et dépenses, installations, staff, sponsors,
// billetterie, réputation, affluence, licenciés et confiance du bureau. Chaque choix a un effet en jeu.

const INSTALLATIONS = {
  tribune: { nom: 'Tribune', effet: 'Plus de places : recettes et avantage du terrain.', niveaux: [{ cap: 80, nom: 'deux rangées de bancs' }, { cout: 900, cap: 160 }, { cout: 2200, cap: 260 }, { cout: 4800, cap: 420 }, { cout: 9000, cap: 650 }] },
  vestiaires: { nom: 'Vestiaires', effet: 'Récupération : −2 de fatigue par jour et par niveau.', niveaux: [{}, { cout: 1200 }, { cout: 3000 }] },
  muscu: { nom: 'Salle de musculation', effet: '+20 % d’XP en physique par niveau, séances moins usantes.', niveaux: [{}, { cout: 1500 }, { cout: 3600 }] },
  buvette: { nom: 'Buvette', effet: 'Chaque spectateur dépense à la buvette ; plus elle est grande, plus il dépense.', niveaux: [{ panier: 0 }, { cout: 300, panier: 0.7 }, { cout: 900, panier: 1.1 }, { cout: 2000, panier: 1.5 }] },
  sono: { nom: 'Sono et animation', effet: 'La salle pousse : avantage du terrain, plus de monde.', niveaux: [{}, { cout: 600 }, { cout: 1600 }] },
  ecole: { nom: 'École de hand', effet: 'Plus de licenciés et une subvention ; des jeunes à faire monter.', niveaux: [{}, { cout: 1000 }, { cout: 2600 }] },
  tableau: { nom: 'Tableau d’affichage', effet: 'La réputation monte une fois et demie plus vite.', niveaux: [{}, { cout: 2200 }, { cout: 5200 }] }
};
const STAFF = {
  adjoint: { nom: 'Entraîneur adjoint', salaire: 60, effet: '+15 % de progrès à chaque séance.' },
  kine: { nom: 'Kiné', salaire: 70, effet: '−3 de fatigue par jour, crampes plus rares.' },
  prepa: { nom: 'Préparateur physique', salaire: 55, effet: 'Séances moins fatigantes, physique qui progresse plus.' },
  video: { nom: 'Analyste vidéo', salaire: 45, effet: 'Rapport précis sur l’adversaire, +2 % au tir sur leurs points faibles.' }
};
const PRIX_PLACES = { bas: { nom: 'Petit prix', prix: 3, affluence: 1.2 }, normal: { nom: 'Prix normal', prix: 4, affluence: 1 }, haut: { nom: 'Prix fort', prix: 6, affluence: 0.78 } };
const SPONSORS = [
  ['Boulangerie de la Place', 'boulangerie'], ['Garage des Monts', 'garage'], ['Fromagerie de l’Ognon', 'fromagerie'], ['Pizzeria Chez Lulu', 'pizzeria'],
  ['Menuiserie Vuillemin', 'menuiserie'], ['Pharmacie du Centre', 'pharmacie'], ['Auto-école Riolaise', 'auto-école'], ['Bar Le Sept', 'bar'],
  ['Transports Fleury', 'transports'], ['Coiffure Mèche Rebelle', 'coiffeur'], ['Ferme des Trois Chênes', 'ferme'], ['Assurances Vallée de l’Ognon', 'assurances'],
  ['Électricité Bole', 'électricien'], ['Brasserie de la Gare', 'brasserie'], ['Intermarché de Rioz', 'supermarché'], ['Imprimerie du Doubs', 'imprimerie']
];
const MAX_SPONSORS = 4; // autant de banderoles dans la salle

// Un club qui part de rien : gymnase nu, pas de buvette, pas de sponsor, pas de staff
function nouveauClub() {
  return {
    budget: 800, reputation: 20, confiance: 55, licencies: 46, prix: 'normal', spectateurs: 0, frequentation: [],
    installations: { tribune: 0, vestiaires: 0, muscu: 0, buvette: 0, sono: 0, ecole: 0, tableau: 0 }, staff: {},
    sponsors: [],
    offres: [], semaine: [], dernierPoint: null, historique: [4200], objectif: { rang: 3, texte: 'Finir dans les 3 premiers' }, evenements: []
  };
}
const niv = (p, k) => p.club.installations[k] || 0;
const aStaff = (p, k) => !!p.club.staff[k];

// ---------- Effets en jeu ----------
const capacite = p => INSTALLATIONS.tribune.niveaux[niv(p, 'tribune')].cap;
const recupParJour = p => 8 + 2 * niv(p, 'vestiaires') + (aStaff(p, 'kine') ? 3 : 0);
const multProgres = (p, attr) => (aStaff(p, 'adjoint') ? 1.15 : 1) * (attr === 'phy' ? 1 + 0.2 * niv(p, 'muscu') + (aStaff(p, 'prepa') ? 0.25 : 0) : 1);
const multFatigueSeance = p => Math.max(0.6, 1 - 0.1 * niv(p, 'muscu') - (aStaff(p, 'prepa') ? 0.12 : 0));
// Spectateurs d'un match à domicile : réputation, forme du club, affiche du jour, prix, animation ; plafonné par la tribune
function affluence(p, adv) {
  const c = p.club, rangAdv = adv ? classementTrie(p).findIndex(x => x.id === adv) + 1 : 6, rangR = rangRioz(p);
  const serie = (p.classement.rioz.forme || []).slice(-3).filter(f => f === 'V').length;
  let n = 70 + c.reputation * 2.2 + serie * 12 + (p.classement.rioz.J && rangAdv <= 3 ? 35 : 0) + (p.classement.rioz.J && rangR <= 2 ? 25 : 0);
  n *= PRIX_PLACES[c.prix].affluence * (1 + 0.06 * niv(p, 'sono')) * (1 + c.licencies / 1000) * (1 + 0.1 * DIV_ORDRE.indexOf(divisionDe(p))) * (c.supporters ? 1.1 : 1) * (adv && estDerby(adv) ? 1.4 : 1);
  return Math.max(40, Math.min(capacite(p), Math.round(n)));
}
// Avantage du terrain : une salle pleine et bruyante pèse sur le match (0,8 à 4 % au tir)
function avantageDomicile(p, adv) { const r = affluence(p, adv) / capacite(p); return 0.008 + 0.012 * r * Math.min(1.6, capacite(p) / 160) + 0.006 * niv(p, 'sono'); }

// ---------- Le match, côté caisse et côté image ----------
function reglerMatchClub(p, mj, r, a) {
  const c = p.club, lignes = [];
  if (mj.domicile) {
    const n = affluence(p, mj.adv), prix = PRIX_PLACES[c.prix].prix, panier = INSTALLATIONS.buvette.niveaux[niv(p, 'buvette')].panier;
    c.spectateurs = n; c.frequentation.push(n);
    lignes.push({ libelle: `Billetterie${mj.amical ? ' du match amical' : ''} (${n} spectateurs)`, montant: Math.round(n * prix * (mj.amical ? 0.5 : 1)) });
    if (panier) lignes.push({ libelle: 'Buvette', montant: Math.round(n * panier) });
    if (!mj.amical) lignes.push({ libelle: 'Arbitres et table de marque', montant: -Math.round(120 * (1 + 0.6 * DIV_ORDRE.indexOf(divisionDe(p)))) });
  } else { const i = DIV_ORDRE.indexOf(divisionDe(p)); lignes.push({ libelle: i >= 2 ? 'Déplacement en car' : 'Déplacement en minibus', montant: -Math.round(150 * (1 + 0.8 * i)) }); }
  if (mj.amical) { for (const l of lignes) c.budget += l.montant; c.semaine.push(...lignes); return lignes; } // un amical ne change ni la réputation ni la confiance
  const d = r - a, gain = (d > 0 ? 1.2 : d === 0 ? 0.4 : -1.2) * (niv(p, 'tableau') ? 1.5 : 1) + (d >= 8 ? 1 : 0);
  c.reputation = Math.max(5, Math.min(100, c.reputation + gain));
  const rang = rangRioz(p);
  c.confiance = Math.max(0, Math.min(100, c.confiance + (d > 0 ? 2 : d === 0 ? 0 : -4) + (rang <= c.objectif.rang ? 0 : -2)));
  for (const l of lignes) c.budget += l.montant;
  c.semaine.push(...lignes);
  return lignes;
}
// Le point du lundi : sponsors, salaires, entretien, subventions ; nouvelles offres de sponsors
function reglerSemaine(p) {
  const c = p.club, j = p.journee, lignes = [...c.semaine];
  c.semaine = [];
  const add = (libelle, montant) => { lignes.push({ libelle, montant }); c.budget += montant; };
  for (const s of c.sponsors) {
    const ok = !s.condition || rangRioz(p) <= s.condition.rang || !p.classement.rioz.J;
    add(`Sponsor ${s.nom}${ok ? '' : ' (moitié : objectif manqué)'}`, ok ? s.parSemaine : Math.round(s.parSemaine / 2));
  }
  c.sponsors = c.sponsors.filter(s => s.fin > j);
  c.charges = (c.charges || []).filter(x => x.jusqua >= j); for (const x of c.charges) add(x.libelle, x.montant); // les engagements pris dans les histoires
  for (const k in c.staff) if (c.staff[k]) add(`Salaire : ${STAFF[k].nom.toLowerCase()}`, -STAFF[k].salaire);
  const idx = DIV_ORDRE.indexOf(divisionDe(p));
  if (j > 1) add('Fonctionnement (licences FFHB, assurance, ballons)', -Math.round(150 * (1 + 0.9 * idx)));
  const recrues = p.joueurs.filter(x => x.recrue).length;
  if (j >= 1 && idx >= 2 && recrues) add(`Défraiements des recrues (${recrues})`, -25 * recrues); // en Prénationale et en N3, les recrues sont défrayées
  if (j >= 1 && idx >= 1) add(`Frais kilométriques des joueurs (${p.joueurs.length})`, -Math.round(p.joueurs.length * 14 * idx)); // dès l'Excellence, les déplacements des joueurs sont remboursés
  const entretien = Object.keys(INSTALLATIONS).reduce((s, k) => s + niv(p, k) * 12, 0);
  if (entretien) add('Entretien des installations', -entretien);
  if (j === 1) { add('Cotisations des licenciés (part du club)', c.licencies * 12); add('Subvention de la mairie', 600 + 300 * niv(p, 'ecole')); }
  if (j === 12) add('Subvention du département', 500 + 250 * niv(p, 'ecole'));
  c.licencies = Math.round(c.licencies + niv(p, 'ecole') * 1.5 + (c.reputation - 40) / 25);
  if (c.budget < 0) c.confiance = Math.max(0, c.confiance - 5);
  if (j % 3 === 1 || !c.offres.length) c.offres = offresSponsors(p);
  c.historique.push(c.budget);
  c.dernierPoint = { j: j - 1, lignes, total: lignes.reduce((s, l) => s + l.montant, 0) };
  return c.dernierPoint;
}
// Offres de sponsors : plus la réputation est haute, plus elles rapportent ; certaines posent une condition
function offresSponsors(p) {
  const c = p.club, alea = smAlea(p.graine + p.journee * 977 + p.saison), pris = new Set(c.sponsors.map(s => s.nom)), l = [];
  const libres = SPONSORS.filter(s => !pris.has(s[0]));
  for (let k = 0; k < 2 && libres.length; k++) { // un petit club démarre avec de petits contrats
    const [nom, secteur] = libres.splice(Math.floor(alea() * libres.length), 1)[0], exigeant = alea() < 0.45;
    const base = (15 + c.reputation * 0.8 + alea() * 15) * (1 + 0.35 * DIV_ORDRE.indexOf(divisionDe(p))), duree = 6 + Math.floor(alea() * 10);
    l.push({ id: nom, nom, secteur, parSemaine: Math.round(base * (exigeant ? 1.6 : 1) / 5) * 5, fin: Math.min(NB_JOURNEES + 1, p.journee + duree), duree,
      condition: exigeant ? { rang: Math.max(1, Math.min(6, rangRioz(p) || 3)), texte: `rester dans les ${Math.max(1, Math.min(6, rangRioz(p) || 3))} premiers, sinon moitié` } : null });
  }
  return l;
}

// ---------- Décisions du club ----------
// Le niveau des installations est plafonné par la division : on construit au fil des montées
const niveauMaxDiv = (p, k) => Math.min(INSTALLATIONS[k].niveaux.length - 1, DIV_ORDRE.indexOf(divisionDe(p)) + 2);
function ameliorer(p, k) {
  const inst = INSTALLATIONS[k], n = niv(p, k), suiv = inst && inst.niveaux[n + 1];
  if (!suiv || p.club.budget < suiv.cout || n + 1 > niveauMaxDiv(p, k)) return false;
  p.club.budget -= suiv.cout; p.club.installations[k] = n + 1;
  p.club.evenements.push({ j: p.journee, txt: `${inst.nom} niveau ${n + 1}` });
  if (k === 'tribune' || k === 'tableau') p.club.reputation = Math.min(100, p.club.reputation + 3);
  if (k === 'ecole') p.club.licencies += 12;
  return true;
}
function embaucher(p, k) { if (!STAFF[k] || p.club.staff[k] || p.club.budget < STAFF[k].salaire * 4) return false; p.club.staff[k] = true; p.club.evenements.push({ j: p.journee, txt: `Arrivée : ${STAFF[k].nom.toLowerCase()}` }); return true; }
function congedier(p, k) { if (!p.club.staff[k]) return false; p.club.staff[k] = false; p.club.budget -= STAFF[k].salaire * 2; return true; } // deux semaines d'indemnités
function signerSponsor(p, id) {
  const c = p.club, o = c.offres.find(x => x.id === id); if (!o || c.sponsors.length >= MAX_SPONSORS) return false;
  c.sponsors.push(o); c.offres = c.offres.filter(x => x !== o); c.reputation = Math.min(100, c.reputation + 1); return true;
}
function choisirPrix(p, k) { if (!PRIX_PLACES[k]) return false; p.club.prix = k; return true; }
// Le mot du bureau selon sa confiance et l'objectif
function humeurBureau(p) {
  const c = p.club.confiance;
  return c >= 75 ? { cle: 'ravi', nom: 'Ravi', txt: 'Le président te tape dans le dos à chaque entraînement.' } : c >= 55 ? { cle: 'confiant', nom: 'Confiant', txt: 'Le bureau te laisse travailler.' }
    : c >= 35 ? { cle: 'inquiet', nom: 'Inquiet', txt: 'Le bureau attend des résultats et surveille les comptes.' } : { cle: 'colere', nom: 'En colère', txt: 'Réunion de crise : ta place est en jeu.' };
}
// Fin de saison : prime d'objectif
function bilanSaisonClub(p) {
  const r = rangRioz(p), ok = r <= p.club.objectif.rang, prime = ok ? 1500 + (r === 1 ? 1500 : 0) : 0;
  p.club.budget += prime; p.club.confiance = Math.max(0, Math.min(100, p.club.confiance + (ok ? 15 : -15)));
  return { ok, prime, rang: r };
}
