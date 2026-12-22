// Match en direct : le moteur joué possession par possession, sans affichage.
// Le banc (temps morts, changements, défense, consignes), l'énergie, la dynamique, les exclusions,
// les situations de décision et la place des temps forts s'y branchent.

const DUREE_MATCH = 3600, MI_TEMPS = 1800; // en secondes de jeu
const CONSIGNES = {
  equilibre: { nom: 'Équilibre', aide: 'On joue nos systèmes, sans forcer.', duree: [26, 38], pertes: 0, tir: 0, fatigue: 1, plan: null },
  vite: { nom: 'Jouer vite', aide: 'Plus de ballons et de contre-attaques. Plus de pertes, plus de fatigue.', duree: [18, 27], pertes: 0.03, tir: 0.01, fatigue: 1.3, plan: null },
  placee: { nom: 'Attaque placée', aide: 'Moins de pertes, moins de ballons. Repose les jambes.', duree: [34, 46], pertes: -0.04, tir: 0, fatigue: 0.8, plan: null },
  aile: { nom: 'Chercher l’aile', aide: 'Décalages vers les ailiers.', duree: [26, 38], pertes: 0, tir: 0, fatigue: 1, plan: [{ poste: 'DC', action: 'decalage' }, { poste: 'AG', action: 'tir_aile' }] },
  pivot: { nom: 'Servir le pivot', aide: 'Passes dans le dos de la défense.', duree: [26, 38], pertes: 0.01, tir: 0, fatigue: 1, plan: [{ poste: 'DC', action: 'passe_dos' }, { poste: 'PIV', action: 'tir_pivot' }] },
  neuf: { nom: 'Tirer de loin', aide: 'Arrières en suspension à 9 m.', duree: [24, 34], pertes: -0.01, tir: 0, fatigue: 1, plan: [{ poste: 'DC', action: 'passe' }, { poste: 'ARG', action: 'suspension' }] }
};
const MESSAGES_TM = {
  respirer: { nom: 'On respire', aide: 'Leur temps fort est cassé, tout le monde récupère 10 % d’énergie.' },
  attaquer: { nom: 'On attaque leur défense', aide: '+5 % de réussite au tir pendant 5 minutes.' },
  defendre: { nom: 'On serre derrière', aide: '−5 % de réussite pour leurs tirs pendant 5 minutes.' }
};
const LECTURE_ZONE = { '9m': 'les tirs de loin', aile: 'les ailes', pivot: 'le pivot', penetration: 'les pénétrations', centre: 'le centre', croise: 'les croisés' };

const mmss = t => { const s = Math.max(0, Math.round(t)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
const champ = eq => titulaires(eq).filter(j => j.poste !== 'GB');
// Remplaçants possibles à un poste : ceux dont c'est le poste d'abord, puis ceux qui peuvent y dépanner
// N'importe quel joueur de champ peut jouer à n'importe quel poste de champ, avec une pénalité selon la proximité des postes :
// poste principal 0, 2e poste connu −3, poste voisin −4 (arrières entre eux) ou −5 (une aile à l'autre), arrière à l'aile −6, ailier à l'arrière −7, pivot −8
const FAMILLE_POSTE = { AG: 'aile', AD: 'aile', ARG: 'arriere', ARD: 'arriere', DC: 'arriere', PIV: 'pivot', GB: 'gb' };
function penalitePoste(j, poste) {
  const postes = j.postes || [j.poste];
  if (postes[0] === poste) return 0;
  if (postes.includes(poste)) return 3;
  const f1 = FAMILLE_POSTE[postes[0]], f2 = FAMILLE_POSTE[poste];
  if ((f1 === 'gb') !== (f2 === 'gb')) return null; // un gardien ne joue pas dans le champ, et l'inverse
  if (f1 === f2) return f1 === 'aile' ? 5 : 4;
  if (f1 === 'arriere' && f2 === 'aile') return 6;
  if (f1 === 'aile' && f2 === 'arriere') return 7;
  return 8;
}
const peutJouer = (j, poste) => penalitePoste(j, poste) !== null;
const remplacants = (eq, poste) => eq.joueurs.filter(j => !j.titulaire && peutJouer(j, poste)).sort((a, b) => penalitePoste(a, poste) - penalitePoste(b, poste) || (b.energie || 0) - (a.energie || 0));
// L'entrant prend le poste du sortant, avec la pénalité de ce poste (celle d'avant est rendue)
function permuter(s, e) {
  const p = s.poste; s.titulaire = false; e.titulaire = true;
  if (!e.postes) e.postes = [e.poste];
  const pen = penalitePoste(e, p) || 0, avant = e.pen || 0;
  e.att += avant - pen; e.def += avant - pen; e.pen = pen; e.horsPoste = pen > 0; e.poste = p;
}

// Rioz : en attendant l'effectif réel (étape 3), un effectif fictif dont le gardien titulaire est toi
function equipeRioz(alea, niveau) {
  const eq = genererEquipe('Rioz', 'RIO', niveau || 60, alea), gb = eq.joueurs.find(j => j.poste === 'GB' && j.titulaire);
  gb.nom = 'Cognard'; gb.moi = true; gb.def = Math.max(gb.def, 62);
  return eq;
}
function nouveauDirect(dom, ext, graine) {
  const m = nouveauMatch(dom, ext, graine);
  Object.assign(m, {
    t: 0, iAtt: 0, bloc: -1, fini: false, miTempsFaite: false, attente: null,
    choix: [{ systeme: '6-0', agressivite: 'normale', plan: PLANS_TYPES[0] }, choixAdversaire(m.alea)],
    consigne: 'equilibre', dyn: 0, excl: [[], []], tm: [3, 3], tmMi: [[0, 0], [0, 0]], tmAdvT: -9999,
    effets: [], fil: [], vues: {}, nbSituations: 0, derniereSituation: -9999, tempsForts: 0, dernierTF: -9999, genresVus: [], dernierGenre: null, recupPrec: false, dernierRecup: null,
    serie: 0, blocButs: [0, 0], blocZones: {}, alerteBloc: -1, pireEcart: 0, pireEcart2: 0, journal: [], tfResultats: [], xp: 0,
    parId: {}, passes: {}, encaisses: {}, exclusions: {}
  });
  [dom, ext].forEach((eq, i) => eq.joueurs.forEach(j => { j.energie = 100; j.equipe = i; m.parId[j.id] = j; }));
  m.ajuster = (p, iAtt, j, placee) => ajusterDirect(m, p, iAtt, j, placee);
  return m;
}

const effetsActifs = m => m.effets.filter(e => e.fin > m.t);
function ajouterEffet(m, e, duree) { m.effets.push(Object.assign({ fin: m.t + duree }, e)); }
// Pénalité de fatigue d'une équipe : rien au-dessus de 75 % d'énergie moyenne
const penaliteFatigue = eq => Math.max(0, 75 - moyenne(champ(eq).map(j => j.energie))) * 0.002;
const nbExclus = (m, i) => m.excl[i].filter(f => f > m.t).length;

// Ajuste une possession : fatigue, dynamique, exclusions, consigne, avantage du terrain, décisions en cours
function ajusterDirect(m, p, iAtt, j, placee) {
  const att = iAtt === 0 ? m.dom : m.ext, def = iAtt === 0 ? m.ext : m.dom, signe = iAtt === 0 ? 1 : -1;
  const fa = penaliteFatigue(att), fd = penaliteFatigue(def);
  p.tir += -fa + fd * 0.6; p.pertes += fa * 0.5;
  p.tir += signe * (m.dyn / 100) * 0.05 + signe * (m.bonusDom ?? 0.01) * (m.domicile === false ? -1 : 1); // avantage du terrain (une salle pleine pousse plus)
  const a = nbExclus(m, iAtt), b = nbExclus(m, 1 - iAtt);
  p.tir += (b - a) * 0.07; p.pertes += (a - b) * 0.02;
  const mt = iAtt === 0 && m.maitrise && m.maitrise[m.consigne] != null ? 0.6 + 0.8 * m.maitrise[m.consigne] / 100 : 1; // un système bien installé à l'entraînement rend la consigne plus efficace
  if (iAtt === 0) { const c = CONSIGNES[m.consigne]; p.pertes += c.pertes; p.tir += c.tir * (c.tir > 0 ? mt : 1); }
  // en direct, attaquer le point faible (ou buter sur le point fort) de la défense compte davantage : la tactique se voit au score
  if (placee) { const z = zonePlan(m.choix[iAtt].plan), s = SYSTEMES[m.choix[1 - iAtt].systeme]; if (s.faible.includes(z)) p.tir += (0.06 + (iAtt === 0 ? m.bonusVideo || 0 : 0)) * (iAtt === 0 ? mt : 1); if (s.fort.includes(z)) { p.tir -= 0.04; p.pertes += 0.04; } } // zone fermée : ballons perdus et tirs forcés plutôt que des arrêts en série
  for (const e of effetsActifs(m)) {
    if (e.att !== iAtt) continue;
    if (e.servir && m.parId[e.servir].titulaire && m.alea() < e.part) j = m.parId[e.servir];
    if (e.joueur && e.joueur !== j.id) continue;
    p.tir += e.tir || 0; p.pertes += e.pertes || 0;
  }
  return j;
}

// L'adversaire : change de plan toutes les 10 minutes, fait tourner ses joueurs fatigués, prend un temps mort quand Rioz s'envole
function iaAdversaire(m, lignes) {
  const bloc = Math.floor(m.t / 600);
  if (bloc !== m.bloc) {
    m.bloc = bloc; m.seq = bloc;
    if (bloc === 0) return; // le plan de départ est celui que ton staff a lu avant le match
    const ancienSys = m.choix[1].systeme, n = choixAdversaire(m.alea); m.choix[1].plan = n.plan;
    if (m.alea() < 0.4) m.choix[1].systeme = n.systeme;
    m.choix[1].agressivite = n.agressivite;
    pointStaff(m, lignes, ancienSys);
    for (const j of champ(m.ext)) if (j.energie < 62) { const r = remplacants(m.ext, j.poste)[0]; if (r && r.energie > j.energie + 10) permuter(j, r); }
  }
  const mi = m.t < MI_TEMPS ? 0 : 1;
  if (m.dyn > 42 && m.tm[1] > 0 && m.tmMi[1][mi] < 2 && m.t - m.tmAdvT > 600) {
    m.tm[1]--; m.tmMi[1][mi]++; m.tmAdvT = m.t; m.dyn = 0;
    lignes.push(ligne(m, 'tm', 'neutre', `Temps mort ${m.ext.nom} : ils cassent votre élan`, false, 1));
  }
}

// eq : équipe qui fait l'action (0 Rioz, 1 adversaire, null pour le match) ; sc : le score juste après l'action
const ZONE_BUT = { '9m': ' à 9 m', aile: ' depuis l’aile', pivot: ' au pivot', penetration: ' en pénétration', centre: ' plein centre', croise: ' sur un croisé' };
const profilJ = j => j.att >= j.def + 6 ? 'attaquant' : j.def >= j.att + 6 ? 'défenseur' : 'complet';
// Ce que la défense de Rioz fait face à la zone où ils concluent : 1 la ferme, -1 la laisse, 0 neutre
const faceA = (systeme, zone) => SYSTEMES[systeme].fort.includes(zone) ? 1 : SYSTEMES[systeme].faible.includes(zone) ? -1 : 0;
// Le point du staff toutes les 10 minutes : bilan, nouveau plan adverse, conseil
function pointStaff(m, lignes, ancienSys) {
  if (m.bancReduit && Math.floor(m.t / 600) % 2) { m.blocButs = [0, 0]; m.blocZones = {}; lignes.push(ligne(m, 'staff', 'neutre', 'Tu es dans le but : sans adjoint sur le banc, pas de point du staff cette fois.', false)); return; }
  const [a, b] = m.blocButs, z = Object.entries(m.blocZones).sort((x, y) => y[1] - x[1])[0];
  let txt = `Le staff, 10 dernières minutes : Rioz ${a}, ${m.ext.nom} ${b}.`;
  if (z && z[1] >= 2) txt += ` Ils ont marqué ${z[1]} fois${ZONE_BUT[z[0]]}.`;
  lignes.push(ligne(m, 'staff', 'neutre', txt, true));
  m.blocButs = [0, 0]; m.blocZones = {};
  const lect = lectureAdverse(m), f = faceA(m.choix[0].systeme, lect.zone);
  if (f < 0) lignes.push(Object.assign(ligne(m, 'staff', 'neutre', `Ils changent de plan : ils cherchent maintenant ${lect.attaque}.${m.indices ? ` L’analyste : ${rapportAnalyste(m)}` : ''}`, true), m.indices ? { conseil: 'defense' } : {}));
  else if (m.choix[1].systeme !== ancienSys) {
    const cz = CONSIGNES[m.consigne].plan ? zonePlan(CONSIGNES[m.consigne].plan) : null, s = SYSTEMES[m.choix[1].systeme];
    lignes.push(Object.assign(ligne(m, 'staff', 'neutre', `Leur défense passe en ${lect.defense}.${m.indices ? ` L’analyste : elle souffre sur ${lect.faible}.` : ''}`, true), !m.indices || (cz && s.faible.includes(cz)) ? {} : { conseil: 'consigne' }));
  }
}
const ligne = (m, ic, ton, txt, fort, eq) => ({ min: Math.min(60, Math.floor(m.t / 60) + 1), ic, ton, txt, fort: !!fort, eq: eq == null ? null : eq, sc: m.score.slice() });
const nomJ = (m, j) => j.equipe === 1 ? `${j.nom} (n°${j.num})` : j.nom;

// Une possession jouée et racontée. Renvoie les lignes du fil à afficher.
function avancerDirect(m) {
  if (m.fini || m.attente) return [];
  const lignes = [];
  iaAdversaire(m, lignes);
  const iAtt = m.iAtt, att = iAtt === 0 ? m.dom : m.ext, c = CONSIGNES[m.consigne];
  m.choix[0].plan = c.plan || PLANS_TYPES[m.bloc % PLANS_TYPES.length];
  const [d0, d1] = iAtt === 0 ? c.duree : [24, 38], duree = d0 + m.alea() * (d1 - d0);
  // exclusion : faute du défenseur avant la possession
  const iDef = 1 - iAtt, agr = m.choix[iDef].agressivite;
  let pExcl = 0.024 + (agr === 'agressive' ? 0.02 : agr === 'calme' ? -0.012 : 0);
  for (const e of effetsActifs(m)) if (e.exclusion && e.eq === iDef) pExcl += e.exclusion;
  if (m.alea() < pExcl && nbExclus(m, iDef) < 2) {
    const fautif = smPioche(m.alea, champ(iDef === 0 ? m.dom : m.ext));
    m.excl[iDef].push(m.t + 120); m.exclusions[fautif.id] = (m.exclusions[fautif.id] || 0) + 1;
    lignes.push(ligne(m, 'excl', iDef === 0 ? 'contre' : 'pour', `2 minutes pour ${nomJ(m, fautif)}${smPioche(m.alea, [' (bras tendu)', ' (ceinturage)', '', ' (passage en force défensif)'])}`, true, iDef));
    m.dyn += iDef === 0 ? -5 : 5;
  }
  const tf = declencherTF(m, iAtt); if (tf) { m.attente = tf; return lignes; }
  possession(m, iAtt, m.choix, Math.floor(m.t / 60) + 1);
  const e = m.evenements[m.evenements.length - 1], j = m.parId[e.j];
  if (iAtt === 0 && e.placee) { const c = (m.parConsigne || (m.parConsigne = {}))[m.consigne] || (m.parConsigne[m.consigne] = { n: 0, b: 0 }); c.n++; if (e.type === 'but') c.b++; } // ce que l'analyste a noté
  const gbDef = auPoste(iAtt === 0 ? m.ext : m.dom, 'GB');
  e.sept = (e.type === 'but' || e.type === 'arret') && m.alea() < 0.09;
  if (e.type === 'but') {
    m.encaisses[gbDef.id] = (m.encaisses[gbDef.id] || 0) + 1;
    let passeur = null;
    if (!e.sept && m.alea() < 0.55) { passeur = smPioche(m.alea, champ(att).filter(x => x !== j)); m.passes[passeur.id] = (m.passes[passeur.id] || 0) + 1; }
    const s = m.stats[j.id].buts;
    m.dyn += iAtt === 0 ? 12 : -12; m.serie = iAtt === 0 ? Math.max(1, m.serie + 1) : Math.min(-1, m.serie - 1);
    m.blocButs[iAtt]++;
    const zb = e.placee && !e.sept ? zonePlan(m.choix[iAtt].plan) : null, suf = zb ? ZONE_BUT[zb] : '';
    if (iAtt === 1 && zb) {
      m.blocZones[zb] = (m.blocZones[zb] || 0) + 1;
      if (m.blocZones[zb] >= 3 && m.alerteBloc !== m.bloc && faceA(m.choix[0].systeme, zb) < 1) { m.alerteBloc = m.bloc; m.alerteZone = zb; }
    }
    const txt = e.sept ? `But de ${nomJ(m, j)} sur 7 m` : suf && m.alea() < 0.7 ? `But de ${nomJ(m, j)}${suf}${passeur ? `, passe de ${nomJ(m, passeur)}` : ''}` : passeur ? `But de ${nomJ(m, j)} sur une passe de ${nomJ(m, passeur)}` : iAtt === 1 && s >= 4 ? `But de ${nomJ(m, j)}, encore lui (${s}e)` : smPioche(m.alea, [`But de ${nomJ(m, j)}`, `${nomJ(m, j)} trouve la lucarne`, `${nomJ(m, j)} marque en force`]);
    lignes.push(ligne(m, 'but', iAtt === 0 ? 'pour' : 'contre', txt, true, iAtt));
    if (m.alerteZone) { lignes.push(Object.assign(ligne(m, 'staff', 'neutre', `Le staff : ${m.blocZones[m.alerteZone]} buts${ZONE_BUT[m.alerteZone]} depuis la ${m.bloc * 10}e.${m.indices ? ` L’analyste : ta ${SYSTEMES[m.choix[0].systeme].nom} ne ferme pas cette zone.` : ''}`, true), m.indices ? { conseil: 'defense' } : {})); m.alerteZone = null; }
  } else if (e.type === 'arret') {
    m.dyn += iAtt === 1 ? 7 : -5;
    const gb = m.parId[e.gb], moi = iAtt === 1 && gb.moi;
    const txt = e.sept ? `${nomJ(m, gb)} arrête le 7 m de ${nomJ(m, j)} !` : moi ? smPioche(m.alea, [`Arrêt de ${gb.nom} à bout portant !`, `Parade de ${gb.nom} sur le tir de ${nomJ(m, j)}`, `${gb.nom} ferme son angle`]) : `Arrêt de ${nomJ(m, gb)} devant ${nomJ(m, j)}`;
    if (moi || e.sept) lignes.push(ligne(m, 'arret', iAtt === 1 ? 'pour' : 'contre', txt, true, 1 - iAtt)); // le fil ne garde que l'important
  } else if (e.type === 'poteau') {
    if (m.alea() < 0.25) lignes.push(ligne(m, 'rate', 'neutre', `Poteau pour ${nomJ(m, j)}`, false, iAtt));
  } else if (e.type === 'perte') {
    m.dyn += iAtt === 0 ? -4 : 4;
    if (m.alea() < 0.15) lignes.push(ligne(m, 'perte', 'neutre', iAtt === 0 ? smPioche(m.alea, [`Perte de balle de ${j.nom}`, `Passage en force de ${j.nom}`, `Marcher sifflé contre ${j.nom}`]) : `Ballon récupéré sur ${nomJ(m, j)}`, false, 0));
  }
  m.dyn = Math.max(-100, Math.min(100, m.dyn * 0.96));
  // énergie : les joueurs sur le terrain s'usent, les remplaçants récupèrent
  const minutes = duree / 60;
  for (const [i, eq] of [[0, m.dom], [1, m.ext]]) {
    let f = i === 0 ? c.fatigue : 1;
    for (const x of effetsActifs(m)) if (x.fatigue && x.eq === i) f *= x.fatigue;
    for (const p of eq.joueurs) if (p.poste !== 'GB') p.energie = p.titulaire ? Math.max(5, p.energie - minutes * 1.05 * f) : Math.min(100, p.energie + minutes * 2);
  }
  const avant = m.t; m.t += duree; m.iAtt = 1 - iAtt;
  const ecart = m.score[0] - m.score[1];
  m.pireEcart = Math.min(m.pireEcart, ecart); if (m.t > MI_TEMPS) m.pireEcart2 = Math.min(m.pireEcart2, ecart);
  if (avant < MI_TEMPS && m.t >= MI_TEMPS) { m.t = MI_TEMPS; m.iAtt = 1; m.excl = [[], []]; m.attente = { type: 'mitemps' }; lignes.push(ligne(m, 'mt', 'neutre', `Mi-temps : ${m.score[0]} · ${m.score[1]}`, true)); return lignes; }
  if (m.t >= DUREE_MATCH) { m.t = DUREE_MATCH; m.fini = true; finDirect(m); lignes.push(ligne(m, 'fin', 'neutre', `Fin du match : ${m.score[0]} · ${m.score[1]}`, true)); return lignes; }
  // une récupération de Rioz ouvre la porte à une contre-attaque jouable à la possession suivante
  m.recupPrec = iAtt === 1 && (e.type === 'arret' || e.type === 'perte'); m.dernierRecup = e.type;
  // une situation de décision, de temps en temps
  if (m.nbSituations < 3 && m.t - m.derniereSituation > 480 && m.alea() < 0.3) {
    for (const s of SITUATIONS) {
      if (m.vues[s.id]) continue;
      const ctx = s.quand(m); if (!ctx) continue;
      m.vues[s.id] = true; m.nbSituations++; m.derniereSituation = m.t;
      m.attente = { type: 'situation', id: s.id, ctx }; break;
    }
  }
  return lignes;
}

// ---------- Le banc ----------
const tmPossible = m => m.tm[0] > 0 && m.tmMi[0][m.t < MI_TEMPS ? 0 : 1] < 2 && !m.fini;
function tempsMort(m, message) {
  if (!tmPossible(m) || !MESSAGES_TM[message]) return null;
  m.tm[0]--; m.tmMi[0][m.t < MI_TEMPS ? 0 : 1]++; m.dyn = Math.max(0, m.dyn);
  if (message === 'respirer') for (const j of m.dom.joueurs) j.energie = Math.min(100, j.energie + 10);
  if (message === 'attaquer') ajouterEffet(m, { att: 0, tir: 0.05 }, 300);
  if (message === 'defendre') ajouterEffet(m, { att: 1, tir: -0.05 }, 300);
  return ligne(m, 'tm', 'neutre', `Temps mort Rioz : « ${MESSAGES_TM[message].nom} »`, false, 0);
}
function changer(m, idSortant, idEntrant) {
  const s = m.parId[idSortant], e = m.parId[idEntrant];
  if (!s || !e || !s.titulaire || e.titulaire || !peutJouer(e, s.poste)) return null;
  permuter(s, e);
  return ligne(m, 'chg', 'neutre', `${e.nom} entre à la place de ${s.nom}`, false, 0);
}
function choisirDefense(m, systeme) { if (!SYSTEMES[systeme] || m.choix[0].systeme === systeme) return null; m.choix[0].systeme = systeme; return ligne(m, 'chg', 'neutre', `Rioz passe en défense ${SYSTEMES[systeme].nom}`, false, 0); }
function choisirConsigne(m, cle) { if (!CONSIGNES[cle] || m.consigne === cle) return null; m.consigne = cle; return ligne(m, 'chg', 'neutre', `Consigne : ${CONSIGNES[cle].nom.toLowerCase()}`, false, 0); }
// Ce que ton staff lit de leur jeu : la zone où ils concluent, le point faible de leur défense
// Le système de défense qui ferme une zone (pour les conseils de l'analyste vidéo)
const systemeQuiFerme = zone => { const k = Object.keys(SYSTEMES).find(x => SYSTEMES[x].fort.includes(zone)); return k ? SYSTEMES[k].nom : '6-0'; };
// L'analyste vidéo ne donne pas la solution : il rapporte nos attaques placées, consigne par consigne
function rapportAnalyste(m) {
  const l = Object.entries(m.parConsigne || {}).filter(([, c]) => c.n >= 2).map(([k, c]) => `${CONSIGNES[k].nom.toLowerCase()} ${c.b} but${c.b > 1 ? 's' : ''} sur ${c.n}`);
  return l.length ? `nos attaques placées, ${l.join(', ')}.` : 'pas encore assez d’attaques placées pour juger.';
}
function lectureAdverse(m) {
  const z = zonePlan(m.choix[1].plan), s = SYSTEMES[m.choix[1].systeme];
  return { attaque: LECTURE_ZONE[z], zone: z, defense: s.nom === 'Individuelle' ? 'individuelle' : s.nom, faible: s.faible.map(x => LECTURE_ZONE[x]).join(' et ') || 'les duels', fort: s.fort.map(x => LECTURE_ZONE[x]).join(' et ') || 'rien de précis' };
}

// ---------- Temps fort et situations ----------
// ---------- Temps forts jouables : 3 par match, choisis selon le contexte, jamais deux fois le même ----------
const GENRES_TF = {
  contre_attaque: { camp: 'att', titre: 'Contre-attaque !', court: 'Contre-attaque' },
  sept_tireur: { camp: 'att', titre: 'Penalty à 7 m', court: '7 m' },
  suspension: { camp: 'att', titre: 'Tir en suspension', court: 'Suspension' },
  pivot: { camp: 'att', titre: 'Le jeu avec le pivot', court: 'Pivot' },
  kungfu: { camp: 'att', titre: 'Kung-fu à l’aile', court: 'Kung-fu' },
  sept_gb: { camp: 'gb', titre: '7 m contre toi', court: '7 m adverse' },
  neuf_gb: { camp: 'gb', titre: 'Tir de loin', court: 'Tir de loin' },
  duel_gb: { camp: 'gb', titre: 'Face-à-face', court: 'Face-à-face' },
  interception: { camp: 'def', titre: 'Interception', court: 'Interception' },
  contre: { camp: 'def', titre: 'Le contre', court: 'Contre' }
};
const CHANCE_TF = { att: 0.5, gb: 0.33, def: 0.42 }; // réussite quand on laisse filer sans jouer
const chanceTF = m => CHANCE_TF[(GENRES_TF[m.attente && m.attente.genre] || GENRES_TF.contre_attaque).camp];
function candidatsTF(m, iAtt) {
  const c = m.consigne, z = zonePlan(m.choix[1].plan), sys = m.choix[0].systeme, agr = m.choix[0].agressivite;
  const w = iAtt === 0 ? {
    contre_attaque: m.recupPrec ? 4 * (m.bonusTF || 1) * (c === 'vite' ? 1.5 : 1) : 0,
    suspension: 1 + (c === 'neuf' ? 2.5 : 0),
    pivot: 0.8 + (c === 'pivot' ? 2.5 : 0) + (c === 'placee' ? 0.6 : 0),
    kungfu: 0.5 + (c === 'aile' ? 2.5 : 0),
    sept_tireur: 0.9
  } : {
    sept_gb: 0.9,
    neuf_gb: 0.8 + (z === '9m' || z === 'croise' ? 2.5 : 0),
    duel_gb: 0.6 + (z === 'aile' ? 2.5 : 0),
    interception: 0.4 + (sys === '3-2-1' || sys === 'individuelle' ? 2 : 0) + (agr === 'agressive' ? 1 : 0),
    contre: 0.5 + (sys === '6-0' || sys === '4-2' ? 1.2 : 0) + (z === '9m' ? 1 : 0)
  };
  for (const g of Object.keys(w)) if (m.genresVus.includes(g)) w[g] = 0;
  return w;
}
function declencherTF(m, iAtt) {
  if (m.tempsForts >= 3 || m.t < 240 || m.t > DUREE_MATCH - 150 || (m.t > MI_TEMPS - 100 && m.t < MI_TEMPS) || m.t - m.dernierTF < 540) return null;
  const reste = 3 - m.tempsForts, tempsReste = DUREE_MATCH - 150 - m.t;
  let p = tempsReste < reste * 620 ? 0.45 : 0.06;
  if (iAtt === 0 && m.recupPrec) p = Math.max(p, Math.min(0.5, 0.14 * (m.bonusTF || 1)));
  if (m.alea() >= p) return null;
  const w = candidatsTF(m, iAtt), cles = Object.keys(w).filter(k => w[k] > 0), tot = cles.reduce((a, k) => a + w[k], 0);
  if (!tot) return null;
  let r = m.alea() * tot, genre = cles[cles.length - 1];
  for (const k of cles) { r -= w[k]; if (r <= 0) { genre = k; break; } }
  return construireTF(m, genre);
}
function construireTF(m, genre) {
  const R = m.dom, E = m.ext, gbR = auPoste(R, 'GB'), gbE = auPoste(E, 'GB');
  const pick = (eq, postes) => { const l = champ(eq).filter(j => postes.includes(j.poste)); return smPioche(m.alea, l.length ? l : champ(eq)); };
  const meilleur = eq => champ(eq).reduce((a, b) => b.att > a.att ? b : a);
  let j, adv = null, passeur = null, ctx;
  if (genre === 'contre_attaque') { j = pick(R, ['AG', 'AD']); ctx = m.dernierRecup === 'arret' ? `${gbR.nom} arrête et relance, ${j.nom} part seul à l’aile` : `Ballon volé, ${j.nom} part seul à l’aile`; }
  else if (genre === 'sept_tireur') { j = meilleur(R); ctx = `Faute dans la zone : ${j.nom} prend le 7 m`; }
  else if (genre === 'suspension') { j = pick(R, ['ARG', 'ARD']); ctx = `${j.nom} prend son élan face au bloc`; }
  else if (genre === 'pivot') { j = pick(R, ['PIV']); passeur = pick(R, ['DC']); ctx = `${passeur.nom} fixe la défense, ${j.nom} se bat au pivot`; }
  else if (genre === 'kungfu') { j = pick(R, ['AG', 'AD']); passeur = pick(R, ['DC', 'ARG', 'ARD']); ctx = `${passeur.nom} lève les yeux : ${j.nom} plonge dans la zone`; }
  else if (genre === 'sept_gb') { adv = meilleur(E); j = gbR; ctx = `7 m pour ${E.court} : ${nomJ(m, adv)} face à ${gbR.nom}`; }
  else if (genre === 'neuf_gb') { adv = pick(E, ['ARG', 'ARD', 'DC']); j = gbR; ctx = `${nomJ(m, adv)} arme de loin, ${gbR.nom} dans ses buts`; }
  else if (genre === 'duel_gb') { adv = pick(E, ['AG', 'AD']); j = gbR; ctx = `${nomJ(m, adv)} s’échappe seul face à ${gbR.nom}`; }
  else if (genre === 'interception') { j = pick(R, ['ARG', 'ARD', 'DC']); adv = pick(E, ['ARG', 'ARD', 'DC']); ctx = `${E.court} fait tourner le ballon, ${j.nom} guette la passe`; }
  else { j = pick(R, ['DC', 'ARG', 'ARD']); adv = pick(E, ['ARG', 'ARD', 'DC']); ctx = `${nomJ(m, adv)} monte au tir, ${j.nom} lève les bras`; }
  return { type: 'tf', genre, joueur: j.id, adv: adv && adv.id, passeur: passeur && passeur.id, gb: gbR.id, gbAdv: gbE.id, contexte: ctx,
    ailier: j.id, relanceur: gbR.id, vol: m.dernierRecup !== 'arret' };
}
const TEXTES_TF = {
  contre_attaque: [(j) => `Contre-attaque conclue par ${j} !`, (j) => `Contre-attaque de ${j} manquée`],
  sept_tireur: [(j) => `${j} transforme le 7 m`, (j) => `${j} manque son 7 m`],
  suspension: [(j) => `${j} fusille le gardien en suspension !`, (j) => `Le tir en suspension de ${j} est arrêté`],
  pivot: [(j, a, p) => `${j} pivote et marque, servi par ${p}`, (j) => `${j} est repoussé au pivot`],
  kungfu: [(j) => `Kung-fu réussi : ${j} marque en l’air !`, (j) => `Le kung-fu de ${j} ne passe pas`],
  sept_gb: [(j, a) => `${j} arrête le 7 m de ${a} !`, (j, a) => `${a} transforme le 7 m`],
  neuf_gb: [(j, a) => `${j} détourne le tir de loin de ${a}`, (j, a) => `But de loin de ${a}`],
  duel_gb: [(j, a) => `${j} gagne le face-à-face devant ${a} !`, (j, a) => `${a} gagne son duel`],
  interception: [(j) => `Interception de ${j} !`, (j, a) => `${a} profite de la sortie de ${j}`],
  contre: [(j, a) => `Contre de ${j} sur le tir de ${a} !`, (j, a) => `${a} trouve la faille malgré le contre`]
};
function resoudreTF(m, reussi) {
  const a = m.attente; if (!a || a.type !== 'tf') return null;
  const genre = GENRES_TF[a.genre] ? a.genre : 'contre_attaque', g = GENRES_TF[genre];
  const j = m.parId[a.joueur || a.ailier], adv = a.adv ? m.parId[a.adv] : null, gb = m.parId[a.gb || a.relanceur] || auPoste(m.dom, 'GB'), passeur = a.passeur ? m.parId[a.passeur] : null;
  const gbE = m.parId[a.gbAdv] || auPoste(m.ext, 'GB');
  m.attente = null; m.tempsForts++; m.dernierTF = m.t; m.genresVus.push(genre); m.dernierGenre = genre; m.recupPrec = false; m.tfResultats.push(!!reussi);
  m.t += genre === 'contre_attaque' ? 8 : 22;
  const min = Math.floor(m.t / 60) + 1, [ok, ko] = TEXTES_TF[genre], nj = j.nom, na = adv ? nomJ(m, adv) : '', np = passeur ? passeur.nom : '';
  if (g.camp === 'att') {
    m.iAtt = 1; noter(m, j, 'tirs');
    if (reussi) {
      noter(m, j, 'buts'); m.score[0]++; m.blocButs[0]++; m.dyn = Math.min(100, m.dyn + 15); m.serie = Math.max(1, m.serie + 1);
      m.encaisses[gbE.id] = (m.encaisses[gbE.id] || 0) + 1; if (passeur) m.passes[passeur.id] = (m.passes[passeur.id] || 0) + 1;
      m.evenements.push({ min, eq: 0, type: 'but', j: j.id, tf: true });
      return ligne(m, 'but', 'pour', ok(nj, na, np), true, 0);
    }
    noter(m, gbE, 'arrets'); m.dyn -= 3; m.evenements.push({ min, eq: 0, type: 'arret', j: j.id, gb: gbE.id, tf: true });
    return ligne(m, 'rate', 'neutre', ko(nj, na, np), true, 0);
  }
  m.iAtt = 0;
  if (reussi) {
    if (g.camp === 'gb') { noter(m, gb, 'arrets'); noter(m, adv, 'tirs'); m.evenements.push({ min, eq: 1, type: 'arret', j: adv.id, gb: gb.id, tf: true }); }
    else m.evenements.push({ min, eq: 1, type: 'perte', j: adv.id, tf: true });
    m.dyn = Math.min(100, m.dyn + 10);
    return ligne(m, g.camp === 'gb' ? 'arret' : 'perte', 'pour', ok(nj, na, np), true, 0);
  }
  noter(m, adv, 'tirs'); noter(m, adv, 'buts'); m.score[1]++; m.blocButs[1]++; m.encaisses[gb.id] = (m.encaisses[gb.id] || 0) + 1;
  m.dyn = Math.max(-100, m.dyn - 10); m.serie = Math.min(-1, m.serie - 1);
  m.evenements.push({ min, eq: 1, type: 'but', j: adv.id, tf: true });
  return ligne(m, 'but', 'contre', ko(nj, na, np), true, 1);
}
function choisirSituation(m, iOption) {
  const a = m.attente; if (!a || a.type !== 'situation') return null;
  const s = SITUATIONS.find(x => x.id === a.id), o = s.options[iOption]; if (!o || (o.possible && !o.possible(m))) return null;
  m.attente = null;
  const txt = o.effet(m, a.ctx) || o.titre;
  m.journal.push({ min: Math.floor(m.t / 60) + 1, situation: s.id, choix: o.titre, txt });
  return ligne(m, 'decision', 'neutre', txt, true, 0);
}
const reprendre = m => { if (m.attente && m.attente.type === 'mitemps') { m.attente = null; m.miTempsFaite = true; } };

// ---------- Fin de match : notes, journal, expérience de ton gardien ----------
// Notes façon presse : un bon match vers 7, un très grand vers 8, 9 presque jamais
const notePresse = n => Math.round(Math.max(3, Math.min(9.5, n > 7.5 ? 7.5 + (n - 7.5) * 0.5 : n)) * 10) / 10;
function notesMatch(m) {
  const l = [], resultat = m.score[0] > m.score[1] ? 0.3 : m.score[0] < m.score[1] ? -0.3 : 0;
  for (const j of m.dom.joueurs) {
    const s = m.stats[j.id] || { buts: 0, tirs: 0, arrets: 0, pertes: 0 }, pd = m.passes[j.id] || 0, ex = m.exclusions[j.id] || 0;
    if (j.poste === 'GB') {
      const enc = m.encaisses[j.id] || 0, tirs = s.arrets + enc; if (tirs < 5) continue;
      const pct = s.arrets / tirs;
      l.push({ j, note: notePresse(5.8 + (pct - 0.33) * 11 + resultat), ligne: `${s.arrets} arrêts, ${Math.round(pct * 100)} %` });
    } else {
      if (!s.tirs && !pd && !s.pertes) continue;
      const note = notePresse(5.8 + s.buts * 0.2 - (s.tirs - s.buts) * 0.15 + pd * 0.12 - s.pertes * 0.2 - ex * 0.3 + resultat);
      const morceaux = [`${s.buts} but${s.buts > 1 ? 's' : ''} sur ${s.tirs}`]; if (pd) morceaux.push(`${pd} passe${pd > 1 ? 's' : ''} déc.`); if (ex) morceaux.push(`${ex * 2} min`);
      l.push({ j, note, ligne: morceaux.join(', ') });
    }
  }
  return l.sort((a, b) => b.note - a.note);
}
function finDirect(m) {
  const [a, b] = m.score, gb = m.dom.joueurs.find(j => j.moi), s = gb && m.stats[gb.id] || { arrets: 0 };
  m.xp = (a > b ? 40 : a === b ? 20 : 8) + s.arrets * 6 + m.tfResultats.filter(Boolean).length * 15 + m.journal.length * 5;
}
// Le titre du journal local, selon le scénario du match
function gazette(m) {
  const [a, b] = m.score, adv = m.ext.nom, d = a - b, notes = notesMatch(m), heros = notes[0], moi = notes.find(n => n.j.moi);
  let titre;
  if (d > 0 && m.pireEcart2 <= -3) titre = `Rioz renverse ${adv} dans un final fou`;
  else if (d >= 6) titre = smPioche(m.alea, [`Rioz déroule face à ${adv}`, `Démonstration riolaise contre ${adv}`]);
  else if (d > 0) titre = `Rioz s’impose sur le fil face à ${adv}`;
  else if (d === 0) titre = `Rioz et ${adv} se quittent dos à dos`;
  else if (d >= -2) titre = `Rioz tombe de peu face à ${adv}`;
  else titre = `Soirée difficile pour Rioz face à ${adv}`;
  const debut = d > 0 && m.pireEcart2 <= -3 ? `Mené de ${-m.pireEcart2} buts en deuxième mi-temps, le Pays Riolais s’impose` : d > 0 ? 'Le Pays Riolais l’emporte' : d === 0 ? (m.coupe ? 'Le Pays Riolais arrache le nul' : 'Le Pays Riolais partage les points') : 'Le Pays Riolais s’incline';
  const merite = !heros ? '' : d < 0 ? (heros.j.moi ? `malgré un ${heros.j.nom} intraitable` : `malgré ${heros.j.nom} (${heros.ligne})`) : heros.j.moi ? `grâce à un ${heros.j.nom} intraitable` : `porté par ${heros.j.nom} (${heros.ligne})`;
  let chapeau = `${debut} ${a}-${b}${merite ? ' ' + merite : ''}.`;
  const dec = m.journal[m.journal.length - 1];
  if (dec) chapeau += ` Le tournant ? À la ${dec.min}e, le coach a tranché : ${dec.txt.charAt(0).toLowerCase() + dec.txt.slice(1)}.`;
  else if (moi && !heros.j.moi) chapeau += ` Dans les buts, ${moi.j.nom} signe ${moi.ligne}.`;
  return { titre, chapeau, notes: notes.slice(0, 4).concat(moi && notes.indexOf(moi) >= 4 ? [moi] : []) };
}

// Match en direct sans joueur humain : chaque attente reçoit une réponse automatique (tests, robots)
function simulerDirect(dom, ext, graine, joueur) {
  const m = nouveauDirect(dom, ext, graine);
  let garde = 0;
  while (!m.fini && garde++ < 1000) {
    avancerDirect(m);
    if (!m.attente) continue;
    if (m.attente.type === 'mitemps') reprendre(m);
    else if (m.attente.type === 'tf') resoudreTF(m, joueur ? joueur.tf(m) : m.alea() < chanceTF(m));
    else if (m.attente.type === 'situation') choisirSituation(m, joueur ? joueur.situation(m) : 0);
  }
  return m;
}
