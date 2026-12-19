// Moteur de match, sans affichage : 6 séquences de 10 minutes, possessions simulées, score réaliste.
// L'énergie, la fatigue, les temps morts (étape 5), les duels (6) et les situations (7, 8) viendront s'y brancher.

const SEQUENCES = 6, MINUTES_SEQ = 10;
const BASE = { pertes: 0.17, tir: 0.57, placee: 0.5 }; // placee : part des possessions jouées sur le plan (le reste : relances, contre-attaques)
const NOMS_FICTIFS = ['Martin', 'Bernard', 'Thomas', 'Petit', 'Robert', 'Richard', 'Durand', 'Dubois', 'Moreau', 'Laurent', 'Simon', 'Michel', 'Lefebvre', 'Leroy', 'Roux', 'David', 'Bertrand', 'Morel', 'Fournier', 'Girard', 'Bonnet', 'Dupont', 'Lambert', 'Fontaine', 'Rousseau', 'Vincent', 'Muller', 'Faure'];

// Effectif fictif (les vrais joueurs de Rioz arrivent à l'étape 9) : 2 joueurs par poste, notes autour du niveau
function genererEquipe(nom, court, niveau, alea) {
  const joueurs = []; let n = 1;
  for (const poste of Object.keys(POSTES)) for (let k = 0; k < 2; k++) {
    const t = k === 0 ? 4 : -4, v = () => Math.round(Math.max(20, Math.min(99, niveau + t + (alea() - 0.5) * 16)));
    let nom; do nom = smPioche(alea, NOMS_FICTIFS); while (joueurs.some(j => j.nom === nom));
    joueurs.push({ id: court + n, nom, num: n === 1 ? 1 : n === 2 ? 12 : n + 1, poste, att: v(), def: v(), titulaire: k === 0 });
    n++;
  }
  return { nom, court, niveau, joueurs };
}

const titulaires = eq => eq.joueurs.filter(j => j.titulaire);
const auPoste = (eq, poste) => titulaires(eq).find(j => j.poste === poste);
const moyenne = l => l.reduce((s, x) => s + x, 0) / (l.length || 1);
// Forces collectives sur 100 : attaque et défense des 6 joueurs de champ, gardien à part
function forces(eq) {
  const champ = titulaires(eq).filter(j => j.poste !== 'GB'), gb = auPoste(eq, 'GB');
  return { att: moyenne(champ.map(j => j.att)), def: moyenne(champ.map(j => j.def)), gb: gb ? gb.def : 40 };
}

// Zone où conclut un plan : la dernière action qui en a une
function zonePlan(plan) {
  for (let i = plan.length - 1; i >= 0; i--) { const z = ACTIONS[plan[i].action].zone; if (z) return z; }
  return '9m';
}
const coutPlan = plan => plan.reduce((s, p) => s + ACTIONS[p.action].cout, 0);
function enchainementsCoherents(plan) {
  let n = 0;
  for (let i = 1; i < plan.length; i++) if (ENCHAINEMENTS.some(([a, b]) => a === plan[i - 1].action && b === plan[i].action)) n++;
  return n;
}
// Un plan est valable si chaque action est faite par un joueur dont c'est le poste, 1 à 3 actions
function planValide(plan) {
  return Array.isArray(plan) && plan.length >= 1 && plan.length <= 3 && plan.every(p => ACTIONS[p.action] && ACTIONS[p.action].postes.includes(p.poste));
}

const PLANS_TYPES = [
  [{ poste: 'DC', action: 'passe' }, { poste: 'ARG', action: 'suspension' }],
  [{ poste: 'PIV', action: 'ecran' }, { poste: 'DC', action: 'penetration' }],
  [{ poste: 'DC', action: 'decalage' }, { poste: 'AD', action: 'tir_aile' }],
  [{ poste: 'DC', action: 'passe_dos' }, { poste: 'PIV', action: 'tir_pivot' }],
  [{ poste: 'ARD', action: 'croise' }, { poste: 'ARG', action: 'suspension' }],
  [{ poste: 'PIV', action: 'yago' }, { poste: 'ARD', action: 'tir_appui' }],
  [{ poste: 'DC', action: 'tir_centre' }]
];
// Choix par défaut : 6-0 et un plan type qui tourne d'une séquence à l'autre (l'écran préremplira le plan précédent)
const choixParDefaut = m => ({ systeme: '6-0', agressivite: 'normale', plan: PLANS_TYPES[(m ? m.seq : 0) % PLANS_TYPES.length] });
// L'adversaire choisit au hasard, avec une préférence pour le 6-0 et les plans simples
function choixAdversaire(alea) {
  const s = alea() < 0.4 ? '6-0' : smPioche(alea, Object.keys(SYSTEMES));
  return { systeme: s, agressivite: smPioche(alea, ['calme', 'normale', 'normale', 'agressive']), plan: smPioche(alea, PLANS_TYPES) };
}

function nouveauMatch(dom, ext, graine) {
  return { dom, ext, alea: smAlea(graine), seq: 0, score: [0, 0], sequences: [], evenements: [], stats: {} };
}

// Réussite d'une attaque : base + écart de niveau + plan (zone face au système, enchaînements) + agressivité adverse
function probasAttaque(att, def, choixAtt, choixDef, placee) {
  const fa = forces(att), fd = forces(def), sys = SYSTEMES[choixDef.systeme], ag = AGRESSIVITE[choixDef.agressivite];
  let pertes = BASE.pertes + sys.pertes + ag.pertes - (fa.att - fd.def) * 0.0015;
  let tir = BASE.tir + ag.tir + (fa.att - fd.gb) * 0.004;
  if (placee) {
    const z = zonePlan(choixAtt.plan);
    if (sys.faible.includes(z)) tir += BONUS_ZONE;
    if (sys.fort.includes(z)) tir -= BONUS_ZONE;
    if (!sys.casseEnchainements) tir += enchainementsCoherents(choixAtt.plan) * BONUS_ENCHAINEMENT;
    else tir += 0.03; // l'individuelle casse les enchaînements mais ouvre les duels
  }
  const borne = (x, a, b) => Math.max(a, Math.min(b, x));
  return { pertes: borne(pertes, 0.03, 0.35), tir: borne(tir, 0.2, 0.85) };
}

// Qui conclut : un joueur du poste de la dernière action du plan, sinon un tireur selon la zone
const TIREURS_ZONE = { '9m': ['ARG', 'ARD', 'DC'], aile: ['AG', 'AD'], pivot: ['PIV'], penetration: ['DC', 'ARG', 'ARD'], centre: ['DC'], croise: ['ARG', 'ARD'] };
function tireur(eq, choix, placee, alea) {
  let poste;
  if (placee) { const d = choix.plan[choix.plan.length - 1]; poste = ACTIONS[d.action].zone ? d.poste : smPioche(alea, TIREURS_ZONE[zonePlan(choix.plan)]); }
  else poste = smPioche(alea, ['AG', 'AD', 'DC', 'ARG', 'ARG', 'ARD', 'ARD', 'PIV']); // le reste du jeu : relances, contre-attaques, attaques libres
  return auPoste(eq, poste);
}

function noter(m, j, cle) { const s = m.stats[j.id] || (m.stats[j.id] = { buts: 0, tirs: 0, arrets: 0, pertes: 0 }); s[cle]++; }

// Une possession : perte de balle, ou tir (but, arrêt, poteau, à côté)
function possession(m, iAtt, choix, minute) {
  const eqs = [m.dom, m.ext], att = eqs[iAtt], def = eqs[1 - iAtt], alea = m.alea;
  const placee = alea() < BASE.placee;
  const p = probasAttaque(att, def, choix[iAtt], choix[1 - iAtt], placee);
  let j = tireur(att, choix[iAtt], placee, alea);
  // Match en direct : énergie, dynamique, exclusions, consignes et décisions ajustent la possession
  if (m.ajuster) { j = m.ajuster(p, iAtt, j, placee) || j; p.pertes = Math.max(0.02, Math.min(0.4, p.pertes)); p.tir = Math.max(0.12, Math.min(0.9, p.tir)); }
  if (alea() < p.pertes) { noter(m, j, 'pertes'); m.evenements.push({ min: minute, eq: iAtt, type: 'perte', j: j.id, placee }); return; }
  noter(m, j, 'tirs');
  if (alea() < p.tir) { noter(m, j, 'buts'); m.score[iAtt]++; m.evenements.push({ min: minute, eq: iAtt, type: 'but', j: j.id, placee }); return; }
  const r = alea(), gb = auPoste(def, 'GB');
  const type = r < 0.62 ? 'arret' : r < 0.78 ? 'poteau' : 'hors'; // les tirs ratés : arrêt, poteau ou à côté (gardiens autour de 33 %)
  if (type === 'arret' && gb) noter(m, gb, 'arrets');
  m.evenements.push({ min: minute, eq: iAtt, type, j: j.id, gb: gb && gb.id, placee });
}

// Une séquence de 10 minutes : 8 à 11 possessions par équipe, en alternance
function jouerSequence(m, choixDom, choixExt) {
  if (m.seq >= SEQUENCES) throw new Error('match terminé');
  choixDom = choixDom || choixParDefaut(m); choixExt = choixExt || choixAdversaire(m.alea);
  if (!planValide(choixDom.plan) || !planValide(choixExt.plan)) throw new Error('plan invalide');
  const avant = m.score.slice(), debut = m.seq * MINUTES_SEQ, n = 8 + Math.floor(m.alea() * 4);
  let iAtt = m.seq % 2 === 0 ? 0 : 1; // engagement alterné
  for (let k = 0; k < n * 2; k++) { possession(m, iAtt, [choixDom, choixExt], debut + Math.floor(k * MINUTES_SEQ / (n * 2)) + 1); iAtt = 1 - iAtt; }
  const bilan = { seq: m.seq + 1, buts: [m.score[0] - avant[0], m.score[1] - avant[1]], score: m.score.slice(), choix: [choixDom, choixExt] };
  m.sequences.push(bilan); m.seq++;
  return bilan;
}
const matchFini = m => m.seq >= SEQUENCES;

// Match complet sans joueur humain (tests, robots, matchs des autres équipes)
function simulerMatch(dom, ext, graine, choisirDom) {
  const m = nouveauMatch(dom, ext, graine);
  while (!matchFini(m)) jouerSequence(m, choisirDom ? choisirDom(m) : choixParDefaut(m), null);
  return m;
}
