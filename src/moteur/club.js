// Le club et la saison, sans affichage : l'effectif réel de Rioz, la progression de tous les joueurs,
// ton gardien en détail (attributs, niveaux, talents), la semaine, l'entraînement, le calendrier réel,
// les autres matchs simulés, le classement et la sauvegarde.

// Postes à Rioz, donnés par Mathieu (poste principal en premier) ; les joueurs absents de la liste ne font plus partie du groupe
const POSTES_RIOZ = {
  'Côme Bangoura': ['ARG'], 'Paul Burgerey': ['ARG', 'DC'], 'Grégoire Gelebart': ['ARD', 'ARG'], 'Lucas Bonfils': ['DC'], 'Paul Poinsenot': ['AG'], 'Sacha Burgerey': ['AG'],
  'Léonis Monnot': ['AD'], 'Maxence Pourchet': ['AD', 'ARD'], 'Eddy Galimard': ['PIV'], 'Mathieu Revoy': ['PIV']
};
const ORDRE_POSTES = ['ARG', 'ARD', 'DC', 'AG', 'AD', 'PIV'];
const POSTES_CHAMP = ['AG', 'ARG', 'DC', 'ARD', 'AD', 'PIV'];
const JOURS = [
  { c: 'LUN', nom: 'Lundi', etape: 'club', court: 'Club' }, { c: 'MAR', nom: 'Mardi', etape: 'entr', court: 'Entr.' }, { c: 'JEU', nom: 'Jeudi', etape: 'entr', court: 'Entr.' },
  { c: 'VEN', nom: 'Vendredi', etape: 'prepa', court: 'Prépa' }, { c: 'SAM', nom: 'Samedi', etape: 'match', court: 'Match' }, { c: 'DIM', nom: 'Dimanche', etape: 'bilan', court: 'Bilan' }
];
const NB_JOURNEES = 22, POINTS = { V: 3, N: 2, D: 1 }; // barème FFHandball

// ---------- Ton gardien : attributs, niveaux, talents ----------
const ATTR_GB = {
  reflexes: { nom: 'Réflexes', poids: 0.3, aide: 'Les tirs de près et les rebonds.' },
  placement: { nom: 'Placement', poids: 0.25, aide: 'Fermer les angles, surtout sur les tirs de loin.' },
  sorties: { nom: 'Sorties', poids: 0.12, aide: 'Les face-à-face, les ailiers et les contre-attaques adverses.' },
  mental: { nom: 'Mental', poids: 0.13, aide: 'Rester solide quand l’autre équipe enchaîne.' },
  sept: { nom: 'Jets de 7 m', poids: 0.1, aide: 'Lire le tireur sur penalty.' },
  relance: { nom: 'Relance', poids: 0.1, aide: 'Lancer les contre-attaques après un arrêt.' }
};
const TALENTS = {
  2: [{ id: 'chat', nom: 'Réflexes de chat', aide: '+4 en réflexes.', attr: { reflexes: 4 } }, { id: 'relanceur', nom: 'Relanceur', aide: 'Plus de contre-attaques après tes arrêts.', relance: 1.4 }],
  3: [{ id: 'lecteur', nom: 'Lecteur de 7 m', aide: '+6 aux jets de 7 m.', attr: { sept: 6 } }, { id: 'mur', nom: 'Le mur', aide: '+3 en placement, +2 en mental.', attr: { placement: 3, mental: 2 } }],
  4: [{ id: 'leader', nom: 'Leader de défense', aide: 'Toute ta défense gagne 2 points.', defense: 2 }, { id: 'sorties', nom: 'Sorties kamikazes', aide: '+5 en sorties.', attr: { sorties: 5 } }],
  5: [{ id: 'sangfroid', nom: 'Sang-froid', aide: '+5 en mental.', attr: { mental: 5 } }, { id: 'catapulte', nom: 'Catapulte', aide: '+4 en relance, et encore plus de contre-attaques.', attr: { relance: 4 }, relance: 1.25 }],
  6: [{ id: 'capitaine', nom: 'Capitaine', aide: 'Forme de l’équipe meilleure après une victoire.', capitaine: 1 }, { id: 'pieuvre', nom: 'La pieuvre', aide: '+3 en réflexes et en placement.', attr: { reflexes: 3, placement: 3 } }]
};
const xpNiveau = n => 250 + 150 * n; // XP pour passer du niveau n au suivant
const talentsMoi = p => p.moi.talents.map(id => Object.values(TALENTS).flat().find(t => t.id === id)).filter(Boolean);
function attrMoi(p, a) { return Math.min(99, p.moi.attrs[a] + talentsMoi(p).reduce((s, t) => s + ((t.attr || {})[a] || 0), 0)); }
const noteGardien = p => Math.round(Object.keys(ATTR_GB).reduce((s, a) => s + attrMoi(p, a) * ATTR_GB[a].poids, 0));
function gagnerXpMoi(p, xp) {
  const m = p.moi, montees = []; m.xp += Math.round(xp);
  while (m.xp >= xpNiveau(m.niveau)) {
    m.xp -= xpNiveau(m.niveau); m.niveau++; m.points += 3; montees.push(m.niveau);
    if (TALENTS[m.niveau]) m.talentAChoisir = m.niveau;
  }
  return montees;
}
function repartirPoint(p, a) { const m = p.moi; if (!m.points || !ATTR_GB[a] || m.attrs[a] >= 95) return false; m.attrs[a]++; m.points--; return true; }
function choisirTalent(p, id) {
  const m = p.moi, choix = TALENTS[m.talentAChoisir]; if (!choix) return false;
  const t = choix.find(x => x.id === id); if (!t) return false;
  m.talents.push(id); m.talentAChoisir = null; return true;
}

// ---------- Tous les joueurs progressent ----------
function bruitNom(s, a) { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % (2 * a + 1) - a; }
function nouveauJoueur(src, id, poste, num) {
  const cle = src.prenom + ' ' + src.nom, base = Math.max(src.att || 0, src.def);
  return {
    id, prenom: src.prenom, nom: src.nom, num, poste: Array.isArray(poste) ? poste[0] : poste, postes: Array.isArray(poste) ? poste : [poste], gb: !!src.gb, att: src.att || 30, def: src.def, phy: 58 + bruitNom(cle + 'p', 8),
    pot: Math.min(90, base + 6 + Math.abs(bruitNom(cle + 'pot', 6))), xp: { att: 0, def: 0, phy: 0 }, forme: 55, fatigue: 0,
    saison: { m: 0, buts: 0, tirs: 0, excl: 0, arrets: 0, notes: [] }
  };
}
// XP d'entraînement ou de match : 100 XP font 1 point, jusqu'au potentiel du joueur
function gagnerXp(j, attr, xp) {
  if (j[attr] >= j.pot) return 0;
  j.xp[attr] += xp; let n = 0;
  while (j.xp[attr] >= 100 && j[attr] < j.pot) { j.xp[attr] -= 100; j[attr]++; n++; }
  return n;
}
// État du moment : vient de la forme (derniers matchs, entraînement) et de la fatigue
function etatJoueur(j) {
  if (j.fatigue >= 45) return { cle: 'fatigue', nom: 'FATIGUÉ', effet: `−${Math.round(j.fatigue * 0.6)} % d’énergie au coup d’envoi` };
  if (j.forme >= 75) return { cle: 'feu', nom: 'EN FEU', effet: '+5 à ses notes samedi' };
  if (j.forme >= 62) return { cle: 'confiance', nom: 'EN CONFIANCE', effet: '+2 à ses notes samedi' };
  if (j.forme < 38) return { cle: 'doute', nom: 'EN DOUTE', effet: '−4 à ses notes samedi' };
  return { cle: 'normal', nom: 'NORMAL', effet: 'aucun effet' };
}
const bonusForme = j => j.forme >= 75 ? 5 : j.forme >= 62 ? 2 : j.forme < 38 ? -4 : 0;

// ---------- Une nouvelle partie ----------
function nouvellePartie(graine) {
  MONDE = {}; // une nouvelle carrière : le monde repart de la vraie saison
  const rioz = POULE_HON.clubs.find(c => c.id === 'rioz'), joueurs = [];
  let num = 2;
  for (const src of rioz.joueurs) {
    const cle = src.prenom + ' ' + src.nom;
    if (src.gb) { const moi = /Cognard/.test(src.nom); joueurs.push(Object.assign(nouveauJoueur(src, moi ? 'moi' : 'gb2', 'GB', moi ? 1 : 12), { moi })); continue; }
    if (!POSTES_RIOZ[cle]) continue;
    const n = num === 12 ? ++num : num; num = n + 1;
    joueurs.push(nouveauJoueur(src, 'r' + n, POSTES_RIOZ[cle], n));
  }
  const gbSrc = rioz.joueurs.find(s => s.gb && /Cognard/.test(s.nom)), b = gbSrc ? gbSrc.def : 70;
  const p = {
    v: 2, graine: graine >>> 0, saison: 1, journee: -1, jour: 0, joueurs, // journées −1 et 0 : les deux semaines de présaison
    moi: { niveau: 1, xp: 0, points: 0, talents: [], talentAChoisir: null, attrs: { reflexes: b + 2, placement: b, sorties: b - 4, mental: b + 1, sept: b - 2, relance: b } },
    compo: { titulaires: {}, systeme: '6-0', consigne: 'equilibre' },
    classement: {}, resultats: [], buteurs: {}, seances: [], derniereSeance: null, dernierMatch: null, finie: false, club: nouveauClub(),
    division: 'hon', poule: pouleInitiale(), palmares: []
  };
  for (const id of p.poule.clubs) p.classement[id] = { J: 0, V: 0, N: 0, D: 0, BP: 0, BC: 0, Pts: 0, forme: [] };
  compoParDefaut(p); nouvelleCoupe(p);
  reglerSemaine(p); // avant la saison : cotisations des licenciés et subvention de la mairie
  initVie(p); semaineVie(p);
  return p;
}
const joueurParId = (p, id) => p.joueurs.find(j => j.id === id);
const valeurJour = j => (j.att + j.def) / 2 + bonusForme(j) - j.fatigue / 8;
const jouePoste = (j, poste, p) => penalitePoste(j, poste) !== null && (!p || dispo(p, j));
// Compo par défaut : les postes les moins fournis d'abord, le poste principal compte 3 points de plus
function compoParDefaut(p) {
  const pris = new Set(), t = {};
  const postes = ['GB', ...POSTES_CHAMP].sort((a, b) => p.joueurs.filter(j => jouePoste(j, a, p)).length - p.joueurs.filter(j => jouePoste(j, b, p)).length);
  for (const poste of postes) {
    const l = p.joueurs.filter(j => jouePoste(j, poste, p) && !pris.has(j.id)).sort((a, b) => (b.moi - a.moi) || (valeurJour(b) - 2 * penalitePoste(b, poste)) - (valeurJour(a) - 2 * penalitePoste(a, poste)));
    if (l[0]) { t[poste] = l[0].id; pris.add(l[0].id); }
  }
  p.compo.titulaires = t;
}
// Mettre un joueur à un poste ; s'il était titulaire ailleurs, l'ancien titulaire prend sa place si possible
function changerTitulaire(p, poste, id) {
  const j = joueurParId(p, id); if (!j || !jouePoste(j, poste, p)) return false;
  const t = p.compo.titulaires, ancien = t[poste], ailleurs = Object.keys(t).find(x => t[x] === id && x !== poste);
  t[poste] = id;
  if (ailleurs) {
    const a = joueurParId(p, ancien);
    if (a && jouePoste(a, ailleurs)) t[ailleurs] = ancien;
    else { const l = p.joueurs.filter(x => jouePoste(x, ailleurs) && !Object.values(t).includes(x.id)).sort((x, y) => valeurJour(y) - valeurJour(x)); if (l[0]) t[ailleurs] = l[0].id; else delete t[ailleurs]; }
  }
  return true;
}

// Un titulaire blessé ou absent est remplacé par le meilleur disponible à ce poste
function verifierCompo(p) {
  const t = p.compo.titulaires; let change = false;
  for (const poste of ['GB', ...POSTES_CHAMP]) {
    const j = joueurParId(p, t[poste]);
    if (j && dispo(p, j)) continue;
    const l = p.joueurs.filter(x => jouePoste(x, poste, p) && !Object.values(t).includes(x.id)).sort((a, b) => (valeurJour(b) - 2 * penalitePoste(b, poste)) - (valeurJour(a) - 2 * penalitePoste(a, poste)));
    if (l[0]) t[poste] = l[0].id;
    else { // plus personne de disponible : un blessé dépanne quand même
      const b = p.joueurs.filter(x => !x.retraite && penalitePoste(x, poste) !== null && !Object.values(t).includes(x.id))[0];
      if (b) { p.forcer = p.forcer || {}; p.forcer[b.id] = true; t[poste] = b.id; } else delete t[poste];
    }
    change = true;
  }
  return change;
}

// ---------- Équipes du match (moteur) ----------
// Rioz : notes du jour (forme, fatigue, talents), compo choisie le vendredi ; ton gardien joue avec sa note détaillée
function equipeRiozMatch(p) {
  verifierCompo(p);
  const tal = talentsMoi(p), lead = tal.reduce((s, t) => s + (t.defense || 0), 0), t = p.compo.titulaires, posteDe = {};
  for (const x in t) posteDe[t[x]] = x;
  const duo = {}; for (const d of duosRodes(p)) if (d.a.id in posteDe && d.b.id in posteDe) { duo[d.a.id] = 2; duo[d.b.id] = 2; }
  const joueurs = p.joueurs.filter(j => dispo(p, j)).map(j => {
    const poste = posteDe[j.id] || j.poste, hors = penalitePoste(j, poste) || 0; // hors de son poste principal : pénalité selon la proximité
    return {
      id: j.id, nom: j.nom, num: j.num, poste, postes: j.postes, horsPoste: !!hors, pen: hors, moi: !!j.moi, titulaire: j.id in posteDe, energieDepart: Math.round(100 - j.fatigue * 0.6),
      att: j.att + bonusForme(j) + bonusMoral(j) + (duo[j.id] || 0) - hors, def: (j.moi ? noteGardien(p) : j.def + (poste !== 'GB' ? lead : 0)) + bonusForme(j) + bonusMoral(j) - hors
    };
  });
  return { id: 'rioz', nom: 'Rioz', court: 'RIOZ', niveau: 60, joueurs };
}
// Un adversaire de la poule : les vrais joueurs, postes déduits (meilleurs attaquants aux postes clés)
// Les adversaires ont aussi bossé l'été et progressent pendant la saison : Rioz n'est pas favori d'office
const renfortPoule = j => 4 + 3 * Math.max(0, Math.min(NB_JOURNEES, j || 0)) / NB_JOURNEES;
// Plus on monte, plus les adversaires ont de banc et de vécu : un renfort par division au-dessus de l'Honneur
const RENFORT_DIV = 2;
const divisionDuClub = id => Object.keys(DIVISIONS_REELLES).find(k => DIVISIONS_REELLES[k].clubs.some(c => c.id === id)) || 'hon';
function equipeClub(id, j) {
  const r = Math.round(renfortPoule(j) + RENFORT_DIV * DIV_ORDRE.indexOf(divisionDuClub(id)) + deltaClub(id)), c = clubDonnees(id), effectif = joueursClub(id), champ = effectif.filter(j => !j.gb).sort((a, b) => (b.att + b.def) - (a.att + a.def)).slice(0, 12), gbs = effectif.filter(j => j.gb);
  const tri = champ.slice().sort((a, b) => b.att - a.att), joueurs = [];
  tri.forEach((s, i) => joueurs.push({ id: id + i, nom: s.nom, num: [9, 7, 10, 5, 3, 13, 11, 17, 8, 4, 6, 15][i], poste: ORDRE_POSTES[i % 6], att: s.att + r, def: s.def + r, titulaire: i < 6 }));
  gbs.slice(0, 2).forEach((s, i) => joueurs.push({ id: id + 'g' + i, nom: s.nom, num: i ? 16 : 1, poste: 'GB', att: 30, def: s.def + r, titulaire: i === 0 }));
  if (!gbs.length) joueurs.push({ id: id + 'g0', nom: 'Gardien', num: 1, poste: 'GB', att: 30, def: c.niveau, titulaire: true });
  return { id, nom: c.ville, court: c.court, niveau: c.niveau, joueurs };
}
const clubPoule = id => clubDonnees(id);
// Présaison : deux matchs amicaux à Rioz, qui ne comptent pas au classement
const enPresaison = p => p.journee <= 0;
function matchDeLaJournee(p, j) {
  j = j == null ? p.journee : j;
  if (j <= 0) { const a = amicauxDe(p)[j]; return a ? { j, date: a.date, domicile: true, adv: a.adv, club: clubPoule(a.adv), amical: true } : null; }
  const m = p.poule.calendrier.find(x => x[0] === j && (x[2] === 'rioz' || x[3] === 'rioz'));
  if (!m) return null;
  const domicile = m[2] === 'rioz', adv = domicile ? m[3] : m[2];
  return { j, date: m[1], domicile, adv, club: clubPoule(adv) };
}
// Un match en direct de la journée, prêt à jouer
function preparerMatch(p) {
  activerMonde(p);
  const mj = matchDuWeekend(p), d = nouveauDirect(equipeRiozMatch(p), mj.coupe ? equipeCoupe(p, mj.adv) : equipeClub(mj.adv, p.journee), (p.graine + p.saison * 1000 + mj.j * 37) >>> 0);
  d.domicile = mj.domicile; d.coupe = !!mj.coupe; d.choix[0].systeme = p.compo.systeme; d.consigne = p.compo.consigne;
  d.bonusTF = talentsMoi(p).reduce((s, t) => s * (t.relance || 1), 1);
  d.bonusDom = mj.domicile ? avantageDomicile(p, mj.adv) : 0.015; d.bonusVideo = aStaff(p, 'video') ? 0.02 : 0; d.kine = aStaff(p, 'kine');
  d.pastilles = !!(p.tuto && !p.tuto.fini && !p.tuto.passe) && p.journee <= 0; // les pastilles vertes et rouges : seulement pour les deux amicaux du tutoriel
  d.indices = aStaff(p, 'video') || d.pastilles; // les conseils écrits : pendant les amicaux du tutoriel, puis seulement avec l'analyste vidéo
  d.maitrise = p.systemes; d.revanche = estRevanche(p, mj.adv); d.derby = estDerby(mj.adv);
  d.bancReduit = moiJoue(p) && !aStaff(p, 'adjoint'); if (p.moi.retraite) d.bonusDom = (d.bonusDom || 0) + 0.008; // entraîneur à plein temps
  for (const j of d.dom.joueurs) j.energie = j.energieDepart;
  appliquerCauserie(p, d);
  return d;
}

// ---------- Classement et autres matchs ----------
function enregistrerResultat(p, j, dom, ext, sd, se) {
  p.resultats.push({ j, dom, ext, sd, se });
  const maj = (id, pour, contre) => {
    const c = p.classement[id], r = pour > contre ? 'V' : pour === contre ? 'N' : 'D';
    c.J++; c[r]++; c.BP += pour; c.BC += contre; c.Pts += POINTS[r]; c.forme = c.forme.concat(r).slice(-5);
  };
  maj(dom, sd, se); maj(ext, se, sd);
}
function classementTrie(p) {
  return Object.entries(p.classement).map(([id, c]) => Object.assign({ id, club: clubPoule(id) }, c))
    .sort((a, b) => b.Pts - a.Pts || (b.BP - b.BC) - (a.BP - a.BC) || b.BP - a.BP);
}
const rangRioz = p => classementTrie(p).findIndex(c => c.id === 'rioz') + 1;
function simulerAutresMatchs(p, j) {
  activerMonde(p);
  p.poule.calendrier.filter(x => x[0] === j && x[2] !== 'rioz' && x[3] !== 'rioz').forEach((x, k) => {
    const dom = equipeClub(x[2]), ext = equipeClub(x[3]), m = simulerMatch(dom, ext, (p.graine + p.saison * 7919 + j * 101 + k) >>> 0);
    enregistrerResultat(p, j, x[2], x[3], m.score[0], m.score[1]);
    for (const [i, eq] of [[0, dom], [1, ext]]) for (const jo of eq.joueurs) {
      const s = m.stats[jo.id]; if (!s || !s.buts) continue;
      const cle = (i ? x[3] : x[2]) + ':' + jo.nom, b = p.buteurs[cle] || (p.buteurs[cle] = { nom: jo.nom, club: i ? x[3] : x[2], buts: 0 });
      b.buts += s.buts;
    }
  });
}
// Chances de finir premier : la fin de saison simulée 300 fois avec les niveaux et la forme du moment
function chancesTitre(p) {
  const restants = p.poule.calendrier.filter(x => x[0] >= Math.max(1, p.journee)), niv = id => id === 'rioz' ? 60 + bonusEquipe(p) : clubPoule(id).niveau + renfortPoule(p.journee) * 0.5; // calé sur les victoires simulées par le moteur de match
  const alea = smAlea(p.graine + p.journee * 13); let premier = 0;
  for (let n = 0; n < 300; n++) {
    const pts = {}; for (const id in p.classement) pts[id] = p.classement[id].Pts + (p.classement[id].BP - p.classement[id].BC) / 1000;
    for (const x of restants) {
      const e = niv(x[2]) + 1 - niv(x[3]), pv = 1 / (1 + Math.exp(-e / 4)), r = alea();
      if (r < pv * 0.92) { pts[x[2]] += 3; pts[x[3]] += 1; } else if (r < pv * 0.92 + 0.08) { pts[x[2]] += 2; pts[x[3]] += 2; } else { pts[x[2]] += 1; pts[x[3]] += 3; }
    }
    if (Object.keys(pts).every(id => id === 'rioz' || pts[id] < pts.rioz)) premier++;
  }
  return Math.round(premier / 3);
}
const bonusEquipe = p => { const f = p.joueurs.filter(j => !j.gb); return f.reduce((s, j) => s + (j.att + j.def) / 2, 0) / f.length - 62 + bonusForme({ forme: f.reduce((s, j) => s + j.forme, 0) / f.length }); };

// ---------- Après le match de Rioz ----------
// Après n'importe quel match de Rioz : forme, fatigue, XP de tous les joueurs (stats de saison : championnat seulement)
function suiteMatchJoueurs(p, d, gagne, champ) {
  const notes = notesMatch(d), parId = {}, capitaine = talentsMoi(p).some(t => t.capitaine), progres = [];
  notes.forEach(n => { parId[n.j.id] = n.note; });
  for (const j of p.joueurs) {
    const mjo = d.dom.joueurs.find(x => x.id === j.id), s = d.stats[j.id] || { buts: 0, tirs: 0, arrets: 0 }, joue = mjo && (mjo.titulaire || mjo.energie < mjo.energieDepart - 1 || s.tirs || s.arrets);
    if (joue) {
      if (champ) {
        j.saison.m++; j.saison.buts += s.buts; j.saison.tirs += s.tirs; j.saison.arrets += s.arrets; j.saison.excl += d.exclusions[j.id] || 0;
        if (j.gb) j.saison.enc = (j.saison.enc || 0) + (d.encaisses[j.id] || 0);
        if (parId[j.id]) j.saison.notes.push(+parId[j.id].toFixed(1));
      }
      j.fatigue = Math.min(90, j.fatigue + Math.max(6, (mjo.energieDepart - mjo.energie) * 0.35));
      const n = parId[j.id] || 6, cible = 50 + (n - 6) * 14 + (gagne ? 5 : -3) + (gagne && capitaine ? 6 : 0);
      j.forme = Math.round(j.forme * 0.55 + cible * 0.45);
      if (!j.gb) { const g = gagnerXp(j, 'att', 14 + s.buts * 4) + gagnerXp(j, 'def', 12); if (g) progres.push({ j, attr: 'match', n: g }); }
      else if (!j.moi) gagnerXp(j, 'def', 20);
    } else j.forme = Math.round(j.forme * 0.8 + 50 * 0.2);
  }
  const montees = gagnerXpMoi(p, d.xp), vie = apresMatchVie(p, d, gagne, champ);
  return { progres, montees, vie };
}
function appliquerMatch(p, d) {
  if (matchDuWeekend(p).coupe) return appliquerMatchCoupe(p, d);
  const mj = matchDeLaJournee(p), [r, a] = d.score;
  if (!mj.amical) enregistrerResultat(p, mj.j, mj.domicile ? 'rioz' : mj.adv, mj.domicile ? mj.adv : 'rioz', mj.domicile ? r : a, mj.domicile ? a : r);
  const caisse = reglerMatchClub(p, mj, r, a);
  const { montees, vie } = suiteMatchJoueurs(p, d, r > a, !mj.amical);
  if (!mj.amical) simulerAutresMatchs(p, mj.j);
  const g = gazette(d);
  p.dernierMatch = { amical: !!mj.amical, j: mj.j, adv: mj.adv, domicile: mj.domicile, score: [r, a], titre: g.titre, chapeau: g.chapeau, xp: d.xp, montees, caisse, defi: vie && vie.defi, spectateurs: mj.domicile ? p.club.spectateurs : 0, notes: g.notes.map(n => ({ nom: n.j.nom, num: n.j.num, poste: n.j.poste, moi: !!n.j.moi, note: +n.note.toFixed(1), ligne: n.ligne })) };
  p.jour = 5; // dimanche : le bilan
  return p.dernierMatch;
}
// Simuler le match sans le jouer (le samedi peut se passer)
function simulerMatchRioz(p) {
  const d = preparerMatch(p);
  while (!d.fini) { avancerDirect(d); if (d.attente) { if (d.attente.type === 'mitemps') reprendre(d); else if (d.attente.type === 'tf') resoudreTF(d, d.alea() < chanceTF(d)); else choisirSituation(d, 0); } }
  return d;
}

// ---------- La semaine et l'entraînement ----------
const SEANCES = {
  tir: { nom: 'Tirs', aide: 'Précision et puissance : l’attaque progresse.', jeu: 'lucarnes', qui: 'champ', attrs: ['att'], jeux: ['lucarnes', 'tf:sept_tireur', 'tf:suspension'], fatigue: 10 },
  defense: { nom: 'Défense', aide: 'Glissements et duels : la défense progresse.', jeu: 'glissements', qui: 'champ', attrs: ['def'], jeux: ['glissements', 'tf:interception', 'tf:contre'], fatigue: 12 },
  physique: { nom: 'Physique', aide: 'Navettes : endurance, moins de fatigue en match.', jeu: 'navettes', qui: 'champ', attrs: ['phy'], jeux: ['navettes', 'montee'], fatigue: 18 },
  tactique: { nom: 'Tactique', aide: 'Enchaînements : un peu d’attaque et de défense.', jeu: 'enchainements', qui: 'champ', attrs: ['att', 'def'], jeux: ['enchainements', 'septcontresix', 'tf:pivot'], fatigue: 6 },
  contre: { nom: 'Contre-attaque', aide: 'Les ailiers en attaque, ta relance.', jeu: 'contre', qui: 'ailiers', attrs: ['att'], gb: ['relance'], jeux: ['contre', 'relance', 'tf:kungfu'], fatigue: 12 },
  gardien: { nom: 'Gardiens', aide: 'Réflexes et placement de tes gardiens.', jeu: 'reflexes', qui: 'gardiens', gb: ['reflexes', 'placement'], jeux: ['reflexes', 'tf:neuf_gb', 'tf:duel_gb'], fatigue: 8 },
  septm: { nom: 'Jets de 7 m', aide: 'Tu lis les tireurs : 7 m et mental.', jeu: 'lecture7m', qui: 'gardiens', gb: ['sept', 'mental'], jeux: ['lecture7m', 'tf:sept_gb'], fatigue: 4 },
  recup: { nom: 'Récupération', aide: 'Étirements et soins : −25 de fatigue, pas de progrès.', jeu: null, qui: 'tous', fatigue: -25 }
};
// Une séance : score du mini-jeu de 0 à 1 (0,5 si la séance se fait sans jouer). Renvoie les progrès.
function faireSeance(p, theme, score) {
  const s = SEANCES[theme]; if (!s) return null;
  score = Math.max(0, Math.min(1, score)); const progres = [], plan = p.plan && PLANS[p.plan.theme], xp = Math.round((22 + 58 * score) * (plan && plan.seances.includes(theme) ? 1.15 : 1)), aleaS = smAlea(p.graine + p.journee * 71 + p.jour + p.saison * 5);
  const concerne = j => s.qui === 'tous' || (s.qui === 'champ' && !j.gb) || (s.qui === 'gardiens' && j.gb) || (s.qui === 'ailiers' && (j.poste === 'AG' || j.poste === 'AD'));
  for (const j of p.joueurs) {
    if (s.qui === 'tous' || concerne(j) || (s.gb && j.moi)) j.fatigue = Math.max(0, Math.min(90, j.fatigue + s.fatigue * (s.fatigue > 0 ? multFatigueSeance(p) : 1) * (j.phy >= 65 ? 0.8 : 1)));
    if (!concerne(j)) continue;
    if (theme !== 'recup' && !j.moi && blessureApres(p, j, 0.006, aleaS)) progres.push({ nom: j.nom, attr: 'blessure', n: j.blesse });
    if (s.attrs && !j.gb) for (const a of s.attrs) { const n = gagnerXp(j, a, multProgres(p, a) * xp / s.attrs.length * (0.8 + Math.abs(bruitNom(j.nom + theme + p.journee, 2)) * 0.15)); if (n) progres.push({ nom: j.nom, attr: a, n }); }
    if (j.gb && !j.moi && s.gb) { const n = gagnerXp(j, 'def', xp * 0.6); if (n) progres.push({ nom: j.nom, attr: 'def', n }); }
    if (theme !== 'recup') j.forme = Math.round(Math.max(20, Math.min(90, j.forme + (score - 0.5) * 12)));
  }
  if (s.gb) { // ton gardien : XP de niveau et progrès des attributs travaillés
    gagnerXpMoi(p, 20 + 40 * score);
    for (const a of s.gb) { if (p.moi.attrs[a] < 95 && score >= 0.45 && (score >= 0.75 || p.journee % 2)) { p.moi.attrs[a]++; progres.push({ nom: 'Cognard', attr: a, n: 1, moi: true }); } }
  }
  if (theme === 'tactique') { const k = p.systemeTravaille || 'placee', g = installerSysteme(p, k, score); progres.push({ nom: SYSTEMES_ATT[k], attr: 'systeme', n: g }); }
  p.seances.push({ j: p.journee, jour: p.jour, theme, score: +score.toFixed(2) });
  p.derniereSeance = { theme, score: +score.toFixed(2), progres };
  return p.derniereSeance;
}
// Passer au jour suivant : la fatigue redescend un peu chaque jour
function jourSuivant(p) {
  activerMonde(p);
  for (const j of p.joueurs) j.fatigue = Math.max(0, j.fatigue - recupParJour(p));
  if (p.jour < 5) { p.jour++; return; }
  if (p.coupe && p.coupe.enchainer) { p.jour = 4; return; } // finales de secteur ou de zone : le 2e match a lieu le même jour
  p.jour = 0; p.derniereSeance = null;
  if (p.coupe && p.coupe.semaine) p.coupe.semaine = false; else p.journee++;
  if (p.coupe && coupeAvant(p)) { p.coupe.semaine = true; reglerSemaine(p); } // un week-end de Coupe de France avant la prochaine journée
  else if (p.journee > NB_JOURNEES) { p.finie = true; p.bilanClub = bilanSaisonClub(p); p.finSaison = finDeSaison(p); }
  else { reglerSemaine(p); semaineVie(p); }
  compoParDefautSiAbsent(p);
}
function compoParDefautSiAbsent(p) { for (const poste of [...POSTES_CHAMP, 'GB']) if (!joueurParId(p, p.compo.titulaires[poste])) { compoParDefaut(p); return; } }
// Ce qu'on sait d'eux : leur meilleur attaquant, leur gardien, leur rang
function rapportAdverse(p, id) {
  if (!clubPoule(id)) { // club rencontré en coupe : ce que le staff a pu voir de lui
    const eq = equipeCoupe(p, id), c = clubParId(id, p), danger = champ(eq).slice().sort((a, b) => b.att - a.att)[0] || eq.joueurs[0], gb = eq.joueurs.find(j => j.poste === 'GB' && j.titulaire);
    return { danger: { prenom: '', nom: danger.nom }, parMatch: (3 + (danger.att - 50) / 6).toFixed(1).replace('.', ','), gardien: gb ? { nom: gb.nom, def: gb.def } : null, rang: 0, niveau: c.niveau, region: c.region, coupe: true };
  }
  const c = clubPoule(id), tri = c.joueurs.filter(j => !j.gb).sort((a, b) => b.buts / b.m - a.buts / a.m), gb = c.joueurs.find(j => j.gb), cl = classementTrie(p);
  const r = cl.findIndex(x => x.id === id) + 1;
  return { danger: tri[0], parMatch: tri[0] ? (tri[0].buts / tri[0].m).toFixed(1).replace('.', ',') : '0', gardien: gb, rang: p.classement.rioz.J ? r : 0, niveau: c.niveau };
}

// ---------- Sauvegarde ----------
// Sauvegarde : la partie, plus une copie de secours prise à chaque nouvelle journée
const sauverPartie = p => {
  smEcrire('partie', p);
  const sec = smLire('secours');
  if (!sec || sec.cle !== `${p.saison}-${p.journee}`) smEcrire('secours', { cle: `${p.saison}-${p.journee}`, date: new Date().toISOString(), p });
};
const partieValide = p => !!(p && p.v === 2 && p.joueurs && p.club && p.moi);
const secoursDispo = () => { const s = smLire('secours'); return s && partieValide(s.p) ? s : null; };
const chargerPartie = () => { let p = smLire('partie'); if (!partieValide(p)) { const s = secoursDispo(); if (!s) return null; p = s.p; } if (p.v !== 2) return null; if (!p.club) p.club = nouveauClub(); if (!p.coupe) migrerCoupe(p); if (!p.poule) { p.division = 'hon'; p.poule = pouleInitiale(); p.palmares = []; } if (p.finie && !p.finSaison) p.finSaison = finDeSaison(p); initVie(p); initHeritage(p); activerMonde(p); return p; }; // une partie d'avant le club ou la coupe les reçoit
// Une partie commencée avant la coupe : Rioz est exempté des tours déjà passés
function migrerCoupe(p) {
  nouvelleCoupe(p); const mj = p.journee <= NB_JOURNEES ? matchDeLaJournee(p) : null, ref = mj ? mj.date : '2099-01-01';
  while (tourCoupe(p) && (tourCoupe(p).date < ref || (p.jour > 0 && tourCoupe(p).date === ref))) { p.coupe.parcours.push({ tour: tourCoupe(p).id, exempt: true }); p.coupe.tour++; }
  if (p.coupe.tour) tirerAdversaire(p);
  if (!tourCoupe(p)) p.coupe.gagnee = false;
}
