// La vie du club au fil des semaines et des saisons, sans affichage :
// joueurs vivants (âge, contrat, moral, ambition), blessures, duos et leader, boîte de messages, adversaires avec une histoire,
// causerie, mercato, jeunes de l'école de hand, double carrière gardien-entraîneur, bénévoles et événements, derbys,
// presse et défis, plans d'entraînement et systèmes d'attaque, trophées.

const AMBITIONS = { titulaire: { nom: 'Veut être titulaire', court: 'titulaire' }, temps: { nom: 'Veut du temps de jeu', court: 'temps de jeu' }, plaisir: { nom: 'Joue pour le plaisir', court: 'plaisir' } };
const bonusMoral = j => (j.moral ?? 60) >= 78 ? 2 : (j.moral ?? 60) < 35 ? -3 : 0;
const humeur = m => m >= 78 ? 'au top' : m >= 60 ? 'content' : m >= 45 ? 'mitigé' : m >= 30 ? 'frustré' : 'veut partir';
const bornerMoral = j => { j.moral = Math.max(0, Math.min(100, Math.round(j.moral))); };
const dispo = (p, j) => !j.retraite && !(j.blesse > 0 && !(p.forcer || {})[j.id]);
function moralJ(p, id, n) { const j = joueurParId(p, id); if (j) { j.moral = (j.moral ?? 60) + n; bornerMoral(j); } }
function moralTous(p, n) { for (const j of p.joueurs) { j.moral = (j.moral ?? 60) + n; bornerMoral(j); } }
const noteClub = (p, txt) => { (p.journal = p.journal || []).push({ s: p.saison, j: p.journee, txt }); if (p.journal.length > 40) p.journal.shift(); };

// ---------- T2 : des joueurs vivants ----------
function initVieJoueur(j, alea) {
  const cle = j.prenom + ' ' + j.nom;
  if (j.age == null) j.age = j.moi ? 30 : 20 + Math.abs(bruitNom(cle + 'age', 7)) + (Math.abs(bruitNom(cle + 'a2', 4)));
  if (j.contrat == null) j.contrat = 1 + Math.abs(bruitNom(cle + 'ct', 2));
  if (j.moral == null) j.moral = 62 + bruitNom(cle + 'mo', 6);
  if (!j.ambition) j.ambition = j.moi ? 'plaisir' : ['titulaire', 'temps', 'temps', 'plaisir'][Math.abs(bruitNom(cle + 'amb', 3)) % 4];
  if (j.blesse == null) j.blesse = 0;
  if (!j.carriere) j.carriere = [];
  if (j.titularisations == null) j.titularisations = 0;
}
function initVie(p) {
  for (const j of p.joueurs) initVieJoueur(j);
  p.messages = p.messages || []; p.effets = p.effets || []; p.historique = p.historique || {}; p.duos = p.duos || {};
  p.jeunes = p.jeunes || []; p.promesses = p.promesses || {}; p.forcer = p.forcer || {}; p.trophees = p.trophees || {};
  p.systemes = p.systemes || { vite: 10, placee: 20, aile: 10, pivot: 10, neuf: 10 };
  p.plan = p.plan || { theme: 'collectif', jusqua: 4 };
  p.defis = p.defis || { reussis: 0, liste: [] };
  p.mercato = p.mercato || { fenetre: null, approches: 0, cibles: [] };
  p.club.benevoles = p.club.benevoles || { n: 10, moral: 60 };
  p.club.prochainEvenement = p.club.prochainEvenement ?? 0;
  p.journal = p.journal || [];
  return p;
}
// Vieillir d'une saison : les jeunes progressent encore, après 30 ans le physique s'use
function vieillir(p) {
  const departs = [];
  for (const j of p.joueurs.slice()) {
    j.age++; j.contrat = Math.max(0, j.contrat - 1);
    if (j.age <= 23) j.pot = Math.min(92, j.pot + 1);
    if (j.age >= 31 && !j.moi) { j.phy = Math.max(30, j.phy - 2 - (j.age >= 34 ? 2 : 0)); if (j.age >= 33) { j.att = Math.max(30, j.att - 1); j.def = Math.max(30, j.def - 1); } }
    if (j.moi) continue;
    const frustre = j.moral < 40 || (j.ambition === 'titulaire' && j.titularisations < 8);
    const retraite = j.age >= 35 && bruitNom(j.nom + p.saison, 10) > 2;
    if (retraite) departs.push({ j, raison: `arrête sa carrière à ${j.age} ans` });
    else if (j.contrat === 0 && frustre) departs.push({ j, raison: j.moral < 40 ? 'ne se sent plus bien au club' : 'veut jouer davantage ailleurs' });
    else if (j.contrat === 0) j.contrat = 1 + (j.moral >= 70 ? 1 : 0); // il prolonge
    j.titularisations = 0;
  }
  for (const d of departs) { departLegende(p, d.j, d.raison); p.joueurs = p.joueurs.filter(x => x !== d.j); noteClub(p, `${d.j.prenom} ${d.j.nom} quitte Rioz : il ${d.raison}.`); }
  return departs;
}

// ---------- T13 : blessures, duos, leader ----------
const NOMS_BLESSURES = ['entorse de la cheville', 'élongation à la cuisse', 'doigt retourné', 'genou qui coince', 'épaule douloureuse', 'contracture au mollet'];
function blessureApres(p, j, risque, alea) {
  if (j.blesse > 0 || j.moi) return null;
  const r = risque * (aStaff(p, 'kine') ? 0.55 : 1) * (j.fatigue > 50 ? 1.6 : 1) * ((p.forcer || {})[j.id] ? 3 : 1);
  if (alea() >= r) return null;
  j.blesse = 1 + Math.floor(alea() * (aStaff(p, 'kine') ? 2 : 4)); j.blessure = NOMS_BLESSURES[Math.floor(alea() * NOMS_BLESSURES.length)];
  noteClub(p, `${j.prenom} ${j.nom} se blesse (${j.blessure}) : ${j.blesse} semaine${j.blesse > 1 ? 's' : ''} d’absence.`);
  return j;
}
const cleDuo = (a, b) => [a, b].sort().join('|');
const PAIRES_DUO = [['DC', 'PIV'], ['ARG', 'AG'], ['ARD', 'AD'], ['ARG', 'DC'], ['ARD', 'DC']];
function duosRodes(p) {
  return Object.entries(p.duos).filter(([, n]) => n >= 6).map(([k, n]) => { const [a, b] = k.split('|'); return { a: joueurParId(p, a), b: joueurParId(p, b), n }; }).filter(d => d.a && d.b);
}
function leaderVestiaire(p) {
  return p.joueurs.filter(j => !j.retraite).slice().sort((a, b) => (b.age * 2 + b.moral) - (a.age * 2 + a.moral))[0];
}

// ---------- T12 : adversaires avec une histoire ----------
function buteursAdverses(id) {
  const c = clubDonnees(id); if (!c) return [];
  return c.joueurs.filter(j => !j.gb && j.buts != null).sort((a, b) => b.buts - a.buts).slice(0, 2).map(j => ({ nom: `${j.prenom} ${j.nom}`, buts: j.buts, m: j.m }));
}
const confrontations = (p, id) => (p.historique[id] || []).slice(-4);
function estRevanche(p, id) { const h = confrontations(p, id), d = h[h.length - 1]; return !!d && d.pour < d.contre; }
const RIVAUX = ['gy', 'vesoul', 'vesoul1', 'franois', 'franois1', 'gray', 'lure', 'lure1', 'lure2', 'ognon', 'noidans', 'mamir1', 'mamir2', 'gbdh', 'doubs'];
const estDerby = id => RIVAUX.includes(id);
const CAUSERIES = {
  calme: { nom: 'Calme et méthode', texte: 'On respecte le plan, on joue juste.', effet: 'Moins de pertes de balle en début de match.' },
  feu: { nom: 'Mettre le feu', texte: 'On les prend à la gorge dès la première minute !', effet: 'Gros départ, mais ça s’use plus vite.' },
  revanche: { nom: 'Parler de l’aller', texte: 'Souvenez-vous de ce qu’ils nous ont fait.', effet: 'Énorme si c’est une revanche, à plat sinon.' },
  confiance: { nom: 'Rassurer', texte: 'Je crois en vous, jouez libérés.', effet: 'Le moral remonte, surtout après une défaite.' }
};
function appliquerCauserie(p, d) {
  const c = p.causerie; if (!c) return;
  const rev = estRevanche(p, matchDuWeekend(p).adv), perdu = (p.classement.rioz.forme || []).slice(-1)[0] === 'D';
  if (c === 'calme') d.dyn += 4;
  if (c === 'feu') { d.dyn += 14; for (const j of d.dom.joueurs) j.energie = Math.max(40, j.energie - 6); }
  if (c === 'revanche') d.dyn += rev ? 20 : -6;
  if (c === 'confiance') { d.dyn += perdu ? 10 : 3; moralTous(p, perdu ? 4 : 1); }
  d.causerie = c;
}

// ---------- T9 : presse et défis du gardien ----------
const QUESTIONS_PRESSE = [
  { q: 'L’Est Républicain : « Ce résultat, c’est la tactique ou les joueurs ? »', r: [['Les joueurs, tout le mérite est pour eux', 'tous', 4, 0], ['Le plan de jeu a parfaitement marché', 'rep', 0, 2], ['On a encore beaucoup de travail', 'tous', -2, 1]] },
  { q: 'Radio Fréquence Plus : « Qui a été votre homme du match ? »', r: [['Je cite le meilleur joueur du jour', 'top', 6, 0], ['Tout le collectif, sans exception', 'tous', 2, 0], ['Personne, on doit tous faire mieux', 'tous', -4, 2]] },
  { q: 'Le correspondant local : « La montée, vous y pensez ? »', r: [['Oui, c’est l’objectif, on l’assume', 'rep', -1, 3], ['On prend match après match', 'tous', 1, 0], ['Non, on n’est pas prêts', 'tous', -2, -1]] },
  { q: 'France Bleu : « Un mot pour le public de Rioz ? »', r: [['Merci, vous êtes notre huitième joueur', 'rep', 0, 3], ['Venez encore plus nombreux samedi', 'rep', 0, 2], ['On joue pour nous d’abord', 'tous', 2, -2]] },
  { q: 'Le journal du club : « Comment jugez-vous l’arbitrage ? »', r: [['Rien à dire, c’était correct', 'rep', 0, 1], ['Quelques décisions m’ont étonné', 'tous', 2, -1], ['Je préfère ne pas en parler', 'tous', 0, 0]] }
];
function questionPresse(p, d) {
  const alea = smAlea(p.graine + p.saison * 31 + p.journee * 7), q = QUESTIONS_PRESSE[Math.floor(alea() * QUESTIONS_PRESSE.length)];
  const top = notesMatch(d).filter(n => n.j && !n.j.moi && d.dom.joueurs.includes(n.j)).sort((a, b) => b.note - a.note)[0];
  return { q: q.q, r: q.r.map(x => x[0]), i: QUESTIONS_PRESSE.indexOf(q), top: top ? top.j.id : null };
}
function repondrePresse(p, k) {
  const pr = p.presse; if (!pr || pr.fait) return null;
  const [txt, cible, moral, rep] = QUESTIONS_PRESSE[pr.i].r[k];
  if (cible === 'tous') moralTous(p, moral); if (cible === 'top' && pr.top) { moralJ(p, pr.top, moral); moralTous(p, -1); }
  p.club.reputation = Math.max(0, Math.min(100, p.club.reputation + rep));
  pr.fait = true; pr.choix = k;
  return { txt, moral, rep };
}
const DEFIS = [
  { id: 'arrets10', nom: 'Faire 10 arrêts', test: (s, d) => s.arrets >= 10 },
  { id: 'pct35', nom: 'Finir à 35 % d’arrêts ou plus', test: (s, d) => s.arrets / Math.max(1, s.arrets + s.enc) >= 0.35 },
  { id: 'moins25', nom: 'Encaisser moins de 25 buts', test: (s, d) => s.enc < 25 },
  { id: 'victoire', nom: 'Gagner en étant dans le but', test: (s, d) => d.score[0] > d.score[1] },
  { id: 'arrets14', nom: 'Faire 14 arrêts', test: (s, d) => s.arrets >= 14 }
];
const defiDuMatch = p => DEFIS[(p.saison * 7 + Math.max(0, p.journee) * 3) % DEFIS.length];
function evaluerDefi(p, d) {
  const moi = p.joueurs.find(j => j.moi); if (!moi || moi.retraite) return null;
  const mj = d.dom.joueurs.find(x => x.id === moi.id); if (!mj || !mj.titulaire) return null;
  const s = { arrets: (d.stats[moi.id] || {}).arrets || 0, enc: d.encaisses[moi.id] || 0 }, df = defiDuMatch(p), ok = df.test(s, d);
  if (ok) { p.defis.reussis++; gagnerXpMoi(p, 60); }
  p.defis.liste.push({ s: p.saison, j: p.journee, id: df.id, ok }); if (p.defis.liste.length > 30) p.defis.liste.shift();
  return { nom: df.nom, ok };
}

// ---------- T14 : la double carrière ----------
const moiJoue = p => { const m = p.joueurs.find(j => j.moi); return !!m && !m.retraite && Object.values(p.compo.titulaires).includes(m.id); };
function raccrocher(p) {
  const m = p.joueurs.find(j => j.moi); if (!m || m.retraite) return false;
  if (!p.joueurs.some(j => j.gb && !j.moi && !j.retraite)) return false; // il faut un autre gardien
  m.retraite = true; p.moi.retraite = { saison: p.saison };
  noteClub(p, 'Tu raccroches les gants : désormais, tu entraînes à plein temps.');
  compoParDefaut(p); return true;
}

// ---------- T15 : les jeunes de l'école de hand (noms inventés, seule exception) ----------
const PRENOMS_J = ['Lilian', 'Nolan', 'Théo', 'Maël', 'Enzo', 'Robin', 'Malo', 'Timéo', 'Sacha', 'Noa', 'Évan', 'Lenny', 'Kylian', 'Aubin', 'Esteban', 'Gabin', 'Jules', 'Titouan'];
const NOMS_J = ['Ravier', 'Dornier', 'Grillot', 'Vuillaume', 'Perrot', 'Boillon', 'Faivret', 'Jacquin', 'Courtot', 'Mougin', 'Bresson', 'Girardot', 'Bourquin', 'Clerc', 'Tisserand', 'Monnier'];
function nouveauxJeunes(p) {
  const alea = smAlea(p.graine + p.saison * 4451), n = 1 + niv(p, 'ecole') + (alea() < 0.4 ? 1 : 0), l = [];
  for (let i = 0; i < n; i++) {
    const gb = alea() < 0.15, base = 40 + niv(p, 'ecole') * 3 + Math.floor(alea() * 8), pepite = alea() < 0.18 + niv(p, 'ecole') * 0.08;
    const poste = gb ? 'GB' : POSTES_CHAMP[Math.floor(alea() * POSTES_CHAMP.length)];
    l.push({ id: 'y' + p.saison + i + Math.floor(alea() * 1000), prenom: PRENOMS_J[Math.floor(alea() * PRENOMS_J.length)], nom: NOMS_J[Math.floor(alea() * NOMS_J.length)], age: 16 + Math.floor(alea() * 3),
      poste, gb, att: gb ? 30 : base + Math.floor(alea() * 6), def: base + Math.floor(alea() * 6), pot: Math.min(92, base + 22 + (pepite ? 14 : 0) + Math.floor(alea() * 6)), pepite });
  }
  p.jeunes = p.jeunes.concat(l).slice(-8);
  if (l.some(x => x.pepite)) noteClub(p, `L’école de hand sort une pépite : ${l.find(x => x.pepite).prenom} ${l.find(x => x.pepite).nom}.`);
  return l;
}
function lancerJeune(p, id) {
  const y = p.jeunes.find(x => x.id === id); if (!y || p.joueurs.length >= 16) return false;
  const nums = new Set(p.joueurs.map(j => j.num).concat([...numerosRetires(p)])); let num = 18; while (nums.has(num)) num++;
  const j = nouveauJoueur({ prenom: y.prenom, nom: y.nom, att: y.att, def: y.def, gb: y.gb }, y.id, y.poste, num);
  Object.assign(j, { pot: y.pot, age: y.age, contrat: 3, moral: 75, ambition: 'temps', jeune: true }); initVieJoueur(j);
  p.joueurs.push(j); p.jeunes = p.jeunes.filter(x => x !== y); initHeritage(p).jeunesLances++;
  noteClub(p, `${y.prenom} ${y.nom} (${y.age} ans) monte en équipe première.`);
  return j;
}

// ---------- T3 : le mercato ----------
const fenetreMercato = p => p.journee <= 0 ? 'ete' : (p.journee === 11 || p.journee === 12) ? 'noel' : null;
function attraitClub(p) {
  const c = p.club, i = DIV_ORDRE.indexOf(divisionDe(p)), rang = p.classement.rioz.J ? rangRioz(p) : 6;
  const inst = Object.keys(INSTALLATIONS).reduce((s, k) => s + niv(p, k), 0), staff = Object.keys(STAFF).filter(k => aStaff(p, k)).length;
  const moral = p.joueurs.reduce((s, j) => s + (j.moral ?? 60), 0) / p.joueurs.length;
  return Math.round(28 + 8 * i + c.reputation * 0.4 + inst * 2 + staff * 2 + (7 - rang) * 1.5 + (moral - 60) * 0.15);
}
function ciblesMercato(p) {
  const f = fenetreMercato(p); if (!f) return [];
  const cleF = p.saison + f;
  if (p.mercato.fenetre === cleF && p.mercato.cibles.length) return p.mercato.cibles;
  const i = DIV_ORDRE.indexOf(divisionDe(p)), divs = [DIV_ORDRE[i - 1], DIV_ORDRE[i], DIV_ORDRE[i + 1]].filter(Boolean);
  const pris = new Set(p.joueurs.map(j => j.prenom + ' ' + j.nom)), alea = smAlea(p.graine + p.saison * 613 + (f === 'noel' ? 7 : 0)), pool = [];
  activerMonde(p);
  for (const div of divs) for (const c of clubsDeDivision(div)) if (c.id !== 'rioz') for (const j of joueursClub(c.id)) {
    const nom = j.prenom + ' ' + j.nom; if (pris.has(nom) || (j.m != null && j.m < 3)) continue;
    pool.push({ cle: c.id + ':' + nom, prenom: j.prenom, nom: j.nom, club: c.id, div, gb: !!j.gb, att: j.att || 30, def: j.def, buts: j.buts, m: j.m });
  }
  const cibles = [];
  while (cibles.length < 8 && pool.length) cibles.push(pool.splice(Math.floor(alea() * pool.length), 1)[0]);
  cibles.forEach(c => { c.niveau = Math.round(c.gb ? c.def : (c.att + c.def) / 2); c.exige = c.niveau - 16 + (DIV_ORDRE.indexOf(c.div) - i) * 10; });
  p.mercato = { fenetre: cleF, approches: 0, cibles };
  return cibles;
}
const chanceRecrue = (p, c, promesse) => 1 / (1 + Math.exp(-((attraitClub(p) + (promesse === 'titulaire' ? 8 : promesse === 'rotation' ? 3 : 0)) - c.exige) / 6));
function approcher(p, cle, promesse) {
  const c = (p.mercato.cibles || []).find(x => x.cle === cle);
  if (!c || c.reponse || p.mercato.approches >= 3 || p.joueurs.length >= 16) return null;
  p.mercato.approches++;
  const ok = smAlea(p.graine + p.journee * 3 + p.mercato.approches * 17 + p.saison)() < chanceRecrue(p, c, promesse);
  c.reponse = ok ? 'oui' : 'non';
  if (!ok) return { ok, texte: `${c.prenom} ${c.nom} préfère rester à ${clubDonnees(c.club).ville}.` };
  const besoin = c.gb ? 'GB' : POSTES_CHAMP.slice().sort((a, b) => p.joueurs.filter(j => j.postes.includes(a)).length - p.joueurs.filter(j => j.postes.includes(b)).length)[0];
  const nums = new Set(p.joueurs.map(j => j.num).concat([...numerosRetires(p)])); let num = 2; while (nums.has(num)) num++;
  const j = nouveauJoueur({ prenom: c.prenom, nom: c.nom, att: c.att, def: c.def, gb: c.gb }, 'm' + p.saison + '_' + Math.floor(Math.random() * 1e6), besoin, num);
  initVieJoueur(j); j.moral = 72; j.contrat = 2; j.ambition = promesse === 'titulaire' ? 'titulaire' : 'temps'; j.recrue = { saison: p.saison, club: c.club };
  j.carriere.push({ saison: p.saison - 1, club: clubDonnees(c.club).court, div: c.div, m: c.m || 0, buts: c.buts || 0, arrets: 0, note: null });
  if (promesse !== 'aucune') p.promesses[j.id] = { type: promesse, depuis: Math.max(1, p.journee) };
  p.joueurs.push(j); transfererJoueur(p, { prenom: c.prenom, nom: c.nom }, c.club, null); activerMonde(p); // il quitte vraiment son club
  noteClub(p, `${c.prenom} ${c.nom} signe à Rioz (venu de ${clubDonnees(c.club).ville}).`);
  return { ok, texte: `${c.prenom} ${c.nom} signe à Rioz !`, j };
}
function libererJoueur(p, id) {
  const j = joueurParId(p, id); if (!j || j.moi || p.joueurs.length <= 11) return false;
  p.joueurs = p.joueurs.filter(x => x !== j); delete p.promesses[id];
  for (const k in p.compo.titulaires) if (p.compo.titulaires[k] === id) delete p.compo.titulaires[k];
  compoParDefaut(p); noteClub(p, `${j.prenom} ${j.nom} quitte le club d’un commun accord.`); moralTous(p, -1);
  return true;
}

// ---------- T8 : bénévoles, événements, derbys ----------
const EVENEMENTS_CLUB = {
  loto: { nom: 'Grand loto', cout: 150, recette: [350, 900], rep: 1, benev: -6, texte: 'Salle des fêtes pleine, cartons et quines.' },
  tournoi: { nom: 'Tournoi des jeunes', cout: 300, recette: [250, 650], rep: 4, benev: -10, licencies: 4, texte: 'Les écoles de hand de la région à Rioz.' },
  choucroute: { nom: 'Soirée choucroute', cout: 400, recette: [500, 1400], rep: 2, benev: -14, texte: 'La soirée que tout le village attend.' },
  vide: { nom: 'Vide-grenier', cout: 80, recette: [200, 500], rep: 1, benev: -5, texte: 'Les stands sur le parking du gymnase.' }
};
// Chaque événement se prépare avec un choix, puis se raconte : du monde, une caisse, des anecdotes, un bilan
const OPTIONS_EVENEMENT = {
  loto: [{ id: 'modeste', nom: 'Lots modestes', detail: 'Paniers garnis et bons d’achat des commerçants.', cout: 0, monde: 1, panier: 1 },
    { id: 'tele', nom: 'Un gros lot : une télé', detail: 'Ça attire du monde de tout le canton, mais il faut l’acheter.', cout: 250, monde: 1.45, panier: 1.05 }],
  tournoi: [{ id: 'huit', nom: '8 équipes', detail: 'Une matinée tranquille, les parents restent pour la buvette.', cout: 0, monde: 1, panier: 1 },
    { id: 'seize', nom: '16 équipes', detail: 'La journée entière, deux terrains. Plus de monde, plus de bras.', cout: 150, monde: 1.7, panier: 1, benev: -6 }],
  choucroute: [{ id: 'quinze', nom: 'Repas à 15 €', detail: 'Prix doux : la salle sera pleine.', cout: 0, monde: 1.2, panier: 0.85 },
    { id: 'vingt', nom: 'Repas à 20 € avec orchestre', detail: 'Plus cher, moins de monde, mais ça danse jusqu’à 2 h.', cout: 120, monde: 0.85, panier: 1.45 }],
  vide: [{ id: 'trente', nom: '30 emplacements', detail: 'Le parking du gymnase suffit.', cout: 0, monde: 1, panier: 1 },
    { id: 'soixante', nom: '60 emplacements', detail: 'On déborde sur la place : il faut des barrières et plus de bénévoles.', cout: 40, monde: 1.6, panier: 1, benev: -4 }]
};
const MONDE_EVENEMENT = { loto: 160, tournoi: 140, choucroute: 180, vide: 260 }; // fréquentation d'une édition normale
const ANECDOTES_EV = {
  loto: ['Le carton plein tombe au 37e numéro : une mamie de Cirey crie si fort que la salle applaudit.', '{j} tient le micro et annonce les numéros avec l’accent du coin. Succès total.', 'Le boulier se coince au milieu d’une partie. Dix minutes de pause, la buvette en profite.', 'Un enfant gagne le panier garni et le partage avec toute sa table.', '{j} vend les cartons à l’entrée et fait des prix aux habitués.'],
  tournoi: ['Les moins de 11 ans de Rioz battent Vesoul en finale. Les parents sont debout.', '{j} arbitre les plus petits avec une patience d’ange.', 'Un orage éclate à midi : tout le monde se serre dans la salle, ambiance garantie.', 'Les crêpes de la buvette sont en rupture à 15 h.', '{j} signe des autographes aux gamins. Il fait semblant de ne pas aimer ça.'],
  choucroute: ['Le chef sort la choucroute à 20 h 30 pile. Silence religieux dans la salle.', '{j} et {k} font le service en tablier. Les pourboires partent dans la caisse du club.', 'Le maire fait un discours un peu long. On le pardonne, il a payé sa tournée.', 'À minuit, la piste de danse est pleine. Le DJ improvisé, c’est {j}.', 'Il ne reste plus une saucisse à 22 h. Record battu.'],
  vide: ['Les premiers exposants arrivent à 5 h du matin, café offert.', '{j} vend ses vieux maillots dédicacés. Ils partent en une heure.', 'Un collectionneur repart avec une caisse de vieux ballons du club.', 'La buvette écoule 300 cafés avant midi.', 'Une averse à 14 h vide le parking, mais la matinée était bonne.']
};
const ANECDOTES_REPAS = ['Le trésorier fait le bilan de la saison entre la poire et le fromage. Tout le monde rit quand il parle de la buvette.', 'La responsable de la buvette reçoit une ovation : elle n’a pas raté un match depuis dix ans.', '{j} est venu servir les bénévoles. Ils n’en reviennent pas.', 'On ressort les photos des vieilles saisons. Il y a des coupes de cheveux mémorables.', 'Les anciens racontent la montée d’il y a vingt ans, pour la centième fois.'];
function remplirAnecdote(t, p, alea) {
  const l = p.joueurs.filter(j => !j.retraite); const a = l[Math.floor(alea() * l.length)], b = l[Math.floor(alea() * l.length)];
  return t.replace('{j}', a ? `${a.prenom} ${a.nom}` : 'Un joueur').replace('{k}', b && b !== a ? `${b.prenom} ${b.nom}` : 'un coéquipier');
}
const evenementPossible = (p, k, opt) => { const e = EVENEMENTS_CLUB[k], o = (OPTIONS_EVENEMENT[k] || [])[opt || 0] || {}; return !!e && p.journee >= p.club.prochainEvenement && p.club.budget >= e.cout + (o.cout || 0); };
function organiserEvenement(p, k, opt = 0) {
  const e = EVENEMENTS_CLUB[k], c = p.club, o = (OPTIONS_EVENEMENT[k] || [])[opt] || { cout: 0, monde: 1, panier: 1 };
  if (!evenementPossible(p, k, opt)) return null;
  const b = c.benevoles, alea = smAlea(p.graine + p.journee * 53 + p.saison), moralAvant = b.moral;
  const reussite = Math.max(0.3, Math.min(1.2, (b.moral / 70) * (b.n / 10)));
  const monde = Math.round(MONDE_EVENEMENT[k] * o.monde * (0.75 + 0.5 * alea()) * (0.6 + 0.4 * reussite) * (1 + c.reputation / 200));
  const brut = (e.recette[0] + (e.recette[1] - e.recette[0]) * alea()) * reussite * o.monde * o.panier;
  const parts = { loto: [['Cartons vendus', 0.55], ['Buvette', 0.3], ['Tombola', 0.15]], tournoi: [['Inscriptions des équipes', 0.4], ['Buvette et crêpes', 0.6]], choucroute: [['Repas', 0.75], ['Bar', 0.25]], vide: [['Emplacements', 0.45], ['Buvette', 0.55]] }[k];
  const recettes = parts.map(([libelle, f]) => ({ libelle, montant: Math.round(brut * f / 10) * 10 })), recette = recettes.reduce((s, x) => s + x.montant, 0);
  const depenses = [{ libelle: { loto: 'Lots et cartons', tournoi: 'Goûters, médailles, arbitres', choucroute: 'Choucroute et boissons', vide: 'Barrières et affiches' }[k], montant: e.cout }];
  if (o.cout) depenses.push({ libelle: o.nom, montant: o.cout });
  const cout = depenses.reduce((s, x) => s + x.montant, 0), net = recette - cout;
  const fatigue = e.benev + (o.benev || 0);
  c.budget += net; c.reputation = Math.min(100, c.reputation + e.rep); b.moral = Math.max(10, b.moral + fatigue); if (e.licencies) c.licencies += e.licencies;
  c.prochainEvenement = p.journee + 4; c.semaine.push({ libelle: e.nom, montant: net });
  const pool = ANECDOTES_EV[k].slice(), anecdotes = [];
  while (anecdotes.length < 3 && pool.length) anecdotes.push(remplirAnecdote(pool.splice(Math.floor(alea() * pool.length), 1)[0], p, alea));
  const niveau = reussite >= 1 && monde >= MONDE_EVENEMENT[k] * o.monde ? 'carton' : reussite < 0.6 ? 'difficile' : 'correct';
  noteClub(p, `${e.nom} : ${monde} personnes, ${recette} € de recette (${net >= 0 ? '+' : ''}${net} € net).`);
  return c.dernierEvenement = { type: k, nom: e.nom, option: o.nom, monde, recettes, depenses, recette, net, rep: e.rep, licencies: e.licencies || 0, benevoles: { n: b.n, avant: moralAvant, apres: b.moral }, anecdotes, niveau };
}
function remercierBenevoles(p) {
  const c = p.club; if (c.budget < 120) return false;
  const avant = c.benevoles.moral, alea = smAlea(p.graine + p.journee * 17 + p.saison);
  c.budget -= 120; c.benevoles.moral = Math.min(100, c.benevoles.moral + 15); c.semaine.push({ libelle: 'Repas des bénévoles', montant: -120 });
  const pool = ANECDOTES_REPAS.slice(), anecdotes = [];
  while (anecdotes.length < 2) anecdotes.push(remplirAnecdote(pool.splice(Math.floor(alea() * pool.length), 1)[0], p, alea));
  // De bonne humeur, un bénévole en ramène parfois un autre
  let nouveau = false; if (c.benevoles.moral >= 85 && alea() < 0.35) { c.benevoles.n++; nouveau = true; }
  return { type: 'repas', nom: 'Repas des bénévoles', monde: c.benevoles.n, depenses: [{ libelle: 'Repas au restaurant du village', montant: 120 }], recettes: [], recette: 0, net: -120, benevoles: { n: c.benevoles.n, avant, apres: c.benevoles.moral }, anecdotes, nouveau };
}

// ---------- T4 et T5 : plans d'entraînement et systèmes d'attaque ----------
const PLANS = {
  collectif: { nom: 'Le collectif', seances: ['tactique', 'contre', 'defense', 'recup', 'gardien'], bonus: ['att', 'def'] },
  attaque: { nom: 'L’attaque', seances: ['tir', 'tactique', 'contre', 'recup', 'septm'], bonus: ['att'] },
  defense: { nom: 'La défense', seances: ['defense', 'gardien', 'tactique', 'recup', 'septm'], bonus: ['def'] },
  physique: { nom: 'Le physique', seances: ['physique', 'defense', 'tir', 'recup', 'gardien'], bonus: ['phy'] }
};
const SYSTEMES_ATT = { placee: 'Attaque placée', vite: 'Jeu rapide', aile: 'Jeu vers les ailes', pivot: 'Jeu au pivot', neuf: 'Tirs de loin' };
function choisirPlan(p, theme) { if (!PLANS[theme]) return false; p.plan = { theme, jusqua: Math.max(1, p.journee) + 4 }; noteClub(p, `Nouveau plan de 4 semaines : ${PLANS[theme].nom.toLowerCase()}.`); return true; }
const planEchu = p => !p.plan || p.journee >= p.plan.jusqua;
function installerSysteme(p, k, score) {
  if (!SYSTEMES_ATT[k]) return 0;
  const gain = Math.round(6 + 12 * score + (aStaff(p, 'adjoint') ? 3 : 0)); p.systemes[k] = Math.min(100, p.systemes[k] + gain);
  for (const x in p.systemes) if (x !== k) p.systemes[x] = Math.max(0, p.systemes[x] - 1); // ce qu'on ne répète pas s'oublie un peu
  return gain;
}

// ---------- T11 : la boîte de messages ----------
// Chaque message : un titre, un texte et 2 ou 3 choix. Les effets se lisent au moment du choix ou quelques semaines plus tard.
const pickJ = (p, alea, filtre) => { const l = p.joueurs.filter(j => !j.moi && !j.retraite && (!filtre || filtre(j))); return l.length ? l[Math.floor(alea() * l.length)] : null; };
const nomJp = j => `${j.prenom} ${j.nom}`;
const MESSAGES = {
  blesse_veut_jouer: { cond: p => p.joueurs.some(j => j.blesse > 0), gen: (p, a) => { const j = pickJ(p, a, x => x.blesse > 0); return { j: j.id, titre: `${nomJp(j)} veut jouer samedi`, texte: `Il a encore mal (${j.blessure}) mais jure qu’il peut tenir.`, choix: ['Il joue, avec le risque', 'Il se soigne, point'] }; },
    f: [(p, d) => { p.forcer[d.j] = true; moralJ(p, d.j, 6); return 'Il est dans le groupe. Le kiné croise les doigts.'; }, (p, d) => { moralJ(p, d.j, -4); return 'Il râle, mais il se soigne.'; }] },
  temps_de_jeu: { cond: p => p.joueurs.some(j => j.ambition !== 'plaisir' && j.moral < 55), gen: (p, a) => { const j = pickJ(p, a, x => x.ambition !== 'plaisir' && x.moral < 55); return { j: j.id, titre: `${nomJp(j)} demande à te voir`, texte: 'Il trouve qu’il ne joue pas assez et le fait savoir dans le vestiaire.', choix: ['Lui promettre une place de titulaire', 'Lui expliquer tes choix', 'Le recadrer devant le groupe'] }; },
    f: [(p, d) => { p.promesses[d.j] = { type: 'titulaire', depuis: Math.max(1, p.journee) }; moralJ(p, d.j, 15); return 'Promesse faite : il attend de voir sur la feuille de match.'; }, (p, d) => { moralJ(p, d.j, 4); return 'Il comprend, sans être convaincu.'; }, (p, d) => { moralJ(p, d.j, -12); moralTous(p, 1); return 'Le message passe pour le groupe, lui encaisse mal.'; }] },
  mairie_creneau: { cond: p => true, gen: () => ({ titre: 'La mairie propose un créneau en plus', texte: 'Le gymnase est libre le mercredi soir, contre un coup de main pour la fête du village.', choix: ['Accepter (les joueurs aideront)', 'Refuser poliment'] }),
    f: [(p) => { p.effets.push({ quand: p.journee + 2, type: 'fete_village' }); moralTous(p, -1); return 'Créneau obtenu : séances plus efficaces. Rendez-vous à la fête dans deux semaines.'; }, () => 'La mairie note ton refus.'] },
  benevole_craque: { cond: p => p.club.benevoles.moral < 55, gen: () => ({ titre: 'Un bénévole est à bout', texte: 'Gérard, à la buvette depuis 20 ans, dit qu’on le laisse tout faire seul.', choix: ['Organiser un repas des bénévoles (120 €)', 'Lui trouver de l’aide parmi les parents', 'Laisser passer'] }),
    f: [(p) => { remercierBenevoles(p); return 'Repas réussi, l’équipe de bénévoles repart motivée.'; }, (p) => { p.club.benevoles.n++; p.club.benevoles.moral += 6; return 'Deux parents rejoignent la buvette.'; }, (p) => { p.club.benevoles.moral -= 10; p.club.benevoles.n = Math.max(4, p.club.benevoles.n - 1); return 'Gérard prend du recul. La buvette tournera moins bien.'; }] },
  sponsor_maillot: { cond: p => p.club.reputation >= 25, gen: (p, a) => { const m = Math.round((150 + p.club.reputation * 6) / 10) * 10; return { m, titre: 'Un sponsor veut le devant du maillot', texte: `Le Garage des Monts propose ${m} € pour son logo en gros sur le maillot.`, choix: ['Accepter', 'Refuser : le maillot, c’est sacré'] }; },
    f: [(p, d) => { p.club.budget += d.m; p.club.semaine.push({ libelle: 'Sponsor maillot', montant: d.m }); moralTous(p, -1); return `+${d.m} €. Certains anciens grincent des dents.`; }, (p) => { p.club.reputation += 1; moralTous(p, 1); return 'Les anciens apprécient.'; }] },
  joueur_fatigue: { cond: p => p.joueurs.some(j => j.fatigue > 45), gen: (p, a) => { const j = pickJ(p, a, x => x.fatigue > 45); return { j: j.id, titre: `${nomJp(j)} est cuit`, texte: 'Il enchaîne travail et entraînements, il demande une semaine off.', choix: ['Accordé', 'Refusé, on a besoin de lui'] }; },
    f: [(p, d) => { const j = joueurParId(p, d.j); j.fatigue = Math.max(0, j.fatigue - 30); j.blesse = Math.max(j.blesse, 1); j.blessure = 'semaine de repos'; moralJ(p, d.j, 5); return 'Il souffle une semaine et revient frais.'; }, (p, d) => { moralJ(p, d.j, -6); return 'Il serre les dents. Gare à la blessure.'; }] },
  journaliste: { cond: p => p.journee >= 2, gen: () => ({ titre: 'L’Est Républicain veut un portrait du club', texte: 'Un journaliste propose de suivre une séance et d’interviewer l’équipe.', choix: ['Ouvrir les portes', 'Plutôt une interview rapide'] }),
    f: [(p) => { p.club.reputation += 3; p.effets.push({ quand: p.journee + 1, type: 'article' }); return 'L’article sortira la semaine prochaine.'; }, (p) => { p.club.reputation += 1; return 'Un petit encadré dans le journal.'; }] },
  conflit_vestiaire: { cond: p => p.joueurs.length >= 12, gen: (p, a) => { const x = pickJ(p, a), y = pickJ(p, a, j => j !== x); return { x: x.id, y: y.id, titre: 'Ça chauffe dans le vestiaire', texte: `${nomJp(x)} et ${nomJp(y)} se sont accrochés à la fin de l’entraînement.`, choix: ['Réunir les deux et crever l’abcès', 'Sanctionner les deux', 'Laisser le capitaine gérer'] }; },
    f: [(p, d) => { moralJ(p, d.x, 3); moralJ(p, d.y, 3); return 'La discussion a fait du bien.'; }, (p, d) => { moralJ(p, d.x, -8); moralJ(p, d.y, -8); moralTous(p, 1); return 'Le cadre est posé, mais ils t’en veulent.'; }, (p, d) => { const l = leaderVestiaire(p); if (l && l.moral >= 60) { moralJ(p, d.x, 2); moralJ(p, d.y, 2); return `${nomJp(l)} recolle les morceaux.`; } moralTous(p, -2); return 'Le capitaine n’arrive pas à calmer les choses.'; }] },
  ancien_revient: { cond: p => p.saison >= 1, gen: () => ({ titre: 'Un ancien veut rendre service', texte: 'Un ancien joueur du club propose de prendre les gardiens une fois par semaine.', choix: ['Volontiers', 'Pas besoin'] }),
    f: [(p) => { gagnerXpMoi(p, 40); p.joueurs.filter(j => j.gb && !j.moi).forEach(j => gagnerXp(j, 'def', 40)); return 'Les gardiens apprécient ses conseils.'; }, () => 'Il reviendra peut-être plus tard.'] },
  materiel: { cond: p => true, gen: () => ({ titre: 'Les ballons sont usés', texte: 'Il faudrait racheter un lot de ballons et des chasubles.', choix: ['Acheter le lot (180 €)', 'Faire durer encore'] }),
    f: [(p) => { p.club.budget -= 180; p.club.semaine.push({ libelle: 'Ballons et chasubles', montant: -180 }); moralTous(p, 2); return 'Du matériel neuf, ça motive.'; }, (p) => { moralTous(p, -1); return 'Les ballons glissent un peu plus chaque semaine.'; }] },
  covoiturage: { cond: p => true, gen: () => ({ titre: 'Le déplacement s’annonce compliqué', texte: 'Trois voitures en moins pour le prochain match à l’extérieur.', choix: ['Louer un minibus (90 €)', 'Demander aux parents'] }),
    f: [(p) => { p.club.budget -= 90; p.club.semaine.push({ libelle: 'Location du minibus', montant: -90 }); moralTous(p, 2); return 'Ambiance de colo dans le minibus.'; }, (p) => { p.club.benevoles.moral -= 3; return 'Ça s’arrange, de justesse.'; }] },
  jeune_talent: { cond: p => p.jeunes.length > 0, gen: (p, a) => { const y = p.jeunes[Math.floor(a() * p.jeunes.length)]; return { y: y.id, titre: `On parle de ${y.prenom} ${y.nom}`, texte: `Le coach des moins de 18 ans dit que ${y.prenom} est prêt à s’entraîner avec les grands.`, choix: ['Le faire venir aux séances', 'Il doit encore grandir'] }; },
    f: [(p, d) => { const y = p.jeunes.find(x => x.id === d.y); if (y) { y.att += 2; y.def += 2; } return 'Il progresse vite au contact du groupe.'; }, () => 'Il reste avec les jeunes.'] },
  arbitre: { cond: p => p.journee >= 3, gen: () => ({ titre: 'La ligue cherche des arbitres', texte: 'Chaque club doit fournir des arbitres, sinon pénalité financière.', choix: ['Former un joueur (il s’absentera parfois)', 'Payer la pénalité (200 €)'] }),
    f: [(p) => { moralTous(p, -1); p.club.reputation += 1; return 'Un joueur suivra la formation.'; }, (p) => { p.club.budget -= 200; p.club.semaine.push({ libelle: 'Pénalité arbitrage', montant: -200 }); return 'Pénalité payée.'; }] },
  supporters: { cond: p => p.club.reputation >= 30, gen: () => ({ titre: 'Des supporters veulent créer un groupe', texte: 'Ils demandent un coin de tribune et de quoi faire des banderoles.', choix: ['Les aider (100 €)', 'Les laisser s’organiser seuls'] }),
    f: [(p) => { p.club.budget -= 100; p.club.supporters = true; p.club.reputation += 2; return 'Les Riolais Ultras sont nés. La salle va pousser.'; }, () => 'Ils viendront quand même.'] },
  promesse_rappel: { cond: p => Object.keys(p.promesses).some(id => { const j = joueurParId(p, id); return j && !Object.values(p.compo.titulaires).includes(id); }), gen: (p, a) => { const id = Object.keys(p.promesses).find(i => joueurParId(p, i) && !Object.values(p.compo.titulaires).includes(i)), j = joueurParId(p, id); return { j: id, titre: `${nomJp(j)} te rappelle ta promesse`, texte: 'Tu lui avais promis une place. Il attend toujours.', choix: ['Le titulariser samedi', 'Lui demander encore du temps'] }; },
    f: [(p, d) => { const j = joueurParId(p, d.j); const poste = j.postes.find(x => x !== 'GB') || j.poste; changerTitulaire(p, poste, j.id); moralJ(p, d.j, 6); return 'Il sera titulaire samedi.'; }, (p, d) => { moralJ(p, d.j, -10); return 'Il perd patience.'; }] },
  stage: { cond: p => p.journee >= 1 && p.journee <= 18, gen: () => ({ titre: 'Un stage pendant les vacances ?', texte: 'Un club de Haute-Saône propose un week-end de stage commun.', choix: ['Y aller (250 €)', 'Pas cette année'] }),
    f: [(p) => { p.club.budget -= 250; p.club.semaine.push({ libelle: 'Stage commun', montant: -250 }); p.joueurs.filter(j => !j.gb).forEach(j => { gagnerXp(j, 'att', 30); gagnerXp(j, 'def', 30); }); moralTous(p, 3); return 'Deux jours intenses : tout le monde progresse.'; }, () => 'On reste à Rioz.'] },
  facebook: { cond: p => true, gen: () => ({ titre: 'La page du club fait un flop', texte: 'Personne ne s’occupe des réseaux sociaux du club.', choix: ['Confier la page à un parent motivé', 'Tant pis'] }),
    f: [(p) => { p.club.reputation += 2; p.club.benevoles.n++; return 'Les résumés de match sont partagés partout.'; }, () => 'La page reste muette.'] },
  equipementier: { cond: p => p.club.reputation >= 35, gen: () => ({ titre: 'Un équipementier propose un partenariat', texte: 'Maillots et shorts offerts contre l’exclusivité pendant 3 saisons.', choix: ['Signer', 'Garder notre fournisseur'] }),
    f: [(p) => { p.club.budget += 300; p.club.semaine.push({ libelle: 'Partenariat équipementier', montant: 300 }); moralTous(p, 2); return 'Nouvelle tenue, nouvelle allure.'; }, () => 'On garde nos habitudes.'] },
  blessure_travail: { cond: p => true, gen: (p, a) => { const j = pickJ(p, a, x => !x.gb); return j ? { j: j.id, titre: `${nomJp(j)} est d’astreinte samedi`, texte: 'Son patron lui demande d’être d’astreinte le jour du match.', choix: ['Lui demander de s’arranger', 'Le laisser travailler'] } : null; },
    f: [(p, d) => { moralJ(p, d.j, -5); return 'Il échange avec un collègue, de mauvaise grâce.'; }, (p, d) => { const j = joueurParId(p, d.j); j.blesse = Math.max(j.blesse, 1); j.blessure = 'absent (travail)'; moralJ(p, d.j, 4); return 'Il manquera le match.'; }] },
  capitanat: { cond: p => p.saison >= 1 && p.journee <= 2, gen: (p) => { const l = leaderVestiaire(p); return { j: l.id, titre: 'Qui sera capitaine ?', texte: `Le groupe pense à ${nomJp(l)}, le plus écouté du vestiaire.`, choix: [`Nommer ${l.prenom}`, 'Garder le brassard pour toi'] }; },
    f: [(p, d) => { p.capitaine = d.j; moralJ(p, d.j, 8); moralTous(p, 2); return 'Le brassard est entre de bonnes mains.'; }, (p) => { p.capitaine = 'moi'; moralTous(p, -1); return 'Tu restes le patron sur le terrain.'; }] },
  parents_jeunes: { cond: p => niv(p, 'ecole') >= 1, gen: () => ({ titre: 'Les parents de l’école de hand', texte: 'Ils demandent que des joueurs de l’équipe première encadrent une séance des petits.', choix: ['Oui, tous les mercredis du mois', 'Une fois, pour voir'] }),
    f: [(p) => { p.club.licencies += 5; p.club.reputation += 2; p.joueurs.forEach(j => { j.fatigue = Math.min(90, j.fatigue + 5); }); return 'Les petits sont ravis, les grands un peu fatigués.'; }, (p) => { p.club.licencies += 2; return 'Une belle après-midi.'; }] },
  dopage: { cond: p => p.journee >= 4, gen: () => ({ titre: 'Contrôle de licences', texte: 'La ligue vérifie les certificats médicaux : deux sont périmés.', choix: ['Régulariser tout de suite (60 €)', 'On verra au prochain contrôle'] }),
    f: [(p) => { p.club.budget -= 60; return 'Tout est en règle.'; }, (p) => { p.effets.push({ quand: p.journee + 3, type: 'amende' }); return 'Tu prends un risque.'; }] },
  derby_ambiance: { cond: p => { const m = matchDuWeekend(p); return m && estDerby(m.adv); }, gen: (p) => ({ titre: 'Semaine de derby !', texte: `Tout le village parle du match contre ${clubPoule(matchDuWeekend(p).adv).ville}.`, choix: ['Faire monter la pression', 'Garder le calme'] }),
    f: [(p) => { moralTous(p, 3); p.causerie = 'feu'; return 'Le groupe est remonté comme jamais.'; }, (p) => { p.causerie = 'calme'; return 'On reste concentrés sur le jeu.'; }] },
  recrue_spontanee: { cond: p => !!fenetreMercato(p), gen: () => ({ titre: 'Un joueur appelle le club', texte: 'Un arrière qui déménage dans la région cherche un club. Il a joué en Excellence.', choix: ['L’inviter à un essai', 'Effectif complet'] }),
    f: [(p) => { if (p.joueurs.length >= 16) return 'Pas de place : effectif complet.'; const j = nouveauJoueur({ prenom: 'Bastien', nom: 'Faivre-Roy', att: 60 + DIV_ORDRE.indexOf(divisionDe(p)) * 4, def: 57 }, 'sp' + p.saison, 'ARD', 21); initVieJoueur(j); j.moral = 74; p.joueurs.push(j); return 'Essai concluant : il signe.'; }, () => 'Il ira voir ailleurs.'] },
  medecin: { cond: p => p.joueurs.filter(j => j.blesse > 0).length >= 2, gen: () => ({ titre: 'Un médecin du sport propose ses services', texte: 'Il peut suivre les blessés en priorité, contre une petite convention.', choix: ['Signer la convention (150 €)', 'Le kiné suffira'] }),
    f: [(p) => { p.club.budget -= 150; p.joueurs.forEach(j => { if (j.blesse > 1) j.blesse--; }); return 'Les blessés gagnent une semaine.'; }, () => 'On fait sans.'] },
  tenue_anniversaire: { cond: p => p.saison >= 2, gen: () => ({ titre: 'Le club fête un anniversaire', texte: 'Le bureau propose un maillot collector pour l’occasion.', choix: ['Commander le maillot (200 €, revendu ensuite)', 'Pas cette fois'] }),
    f: [(p) => { p.effets.push({ quand: p.journee + 2, type: 'collector' }); p.club.budget -= 200; return 'Le maillot arrive dans deux semaines.'; }, () => 'Une autre année.'] },
  terrain_sale: { cond: p => true, gen: () => ({ titre: 'Le parquet glisse', texte: 'La résine du gymnase est à refaire, des joueurs ont glissé.', choix: ['Payer un nettoyage (80 €)', 'Faire avec'] }),
    f: [(p) => { p.club.budget -= 80; return 'Le parquet accroche de nouveau.'; }, (p) => { p.effets.push({ quand: p.journee + 1, type: 'glissade' }); return 'Tu croises les doigts.'; }] },
  sondage: { cond: p => p.journee >= 5, gen: () => ({ titre: 'Le bureau fait un point', texte: 'Le président veut savoir comment tu vois la suite de la saison.', choix: ['Viser plus haut que l’objectif', 'Tenir l’objectif', 'Prévenir que ce sera dur'] }),
    f: [(p) => { p.club.confiance += 6; p.effets.push({ quand: NB_JOURNEES, type: 'pari' }); return 'Le bureau est emballé. Il faudra tenir parole.'; }, (p) => { p.club.confiance += 2; return 'Le bureau te fait confiance.'; }, (p) => { p.club.confiance -= 3; p.club.objectif.rang = Math.min(12, p.club.objectif.rang + 1); return 'L’objectif est revu à la baisse.'; }] },
  boulot_coach: { cond: p => p.journee >= 6, gen: () => ({ titre: 'Ton boulot déborde', texte: 'Grosse semaine au travail : tu auras moins de temps pour préparer samedi.', choix: ['Confier la séance à un joueur', 'Rester tard au gymnase'] }),
    f: [(p) => { const l = leaderVestiaire(p); if (l) moralJ(p, l.id, 6); return 'Le groupe apprécie qu’on lui fasse confiance.'; }, (p) => { const m = p.joueurs.find(j => j.moi); if (m) m.fatigue = Math.min(90, m.fatigue + 15); return 'Tu es fatigué, mais la séance a eu lieu.'; }] },
  public_mecontent: { cond: p => (p.classement.rioz.forme || []).slice(-3).filter(f => f === 'D').length >= 2, gen: () => ({ titre: 'Le public gronde', texte: 'Après les défaites, des supporters râlent à la buvette.', choix: ['Organiser une rencontre avec eux', 'Laisser les résultats parler'] }),
    f: [(p) => { p.club.reputation += 1; moralTous(p, 2); return 'La discussion apaise tout le monde.'; }, (p) => { p.club.reputation -= 1; return 'Il faudra gagner vite.'; }] },
  serie_victoires: { cond: p => (p.classement.rioz.forme || []).slice(-3).filter(f => f === 'V').length >= 3, gen: () => ({ titre: 'Le village s’enflamme', texte: 'Trois victoires de suite : le bar Le Sept veut organiser une soirée.', choix: ['Toute l’équipe y va', 'Pas avant la fin de saison'] }),
    f: [(p) => { moralTous(p, 4); p.joueurs.forEach(j => { j.fatigue = Math.min(90, j.fatigue + 8); }); return 'Belle soirée, quelques têtes lourdes à l’entraînement.'; }, (p) => { moralTous(p, -1); return 'Le groupe reste concentré.'; }] }
};
const SUITES = {
  fete_village: p => { p.club.reputation += 3; p.club.licencies += 2; return 'La fête du village a été un succès : le club est bien vu à la mairie.'; },
  article: p => { p.club.reputation += 2; return 'L’article sur le club est sorti : on en parle au marché.'; },
  amende: p => { p.club.budget -= 150; p.club.semaine.push({ libelle: 'Amende : certificats médicaux', montant: -150 }); return 'Contrôle surprise : 150 € d’amende pour les certificats.'; },
  collector: p => { p.club.budget += 450; p.club.semaine.push({ libelle: 'Ventes du maillot collector', montant: 450 }); p.club.reputation += 2; return 'Le maillot collector s’arrache : 450 € de ventes.'; },
  glissade: p => { const j = pickJ(p, smAlea(p.graine + p.journee), x => !x.gb && x.blesse === 0); if (j) { j.blesse = 2; j.blessure = 'glissade sur le parquet'; return `${nomJp(j)} a glissé sur le parquet : 2 semaines d’arrêt.`; } return 'Le parquet a tenu.'; },
  pari: p => { if (rangRioz(p) <= p.club.objectif.rang - 1) { p.club.confiance += 8; return 'Pari tenu : le bureau t’adore.'; } p.club.confiance -= 10; return 'Tu avais promis plus : le bureau est déçu.'; }
};
function genererMessages(p) {
  const alea = smAlea(p.graine + p.saison * 2003 + p.journee * 97), vus = new Set((p.messagesVus || []).filter(x => x.s === p.saison).map(x => x.id));
  const l = messagesHistoires(p, alea);
  const ok = Object.keys(MESSAGES).filter(k => !vus.has(k) && MESSAGES[k].cond(p)), n = Math.max(l.length, (p.journee <= 0 ? 1 : 2 + (alea() < 0.35 ? 1 : 0)));
  while (l.length < n && ok.length) {
    const k = ok.splice(Math.floor(alea() * ok.length), 1)[0], d = MESSAGES[k].gen(p, alea);
    if (!d) continue;
    l.push(Object.assign({ id: k, s: p.saison, j: p.journee, reponse: null }, d));
    (p.messagesVus = p.messagesVus || []).push({ id: k, s: p.saison });
  }
  return l;
}
function repondreMessage(p, idx, k) {
  const m = p.messages[idx]; if (!m || m.reponse != null) return null;
  if (m.histoire) { m.reponse = k; m.suite = repondreHistoire(p, m, k); return m.suite; }
  const f = MESSAGES[m.id].f[k]; if (!f) return null;
  m.reponse = k; m.suite = f(p, m);
  return m.suite;
}

// ---------- T16 : trophées ----------
const TROPHEES = {
  premier_match: { nom: 'Premier coup de sifflet', texte: 'Jouer ton premier match officiel.' },
  premiere_victoire: { nom: 'Première victoire', texte: 'Gagner un match de championnat.' },
  carton: { nom: 'Carton plein', texte: 'Gagner de 10 buts ou plus.' },
  derby: { nom: 'Roi du derby', texte: 'Gagner un derby.' },
  revanche: { nom: 'Revanche servie', texte: 'Battre une équipe qui t’avait battu.' },
  serie5: { nom: 'Sur un nuage', texte: '5 victoires de suite.' },
  mur: { nom: 'Le mur de Rioz', texte: 'Faire 15 arrêts dans un match.' },
  defis10: { nom: 'Gardien de défis', texte: 'Réussir 10 défis de gardien.' },
  montee: { nom: 'Ça monte !', texte: 'Obtenir une montée.' },
  titre: { nom: 'Champion', texte: 'Finir premier de sa poule.' },
  barrage: { nom: 'Nerfs d’acier', texte: 'Gagner un barrage.' },
  coupe: { nom: 'La vitrine', texte: 'Gagner la Coupe de France régionale.' },
  n3: { nom: 'Le niveau national', texte: 'Jouer en Nationale 3.' },
  recrue: { nom: 'Premier transfert', texte: 'Recruter un joueur.' },
  jeune: { nom: 'Formé au club', texte: 'Lancer un jeune de l’école de hand.' },
  salle_pleine: { nom: 'Salle comble', texte: 'Jouer devant 300 spectateurs.' },
  riche: { nom: 'Trésorier heureux', texte: 'Avoir 10 000 € en caisse.' },
  evenement: { nom: 'Le village est là', texte: 'Organiser un événement du club.' },
  fidele: { nom: 'Fidèle au poste', texte: 'Commencer une 3e saison.' },
  retraite: { nom: 'Les gants au clou', texte: 'Raccrocher pour entraîner à plein temps.' }
};
function debloquer(p, id) { if (!TROPHEES[id] || p.trophees[id]) return null; p.trophees[id] = { s: p.saison, j: p.journee }; (p.nouveauxTrophees = p.nouveauxTrophees || []).push(id); return TROPHEES[id]; }
function verifierTrophees(p, d, mj) {
  const c = p.club, forme = p.classement.rioz.forme || [];
  if (d && mj && !mj.amical) {
    debloquer(p, 'premier_match');
    const [r, a] = d.score;
    if (r > a) { debloquer(p, 'premiere_victoire'); if (r - a >= 10) debloquer(p, 'carton'); if (estDerby(mj.adv)) debloquer(p, 'derby'); if (mj.revanche) debloquer(p, 'revanche'); }
    if (forme.length >= 5 && forme.slice(-5).every(f => f === 'V')) debloquer(p, 'serie5');
    const moi = p.joueurs.find(j => j.moi); if (moi && ((d.stats[moi.id] || {}).arrets || 0) >= 15) debloquer(p, 'mur');
    if (mj.domicile && c.spectateurs >= 300) debloquer(p, 'salle_pleine');
  }
  if (p.defis.reussis >= 10) debloquer(p, 'defis10');
  if (c.budget >= 10000) debloquer(p, 'riche');
  if (divisionDe(p) === 'n3') debloquer(p, 'n3');
  if (p.saison >= 3) debloquer(p, 'fidele');
  if (p.joueurs.some(j => j.recrue)) debloquer(p, 'recrue');
  if (p.joueurs.some(j => j.jeune)) debloquer(p, 'jeune');
  if (p.moi.retraite) debloquer(p, 'retraite');
  if ((c.evenements || []).length && p.journal.some(x => /recette/.test(x.txt))) debloquer(p, 'evenement');
}

// ---------- Les branchements sur la semaine, le match et la saison ----------
function semaineVie(p) {
  majProjet(p);
  initVie(p);
  const alea = smAlea(p.graine + p.saison * 911 + p.journee * 41);
  // les blessés guérissent, les promesses se vérifient, le moral dérive selon le temps de jeu
  for (const j of p.joueurs) {
    if (j.blesse > 0) { j.blesse--; if (!j.blesse) { delete p.forcer[j.id]; noteClub(p, `${nomJp(j)} est de retour de blessure.`); } }
    if (j.moi) continue;
    const titu = Object.values(p.compo.titulaires).includes(j.id);
    if (p.journee >= 2) {
      if (j.ambition === 'titulaire') j.moral += titu ? 1 : -3;
      else if (j.ambition === 'temps') j.moral += titu ? 1 : -1;
      j.moral += (60 - j.moral) * 0.04; bornerMoral(j);
    }
  }
  for (const id in p.promesses) {
    const pr = p.promesses[id], j = joueurParId(p, id); if (!j) { delete p.promesses[id]; continue; }
    if (p.journee - pr.depuis >= 3) { const titu = Object.values(p.compo.titulaires).includes(id); if (!titu && pr.type === 'titulaire') { j.moral -= 15; bornerMoral(j); noteClub(p, `${nomJp(j)} se sent trahi : la promesse n’a pas été tenue.`); } delete p.promesses[id]; }
  }
  // les effets qui tombent cette semaine
  const echus = p.effets.filter(e => e.quand <= p.journee); p.effets = p.effets.filter(e => e.quand > p.journee);
  for (const e of echus) if (SUITES[e.type]) noteClub(p, SUITES[e.type](p));
  // les messages non lus de la semaine passée prennent le choix par défaut (le dernier)
  for (let i = 0; i < p.messages.length; i++) if (p.messages[i].reponse == null) repondreMessage(p, i, nbChoixMessage(p.messages[i]) - 1);
  p.messages = genererMessages(p);
  p.club.benevoles.moral = Math.max(10, Math.min(100, p.club.benevoles.moral + 1));
  p.causerie = null; p.presse = null;
  if (p.journee >= 1) ciblesMercato(p);
  verifierTrophees(p);
  return p.messages;
}
function apresMatchVie(p, d, gagne, champ) {
  initVie(p);
  const alea = smAlea(p.graine + p.saison * 37 + Math.max(0, p.journee) * 911 + d.score[0]), mj = matchDuWeekend(p), titus = [];
  for (const j of p.joueurs) {
    const mjo = d.dom.joueurs.find(x => x.id === j.id); if (!mjo) continue;
    const joue = mjo.titulaire || mjo.energie < mjo.energieDepart - 1;
    if (mjo.titulaire) { j.titularisations++; titus.push(j); }
    if (joue) blessureApres(p, j, 0.035, alea);
    j.moral += gagne ? 3 : d.score[0] === d.score[1] ? 0 : -3; if (mjo.titulaire && j.ambition !== 'plaisir') j.moral += 1; bornerMoral(j);
  }
  p.forcer = {};
  // duos : deux titulaires associés qui jouent ensemble se trouvent de mieux en mieux
  for (const [a, b] of PAIRES_DUO) {
    const ja = titus.find(j => (d.dom.joueurs.find(x => x.id === j.id) || {}).poste === a), jb = titus.find(j => (d.dom.joueurs.find(x => x.id === j.id) || {}).poste === b);
    if (ja && jb) { const k = cleDuo(ja.id, jb.id); p.duos[k] = (p.duos[k] || 0) + 1; if (p.duos[k] === 6) noteClub(p, `Duo rodé : ${nomJp(ja)} et ${nomJp(jb)} se trouvent les yeux fermés.`); }
  }
  if (mj && !mj.amical && !mj.coupe) { const h = p.historique[mj.adv] = p.historique[mj.adv] || []; h.push({ s: p.saison, j: mj.j, pour: d.score[0], contre: d.score[1], dom: mj.domicile, div: divisionDe(p) }); }
  if (mj && !mj.amical) p.presse = questionPresse(p, d);
  const defi = evaluerDefi(p, d);
  verifierTrophees(p, d, Object.assign({}, mj || {}, { revanche: d.revanche }));
  return { defi };
}
function finSaisonVie(p, f) {
  initVie(p);
  if (f.issue === 'monte' || f.issue === 'monte-barrage') debloquer(p, 'montee');
  if (f.rang === 1) debloquer(p, 'titre');
  if (f.issue === 'monte-barrage' || f.issue === 'maintien-barrage') debloquer(p, 'barrage');
  if (p.coupe && p.coupe.gagnee) debloquer(p, 'coupe');
  const projet = heritageFinSaison(p, f), departs = vieillir(p), jeunes = nouveauxJeunes(p);
  p.club.prochainEvenement = 0; p.mercato = { fenetre: null, approches: 0, cibles: [] }; p.messagesVus = [];
  return { departs, jeunes, projet };
}
