// La partie : la semaine (hub), la préparation du vendredi, le bilan du dimanche,
// l'effectif, le classement et ta fiche de gardien. Barre du bas : Semaine, Effectif, Classement, Moi.

let P = null; // la partie en cours
const virgule = (x, n = 1) => (+x).toFixed(n).replace('.', ',');
const dateCourte = iso => new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long' }).format(new Date(iso + 'T12:00:00'));
const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
const ICONES_NAV = {
  semaine: '<path d="M4 6h16M4 12h16M4 18h10"/>', effectif: '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M14 20c.3-2.6 1.6-4.5 3-4.5 2 0 4 2 4 4.5"/>',
  classement: '<path d="M5 20V10M12 20V4M19 20v-7"/>', club: '<path d="M3 21V9l9-6 9 6v12"/><path d="M9 21v-6h6v6"/>', moi: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/>'
};
function sauver() { sauverPartie(P); }
// Zones du classement : montée, barrage, descente selon la division
function zoneClassement(i, n) {
  const k = DIV_ORDRE.indexOf(divisionDe(P)), haut = k < DIV_ORDRE.length - 1, bas = k > 0;
  return haut && i === 0 ? ' montee' : haut && i === 1 ? ' barrage' : bas && i === n - 1 ? ' descente' : bas && i === n - 2 ? ' barrage' : '';
}
function legendeClassement() {
  const k = DIV_ORDRE.indexOf(divisionDe(P)), l = [];
  if (k < DIV_ORDRE.length - 1) l.push(`<i class="leg montee"></i> montée en ${NOMS_DIV[DIV_ORDRE[k + 1]]}`);
  if (k < DIV_ORDRE.length - 1 || k > 0) l.push('<i class="leg barrage"></i> barrage');
  if (k > 0) l.push(`<i class="leg descente"></i> descente en ${NOMS_DIV[DIV_ORDRE[k - 1]]}`);
  return l.join(' · ');
}
// Logos des clubs (repris de l'appli de stats de Mathieu, logos/<club>.png)
const LOGOS_FFHB = 'https://media-logos-clubs.ffhandball.fr/64/'; // logos officiels des clubs des autres divisions, mis en cache par le service worker
const initialesClub = id => ((clubParId(id, P) || {}).court || '?').replace(/[^A-ZÀ-Ý]/g, '').slice(0, 2);
const monoClub = (id, taille) => `<span class="logo-club logo-mono" style="width:${taille}px;height:${taille}px;font-size:${Math.round(taille * 0.36)}px" aria-hidden="true">${esc(initialesClub(id))}</span>`;
const blason = (id, taille) => {
  if (POULE_HON.clubs.some(c => c.id === id)) return `<img class="logo-club" src="logos/${id}.png" width="${taille}" height="${taille}" alt="" loading="lazy" decoding="async">`;
  const c = clubDonnees(id);
  if (c && c.logo) return `<img class="logo-club" src="${LOGOS_FFHB}${encodeURIComponent(c.logo)}" width="${taille}" height="${taille}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.outerHTML=monoClub('${id}', ${taille})">`;
  return monoClub(id, taille);
};
const nomTour = t => t.nom.charAt(0).toUpperCase() + t.nom.slice(1);
const lieuMatch = mj => mj.neutre ? 'terrain neutre' : mj.domicile ? 'à Rioz' : 'à ' + mj.club.ville;
// Radar des 6 attributs de ton gardien
function radarGardien() {
  const cles = Object.keys(ATTR_GB), n = cles.length, R = 92, cx = 120, cy = 110, pt = (i, v) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n, r = R * Math.max(0, (v - 30) / 69); return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
  const grille = [50, 70, 90].map(v => `<polygon points="${cles.map((_, i) => pt(i, v).join(',')).join(' ')}" class="radar-grille"/>`).join('');
  const forme = cles.map((a, i) => pt(i, attrMoi(P, a)).map(x => x.toFixed(1)).join(',')).join(' ');
  const noms = cles.map((a, i) => { const [x, y] = pt(i, 108); return `<text x="${x.toFixed(0)}" y="${(y + 4).toFixed(0)}" text-anchor="middle" class="radar-nom">${ATTR_GB[a].nom.replace('Jets de ', '')}</text>`; }).join('');
  return `<svg class="radar" viewBox="0 0 240 222" role="img" aria-label="Profil de gardien">${grille}${cles.map((_, i) => `<line x1="${cx}" y1="${cy}" x2="${pt(i, 99)[0].toFixed(1)}" y2="${pt(i, 99)[1].toFixed(1)}" class="radar-grille"/>`).join('')}<polygon points="${forme}" class="radar-forme"/>${noms}</svg>`;
}
const noteGlobale = j => j.gb ? (j.moi ? noteGardien(P) : j.def) : Math.round((j.att * 2 + j.def * 2 + j.phy) / 5);
const pastilleNote = v => `<b class="note-ronde ${v >= 75 ? 'or' : v >= 65 ? 'argent' : 'bronze'}">${v}</b>`;
function demarrerPartie(nouvelle) {
  if (nouvelle || !(P = chargerPartie())) { P = nouvellePartie(Date.now() % 1e9); P.tuto = nouveauTuto(); P.debloque = {}; sauver(); }
  ecranSemaine();
}

// ---------- Coquille : bandeau, contenu, barre du bas ----------
function coquille(onglet, contenu, actions) {
  ambianceSalle(false); // on quitte le match : la salle se tait
  const r = rangRioz(P), j = Math.min(P.journee, NB_JOURNEES), alerte = P.moi.points || P.moi.talentAChoisir;
  app().innerHTML = `
    <header class="bandeau-club">${blason('rioz', 34)}<div class="bc-nom"><b>PAYS RIOLAIS HB</b><span>${P.coupe && P.coupe.semaine && !P.finie && tourCoupe(P) ? `Coupe de France régionale · ${esc(tourCoupe(P).nom)}` : enPresaison(P) ? `Présaison · semaine ${P.journee + 2} sur 2` : `${nomDivision(P)} · saison ${P.saison} · journée ${j} sur ${NB_JOURNEES}`}</span></div>
      <div class="bc-rang"><b>${P.classement.rioz.J ? r + (r === 1 ? 'er' : 'e') : '-'}</b><span>${euros(P.club.budget)}</span></div></header>
    <div class="liseré-rayé"></div>
    <main class="jeu" id="jeu">${contenu}</main>
    ${actions ? `<div class="actions-jeu">${actions}</div>` : ''}
    <nav class="nav-bas">${['semaine', 'effectif', 'club', 'classement', 'moi'].map(o => `<button type="button" data-nav="${o}" class="${o === onglet ? 'on' : ''}${o !== 'semaine' && !ouvert(o) ? ' verrou' : ''}" ${o !== 'semaine' && !ouvert(o) ? 'disabled aria-disabled="true"' : ''}><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">${ICONES_NAV[o]}</svg>${{ semaine: 'Semaine', effectif: 'Effectif', club: 'Club', classement: 'Classement', moi: 'Moi' }[o]}${o === 'moi' && alerte ? '<i class="pastille"></i>' : ''}</button>`).join('')}</nav>`;
  document.querySelectorAll('[data-nav]').forEach(b => b.onclick = () => ({ semaine: ecranSemaine, effectif: ecranEffectif, club: () => ecranClub(), classement: ecranClassement, moi: ecranMoi })[b.dataset.nav]());
}

// ---------- La semaine ----------
function ecranSemaine() {
  if (P.finie) return ecranFinSaison();
  const mj = matchDuWeekend(P), c = mj.club, r = rapportAdverse(P, mj.adv), rr = rangRioz(P), jour = JOURS[P.jour], moi = P.moi;
  const joue = P.classement.rioz.J > 0, chances = chancesTitre(P);
  const jours = JOURS.map((x, i) => `<li class="${i < P.jour ? 'fait' : i === P.jour ? 'auj' : ''}"><b>${x.c}</b><span>${i < P.jour ? '✓' : x.court}</span></li>`).join('');
  const seance = P.derniereSeance && P.jour > 0 && P.jour < 4 ? `<section class="carte accent-bleu"><p class="surtitre bleu">DERNIÈRE SÉANCE · ${esc(SEANCES[P.derniereSeance.theme].nom.toUpperCase())}</p>
      <p class="texte">${P.derniereSeance.progres.length ? P.derniereSeance.progres.slice(0, 4).map(g => `${esc(g.nom)} <b>+${g.n} ${g.attr === 'att' ? 'ATT' : g.attr === 'def' ? 'DEF' : g.attr === 'phy' ? 'PHY' : esc(ATTR_GB[g.attr] ? ATTR_GB[g.attr].nom : g.attr)}</b>`).join(' · ') + (P.derniereSeance.progres.length > 4 ? ` · et ${P.derniereSeance.progres.length - 4} autres` : '') : 'Pas de progrès visible cette fois, mais l’XP s’accumule.'}</p></section>` : '';
  const pt = P.club.dernierPoint, h = humeurBureau(P);
  const club = P.jour === 0 ? `<section class="carte accent-orange"><p class="surtitre rouge">LUNDI · LE POINT DU CLUB</p><p class="texte">${esc(mj.coupe ? messageCoupe(mj) : messageBureau(rr, joue))}</p>
      <div class="point-club"><div><b class="${pt && pt.total < 0 ? 'rouge' : 'vert'}">${pt ? (pt.total > 0 ? '+' : '') + euros(pt.total) : '-'}</b><span>${pt && pt.j ? 'cette semaine' : 'avant la saison'}</span></div><div><b>${euros(P.club.budget)}</b><span>budget</span></div><div><b class="humeur ${h.cle}">${h.nom}</b><span>le bureau</span></div></div>
      ${P.club.offres.length ? `<p class="aide-compo">${pluriel(P.club.offres.length, 'offre')} de sponsor sur la table.</p>` : ''}<button type="button" class="chip" id="vers-club">Gérer le club</button></section>` : '';
  const cta = {
    club: ['Passer à mardi', () => { jourSuivant(P); sauver(); ecranSemaine(); }],
    entr: [`${jour.nom} : choisir la séance`, ecranSeances],
    prepa: ['Préparer le match', ecranPrepa],
    match: ['Jouer le match', () => jouerMatchSaison()],
    bilan: ['Voir le bilan du match', ecranBilan]
  }[jour.etape];
  coquille('semaine', `
    <ol class="jours">${jours}</ol>
    <button type="button" class="salle-mini" id="salle-mini" aria-label="Ouvrir le club">${sceneSalle(P, 112)}</button>
    <section class="affiche-match">
      <svg class="am-sol" viewBox="0 0 358 170" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path d="M104 170 A75 30 0 0 1 254 170" fill="#F07F2E"/><path d="M58 170 A121 46 0 0 1 300 170" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="8 6" opacity="0.55"/><path d="M104 170 A75 30 0 0 1 254 170" fill="none" stroke="#fff" stroke-width="2"/><path d="M161 170 H197" stroke="#fff" stroke-width="6"/><path d="M161 170 H197" stroke="#D7262E" stroke-width="6" stroke-dasharray="6 6"/></svg>
      <p class="surtitre">${mj.coupe ? `<span class="tag-coupe">COUPE DE FRANCE</span> ${esc(mj.tour.nom.toUpperCase())}` : mj.amical ? '<span class="tag-coupe amical">MATCH AMICAL</span>' : `J${mj.j}`} · ${esc(JOURS[4].nom.toUpperCase())} ${esc(dateCourte(mj.date).toUpperCase())} · ${esc(lieuMatch(mj).toUpperCase())}</p>
      <div class="am-face"><div>${blason('rioz', 46)}<b>RIOZ</b>${joue && !mj.coupe ? `<span>${rr}${rr === 1 ? 'er' : 'e'}</span>` : ''}</div><em>${mj.neutre ? 'contre' : mj.domicile ? 'reçoit' : 'chez'}</em><div>${blason(mj.adv, 46)}<b>${esc(c.court)}</b>${mj.coupe ? `<span>${esc(r.region === 'Bourgogne-Franche-Comté' || !r.region ? (r.rang ? nomDivision(P) : 'BFC') : r.region)}</span>` : joue ? `<span>${r.rang}${r.rang === 1 ? 'er' : 'e'}</span>` : ''}</div></div>
      <p class="am-danger">Leur danger : <b>${esc((r.danger.prenom + ' ' + r.danger.nom).trim())}</b>, ${r.parMatch} buts par match</p>
      ${mj.amical ? '<p class="am-danger">Match de préparation : il ne compte pas au classement.</p>' : mj.coupe ? `<p class="am-danger">${P.coupe.enchainer ? 'Deuxième match de la journée. ' : ''}Match sec : en cas d’égalité, tirs au but.</p>` : `<p class="chances"><b>${chances} %</b> de chances de finir premier</p>`}</section>
    ${club}${seance}${cartesVie()}
    <button type="button" class="carte moi-mini" id="vers-moi"><span class="maillot-mini"><b>1</b></span><span class="mm-corps"><span class="surtitre">MON GARDIEN · NIV. ${moi.niveau}${moi.points ? ` · ${pluriel(moi.points, 'point')} à répartir` : ''}${moi.talentAChoisir ? ' · talent à choisir' : ''}</span>
      <span class="ligne-moi"><b>M. Cognard</b><span>note ${noteGardien(P)}</span></span><i class="barre-xp"><i style="width:${Math.round(moi.xp / xpNiveau(moi.niveau) * 100)}%"></i></i><small>${moi.xp} / ${xpNiveau(moi.niveau)} XP</small></span></button>`,
    `<button class="btn principal" type="button" id="cta">${esc(cta[0])}</button>${jour.etape === 'match' && !enPresaison(P) ? '<button class="btn lien" type="button" id="simuler">Simuler le match sans le jouer</button>' : ''}`);
  document.getElementById('cta').onclick = cta[1];
  document.getElementById('vers-moi').onclick = ecranMoi;
  document.getElementById('salle-mini').onclick = () => ecranClub();
  const vc = document.getElementById('vers-club'); if (vc) vc.onclick = () => ecranClub();
  const sim = document.getElementById('simuler'); if (sim) sim.onclick = () => { appliquerMatch(P, simulerMatchRioz(P)); sauver(); ecranBilan(); };
  lierCartesVie();
  guider('semaine');
}
function messageCoupe(mj) {
  const t = mj.tour.id;
  if (t === 't1') return `Week-end de Coupe de France : le tirage a envoyé Rioz ${mj.neutre ? 'sur terrain neutre' : mj.domicile ? 'à la maison' : 'à ' + mj.club.ville}. Le président veut un beau parcours.`;
  if (t === 'tf') return 'La finale de la Coupe de France régionale. Le président a réservé un car pour les supporters. Tout le village sera là.';
  if (mj.tour.etape) return `${mj.tour.etape} : deux matchs le même jour si Rioz passe le premier. Garde des forces, et des joueurs frais sur le banc.`;
  return `Coupe de France, ${mj.tour.nom} : un match sec, pas de deuxième chance. Le bureau rêve des finales.`;
}
function messageBureau(rang, joue) {
  if (enPresaison(P)) return P.journee === -1 ? 'Le président t’attend au gymnase : « Bienvenue coach ! Deux semaines de présaison pour tout mettre en place avant la J1. »' : 'Dernière semaine de présaison : le championnat commence samedi prochain.';
  if (!joue) return 'Le président passe au gymnase : « Cette saison, on veut jouer les premiers rôles. Et on compte sur toi dans les buts. »';
  if (rang === 1) return 'Le bureau est ravi : Rioz est en tête. Le président parle déjà de la montée, sans trop y croire à voix haute.';
  if (rang <= 3) return 'Le bureau suit la course à la montée de près. Une victoire samedi et tout redevient possible.';
  if (rang <= 8) return 'Le bureau s’inquiète un peu : le club visait mieux. Il attend une série de victoires.';
  return 'Ambiance tendue au club. Le président te demande de réveiller l’équipe avant qu’il ne soit trop tard.';
}

// ---------- Vendredi : la préparation ----------
// Le terrain de la composition : en attaque face au but adverse (ailiers dans les coins, arrières à 9 m, pivot sur les 6 m),
// en défense devant ton but, placés selon le système choisi. Positions en % de la largeur et de la hauteur du terrain.
const PLACES_ATTAQUE = { AG: [11, 12], AD: [89, 12], PIV: [50, 33], ARG: [22, 50], ARD: [78, 50], DC: [50, 62], GB: [50, 91] };
const LIGNES_DEFENSE = {
  '6-0': [['AG', 'ARG', 'PIV', 'DC', 'ARD', 'AD']],
  '5-1': [['AG', 'ARG', 'PIV', 'ARD', 'AD'], [], ['DC']],
  '3-2-1': [['ARG', 'PIV', 'ARD'], ['AG', 'AD'], ['DC']],
  '4-2': [['AG', 'ARG', 'ARD', 'AD'], ['DC', 'PIV']]
};
function placesDefense(systeme) {
  const lignes = LIGNES_DEFENSE[systeme] || LIGNES_DEFENSE['6-0'], pl = { GB: [50, 92] };
  lignes.forEach((l, k) => l.forEach((poste, i) => {
    const x = l.length === 1 ? 50 : 9 + i * 82 / (l.length - 1);
    const xx = k === 1 && l.length === 2 ? (i ? 76 : 24) : x;
    const yLigne = 100 - 34 * Math.sqrt(Math.max(0, 1 - Math.pow((xx - 50) / 46, 2))) - 4; // juste devant la ligne des 6 m
    pl[poste] = [xx, k === 0 ? yLigne : k === 1 ? 47 : 31];
  }));
  return pl;
}
function terrainCompo(vue) {
  const att = vue === 'attaque';
  // le but est en haut en attaque (le leur), en bas en défense (le tien)
  const H = 95, arc = (rx, ry, extra) => att ? `<path d="M${50 - rx} 0 A${rx} ${ry} 0 0 0 ${50 + rx} 0" ${extra}/>` : `<path d="M${50 - rx} ${H} A${rx} ${ry} 0 0 1 ${50 + rx} ${H}" ${extra}/>`;
  const yb = att ? 0 : H - 2.4, but = `<rect x="43" y="${yb}" width="14" height="2.4" fill="#fff"/><rect x="43" y="${yb}" width="14" height="2.4" fill="none" stroke="#D7262E" stroke-width="0.7" stroke-dasharray="1.6 1.6"/>`;
  return `<svg class="terrain-compo" viewBox="0 0 100 ${H}" preserveAspectRatio="none" aria-hidden="true"><rect width="100" height="${H}" fill="#2D6BB5"/>
    ${arc(30, 28, 'fill="#F07F2E" stroke="#fff" stroke-width="0.6"')}${arc(44, 41, 'fill="none" stroke="#fff" stroke-width="0.5" stroke-dasharray="2 1.6" opacity="0.8"')}${but}
    ${att ? '<text x="62" y="5" class="tc-legende">← leur but</text>' : '<text x="50" y="6" text-anchor="middle" class="tc-legende">leurs attaquants arrivent d’ici</text>'}</svg>`;
}
let vueCompo = 'attaque';
function ecranPrepa() {
  const mj = matchDuWeekend(P), r = rapportAdverse(P, mj.adv), t = P.compo.titulaires;
  const places = vueCompo === 'attaque' ? PLACES_ATTAQUE : placesDefense(P.compo.systeme);
  const pions = Object.entries(places).map(([poste, [x, y]]) => {
    const j = joueurParId(P, t[poste]); if (!j) return '';
    const e = etatJoueur(j), pen = penalitePoste(j, poste);
    return `<button type="button" class="pion ${e.cle}${pen ? ' hors' : ''}" data-poste="${poste}" style="left:${x}%;top:${y}%"><b>${j.num}</b><span>${esc(j.nom)}${pen ? ` −${pen}` : ''}</span><i class="pion-poste">${poste}</i></button>`;
  }).join('');
  const sys = SYSTEMES[P.compo.systeme];
  coquille('semaine', `
    <p class="surtitre">${P.coupe && P.coupe.enchainer && mj.coupe ? 'ENTRE LES DEUX MATCHS' : 'VENDREDI · PRÉPARATION'} · ${mj.coupe ? esc('Coupe de France, ' + mj.tour.nom).toUpperCase() : mj.amical ? 'MATCH AMICAL' : `J${mj.j}`}</p><h2 class="titre-ecran">Rioz contre ${esc(mj.club.ville)}</h2>
    <div class="seg petit-seg" id="vue-compo"><button type="button" id="vue-att" data-v="attaque" class="${vueCompo === 'attaque' ? 'on' : ''}">En attaque</button><button type="button" id="vue-def" data-v="defense" class="${vueCompo === 'defense' ? 'on' : ''}">En défense (${esc(P.compo.systeme)})</button></div>
    <div class="demi-terrain" aria-label="Composition ${vueCompo === 'attaque' ? 'en attaque' : 'en défense'}">${terrainCompo(vueCompo)}${pions}</div>
    <p class="aide-compo">Touche un joueur pour le changer. Tout le monde peut jouer partout, avec une pénalité hors de son poste. Cercle : en feu, en confiance, fatigué ou en doute.</p>
    <section class="carte"><p class="surtitre">CE QU’ON SAIT D’EUX</p><p class="texte">${r.coupe ? `Club ${r.region === 'Bourgogne-Franche-Comté' ? 'de la région' : 'de la ligue ' + esc(r.region)}, ${r.niveau >= 62 ? 'un cran au-dessus de Rioz sur le papier' : r.niveau >= 58 ? 'du niveau de Rioz' : 'à la portée de Rioz'}. ` : r.rang ? `${r.rang}${r.rang === 1 ? 'er' : 'e'} de la poule. ` : ''}Leur danger : <b>${esc((r.danger.prenom + ' ' + r.danger.nom).trim())}</b>, ${r.parMatch} buts par match${r.coupe ? ' environ' : ' la saison passée'}. Leur gardien, ${esc(r.gardien ? r.gardien.nom : 'inconnu')}, ${r.gardien && r.gardien.def >= 62 ? 'arrête beaucoup' : 'est prenable'}.</p></section>
    ${histoireAdversaire(mj)}
    <h3>Défense de départ</h3>
    <div class="seg" id="pr-def">${['6-0', '5-1', '3-2-1', '4-2'].map(s => `<button type="button" data-v="${s}" class="${s === P.compo.systeme ? 'on' : ''}">${s}</button>`).join('')}</div>
    <p class="aide-compo">${esc(sys.nom)} : ferme ${esc(sys.fort.map(z => LECTURE_ZONE[z]).join(', '))}, laisse ${esc(sys.faible.map(z => LECTURE_ZONE[z]).join(', '))}.</p>
    <h3>Consigne d’avant-match</h3>
    <div class="seg" id="pr-cons">${['equilibre', 'vite', 'placee'].map(c => `<button type="button" data-v="${c}" class="${c === P.compo.consigne ? 'on' : ''}">${esc(CONSIGNES[c].nom)}</button>`).join('')}</div>
    <p class="aide-compo">Maîtrise des systèmes : ${Object.entries(SYSTEMES_ATT).map(([k, n]) => `${esc(n.toLowerCase())} ${P.systemes[k]} %`).join(', ')}.</p>
    ${causerieHtml(mj)}`,
    '<button class="btn principal" type="button" id="valider">Valider la compo</button>');
  document.querySelectorAll('#pr-def button').forEach(b => b.onclick = () => { P.compo.systeme = b.dataset.v; sauver(); ecranPrepa(); });
  document.querySelectorAll('#pr-cons button').forEach(b => b.onclick = () => { P.compo.consigne = b.dataset.v; sauver(); ecranPrepa(); });
  document.querySelectorAll('.pion').forEach(b => b.onclick = () => ficheChoixPoste(b.dataset.poste));
  document.querySelectorAll('#vue-compo button').forEach(b => b.onclick = () => { vueCompo = b.dataset.v; ecranPrepa(); });
  document.getElementById('valider').onclick = () => { jourSuivant(P); sauver(); ecranSemaine(); };
  if (!ouvert('tactique')) document.querySelectorAll('#pr-def button, #pr-cons button').forEach(b => { b.disabled = true; });
  lierCauserie();
  guider('prepa');
}
function ficheChoixPoste(poste) {
  const t = P.compo.titulaires, posteDe = {}; for (const x in t) posteDe[t[x]] = x;
  const l = P.joueurs.filter(j => jouePoste(j, poste)).sort((a, b) => (valeurJour(b) - 2 * penalitePoste(b, poste)) - (valeurJour(a) - 2 * penalitePoste(a, poste)));
  const voile = document.createElement('div'); voile.className = 'voile';
  voile.innerHTML = `<div class="fiche"><h3>${esc(POSTES[poste])}</h3><div class="choix-liste">${l.map(j => {
    const e = etatJoueur(j);
    return `<button type="button" class="opt ${P.compo.titulaires[poste] === j.id ? 'on' : ''}" data-id="${j.id}"><b>${j.num} ${esc(j.nom)}</b><span>${j.gb ? `note ${j.moi ? noteGardien(P) : j.def}` : `ATT ${j.att} · DEF ${j.def} · PHY ${j.phy}`} · fatigue ${Math.round(j.fatigue)} %<i class="puce etat ${e.cle}">${e.nom}</i>${penalitePoste(j, poste) ? `<i class="puce cout">${j.postes.includes(poste) ? '2e poste' : 'hors poste'} : −${penalitePoste(j, poste)}</i>` : '<i class="puce gain">son poste</i>'}${posteDe[j.id] && posteDe[j.id] !== poste ? `<i class="puce">titulaire ${posteDe[j.id]}</i>` : ''}</span></button>`;
  }).join('')}</div><button class="btn second" type="button" id="fermer">Fermer</button></div>`;
  app().appendChild(voile);
  voile.onclick = e => { if (e.target === voile) voile.remove(); };
  document.getElementById('fermer').onclick = () => voile.remove();
  voile.querySelectorAll('[data-id]').forEach(b => b.onclick = () => { changerTitulaire(P, poste, b.dataset.id); sauver(); ecranPrepa(); });
  guider('choixposte', false);
}

// ---------- Samedi : le match ----------
function jouerMatchSaison() {
  const d = preparerMatch(P), mj = matchDuWeekend(P);
  M.d = d; M.vitesse = 1; M.pause = false; M.arret = false; M.vus = 0; M.onglet = 'fil';
  M.fin = dd => { appliquerMatch(P, dd); sauver(); M.fin = null; ecranBilan(); };
  d.fil.push(ligne(d, 'tm', 'neutre', `${mj.coupe ? `Coupe de France, ${mj.tour.nom}, ${lieuMatch(mj)}` : mj.domicile ? 'À Rioz' : 'À ' + mj.club.ville} : coup d’envoi. Touche le fil pour mettre en pause.`));
  presentationEquipes(d, () => { rendreMatch(); boucleMatch(); });
}

// ---------- Dimanche : le bilan ----------
function ecranBilan() {
  const m = P.dernierMatch; if (!m) return ecranSemaine();
  const autres = m.coupe ? [] : P.resultats.filter(r => r.j === m.j && r.dom !== 'rioz' && r.ext !== 'rioz');
  const enchaine = m.coupe && P.coupe.enchainer;
  const montee = m.montees && m.montees.length ? `<section class="carte niveau-up"><p class="surtitre">MON GARDIEN</p><p class="texte"><b>Niveau ${m.montees[m.montees.length - 1]} !</b> ${pluriel(3 * m.montees.length, 'point')} à répartir${P.moi.talentAChoisir ? ' et un talent à choisir' : ''}.</p></section>` : '';
  app().innerHTML = `
    <header class="gz-tete"><span>LA GAZETTE DU VAL DE L’OGNON</span><span>DIMANCHE</span></header>
    <main class="gazette">
      <h1>${esc(m.titre)}</h1><p class="chapeau">${esc(m.chapeau)}</p>
      <section class="gz-notes"><h2>NOTES DU MATCH</h2>${m.notes.map(n => `
        <div class="gz-note${n.moi ? ' moi' : ''}"><b class="num">${n.num}</b><span class="qui"><strong>${esc(n.nom)}</strong> <em>${n.poste}</em><small>${esc(n.ligne)}</small></span><b class="val">${virgule(n.note)}</b></div>`).join('')}</section>
      <section class="gz-xp"><div><small>MON GARDIEN</small><b>+${m.xp} XP</b></div><p>Niveau ${P.moi.niveau}, ${P.moi.xp} / ${xpNiveau(P.moi.niveau)} XP</p></section>
      ${montee}
      ${bilanVieHtml(m)}
      ${m.caisse ? `<section class="gz-notes"><h2>LA CAISSE DU CLUB</h2>${m.caisse.map(l => `<div class="res caisse"><span>${esc(l.libelle)}</span><b class="${l.montant < 0 ? 'rouge' : 'vert'}">${l.montant > 0 ? '+' : ''}${euros(l.montant)}</b></div>`).join('')}</section>` : ''}
      ${m.coupe ? bilanCoupe(m) : m.amical ? '<p class="chapeau">Un match amical : il ne compte pas au classement, mais les joueurs ont pris de l’XP.</p>' : `<section class="gz-notes"><h2>LES AUTRES RÉSULTATS · J${m.j}</h2>${autres.map(r => `<div class="res"><span>${esc(clubPoule(r.dom).ville)}</span><b>${r.sd} - ${r.se}</b><span>${esc(clubPoule(r.ext).ville)}</span></div>`).join('')}</section>
      <p class="chapeau">Rioz est ${rangRioz(P)}${rangRioz(P) === 1 ? 'er' : 'e'} avec ${P.classement.rioz.Pts} points.</p>`}
    </main>
    <div class="actions"><button class="btn principal" type="button" id="suite">${enchaine ? `Enchaîner : ${esc(tourCoupe(P).nom)}` : P.journee >= NB_JOURNEES && !(P.coupe && P.coupe.semaine) ? 'Fin de la saison' : P.journee === 0 ? 'Vers la première journée' : 'Semaine suivante'}</button></div>`;
  if ((m.coupe ? m.gagne : m.score[0] > m.score[1]) && !m.fete) { m.fete = true; sauver(); confettis(); }
  document.getElementById('suite').onclick = () => { if (P.jour === 5) jourSuivant(P); sauver(); (m.montees && m.montees.length ? ecranMoi : ecranSemaine)(); };
  lierBilanVie();
  guider('bilan');
}

// La page coupe de la gazette : tirs au but, et la suite du parcours
function bilanCoupe(m) {
  const t = m.tab, ligneTab = l => l.map(x => `<i class="tab-${x.but ? 'but' : 'rate'}" title="${esc(x.nom)}">${x.but ? '●' : '○'}</i>`).join('');
  const tab = t ? `<section class="gz-notes tab-coupe"><h2>TIRS AU BUT · ${t.nous}-${t.eux}</h2><div class="tab-l"><span>RIOZ</span>${ligneTab(t.serie.nous)}</div><div class="tab-l"><span>${esc(clubParId(m.adv, P).court)}</span>${ligneTab(t.serie.eux)}</div>${t.arrets ? `<p class="texte">${t.arrets} arrêt${t.arrets > 1 ? 's' : ''} de Cognard dans la séance.</p>` : ''}</section>` : '';
  let suite;
  if (P.coupe.gagnee) suite = `<section class="carte coupe-gagnee"><p class="surtitre">COUPE DE FRANCE RÉGIONALE</p><p class="texte"><b>Rioz remporte la Coupe de France régionale !</b> Le trophée rentre au gymnase du collège, et toute la vallée de l’Ognon fait la fête.</p></section>`;
  else if (!m.gagne) suite = `<section class="carte"><p class="surtitre">COUPE DE FRANCE · ${esc(m.tour.toUpperCase())}</p><p class="texte">L’aventure s’arrête là. Rioz peut maintenant se concentrer sur le championnat.</p></section>`;
  else suite = `<section class="carte accent-orange"><p class="surtitre rouge">QUALIFIÉ · ${esc(m.suivant.tour.toUpperCase())}</p><p class="texte">${m.suivant.memeJour ? 'Pas le temps de souffler : le match suivant a lieu dans la foulée, contre' : 'Le tirage est tombé : Rioz affrontera'} <b>${esc(clubParId(m.suivant.adv, P).nom)}</b>${m.suivant.memeJour ? '. Pense à faire tourner.' : '.'}</p></section>`;
  return tab + suite;
}

// ---------- Effectif : forme, stats, progression ----------
let vueEff = 'joueurs';
function ecranEffectif(vue) {
  if (typeof vue === 'string') vueEff = vue;
  const champ = P.joueurs.filter(j => !j.gb), moi = joueurParId(P, 'moi'), jo = P.classement.rioz;
  const chauds = P.joueurs.filter(j => etatJoueur(j).cle !== 'normal').sort((a, b) => b.forme - a.forme).slice(0, 4);
  const pct = moi.saison.arrets + (moi.saison.enc || 0) ? Math.round(moi.saison.arrets / (moi.saison.arrets + moi.saison.enc) * 100) : 0;
  const ligneJ = j => {
    const e = etatJoueur(j);
    return `<button type="button" class="eff${Object.values(P.compo.titulaires).includes(j.id) ? ' titulaire' : ''}" data-id="${j.id}"><span class="av-note">${avatarJoueur(j, 44)}${pastilleNote(noteGlobale(j))}</span><span class="qui"><strong><i class="num-mini">${j.num}</i> ${esc(j.prenom.charAt(0) + '. ' + j.nom)}</strong><small>${j.postes.join('/')} · ${j.age} ans · ${j.gb ? `note ${j.moi ? noteGardien(P) : j.def}` : `ATT ${j.att} · DEF ${j.def} · PHY ${j.phy}`}</small><small>${puceMoral(j)} ${puceBlesse(j)}</small></span>
      <span class="eff-st"><i class="puce etat ${e.cle}">${e.nom}</i><small>${j.gb ? `${j.saison.arrets} arr.` : `${j.saison.buts} buts`}</small></span></button>`;
  };
  const seg = `<div class="seg" id="eff-vue">${[['joueurs', 'Joueurs'], ['jeunes', 'Jeunes'], ['mercato', fenetreMercato(P) ? 'Mercato ●' : 'Mercato']].map(([k, n]) => `<button type="button" data-v="${k}" class="${k === vueEff ? 'on' : ''}">${n}</button>`).join('')}</div>`;
  if (vueEff !== 'joueurs') {
    coquille('effectif', `<p class="surtitre">EFFECTIF · ${P.joueurs.length} JOUEURS</p>${seg}${vueEff === 'jeunes' ? jeunesHtml() : mercatoHtml()}`);
    document.querySelectorAll('#eff-vue button').forEach(b => b.onclick = () => ecranEffectif(b.dataset.v));
    document.querySelectorAll('[data-lancer]').forEach(b => b.onclick = () => { lancerJeune(P, b.dataset.lancer); debloquer(P, 'jeune'); sauver(); ecranEffectif('jeunes'); });
    document.querySelectorAll('[data-cible]').forEach(b => b.onclick = () => ficheApproche(b.dataset.cible));
    return;
  }
  coquille('effectif', `${seg}
    <p class="surtitre">EFFECTIF · ${jo.J ? `APRÈS ${pluriel(jo.J, 'JOURNÉE')}` : 'AVANT LA SAISON'}</p>
    <div class="chiffres"><div><b>${jo.J ? virgule(jo.BP / jo.J) : '0'}</b><span>buts marqués / match</span></div><div><b>${jo.J ? virgule(jo.BC / jo.J) : '0'}</b><span>buts encaissés / match</span></div><div><b>${pct} %</b><span>arrêts de Cognard</span></div></div>
    ${chauds.length ? `<h3>Qui est chaud cette semaine</h3>${chauds.map(j => { const e = etatJoueur(j); return `<div class="chaud ${e.cle}"><b class="num">${j.num}</b><span class="qui"><strong>${esc(j.nom)}</strong> <em>${j.poste}</em><small>${esc(e.effet)}</small></span><i class="puce etat ${e.cle}">${e.nom}</i></div>`; }).join('')}` : ''}
    <h3>L’effectif</h3>
    ${['GB', ...POSTES_CHAMP].map(poste => P.joueurs.filter(j => j.postes[0] === poste).map(ligneJ).join('')).join('')}
    <p class="aide-compo">Un joueur peut dépanner à son 2e poste, avec 3 points de moins.</p>`);
  document.querySelectorAll('.eff').forEach(b => b.onclick = () => ficheJoueur(b.dataset.id));
  document.querySelectorAll('#eff-vue button').forEach(b => b.onclick = () => ecranEffectif(b.dataset.v));
  guider('effectif');
}
function ficheJoueur(id) {
  const j = joueurParId(P, id); if (j.moi) return ecranMoi();
  const e = etatJoueur(j), s = j.saison, moyenne = s.notes.length ? virgule(s.notes.reduce((a, b) => a + b, 0) / s.notes.length) : '-';
  const barre = (nom, a) => `<div class="attr"><span>${nom}</span><i class="jauge-attr"><i style="width:${j[a]}%"></i><i class="pot" style="left:${j.pot}%"></i></i><b>${j[a]}</b><small>${j.gb && a !== 'def' ? '' : Math.round(j.xp[a] || 0) + ' %'}</small></div>`;
  const voile = document.createElement('div'); voile.className = 'voile';
  voile.innerHTML = `<div class="fiche">
    <div class="haut-fiche"><b>${j.num}</b><div><strong>${esc(j.prenom + ' ' + j.nom)}</strong><span>${esc(j.postes.map(x => POSTES[x]).join(', puis '))} · potentiel ${j.pot}</span></div></div>
    ${vieJoueurHtml(j)}
    <p class="notes"><i class="puce etat ${e.cle}">${e.nom}</i> ${esc(e.effet)} · forme ${Math.round(j.forme)} · fatigue ${Math.round(j.fatigue)} %</p>
    ${j.gb ? barre('Gardien', 'def') : barre('Attaque', 'att') + barre('Défense', 'def') + barre('Physique', 'phy')}
    <p class="aide-compo">Le trait marque son potentiel. L’entraînement et les matchs remplissent la jauge d’XP : à 100 %, +1.</p>
    <ul><li>Matchs<em>${s.m}</em></li>${j.gb ? `<li>Arrêts<em>${s.arrets}</em></li>` : `<li>Buts<em>${s.buts} sur ${s.tirs}${s.tirs ? ` (${Math.round(s.buts / s.tirs * 100)} %)` : ''}</em></li><li>Exclusions<em>${s.excl}</em></li>`}<li>Note moyenne<em>${moyenne}</em></li></ul>
    ${P.joueurs.length > 11 ? '<button class="btn lien petit" type="button" id="liberer">Libérer ce joueur</button>' : ''}
    <button class="btn second" type="button" id="fermer">Fermer</button></div>`;
  app().appendChild(voile);
  voile.onclick = ev => { if (ev.target === voile) voile.remove(); };
  document.getElementById('fermer').onclick = () => voile.remove();
  const lib = document.getElementById('liberer');
  if (lib) lib.onclick = () => { if (lib.dataset.ok) { libererJoueur(P, j.id); sauver(); voile.remove(); ecranEffectif(); } else { lib.dataset.ok = '1'; lib.textContent = `Confirmer : ${j.prenom} quitte le club`; } };
  guider('fiche', false);
}

// ---------- Classement, résultats, buteurs ----------
function ecranClassement(vue) {
  vue = vue || 'classement';
  const cl = classementTrie(P), j = P.classement.rioz.J;
  let corps = '';
  if (vue === 'classement') corps = `<div class="tab-cl"><div class="cl-tete"><span></span><span>CLUB</span><span>FORME</span><span>PTS</span><span>DIFF</span></div>${cl.map((c, i) => `
    <div class="cl-ligne${c.id === 'rioz' ? ' rioz' : ''}${zoneClassement(i, cl.length)}"><b>${i + 1}</b><span class="cl-club">${blason(c.id, 24)}<em>${esc(c.club.ville)}</em></span><span class="forme">${c.forme.map(f => `<i class="f-${f}">${f}</i>`).join('')}</span><b>${c.Pts}</b><span>${c.BP - c.BC > 0 ? '+' : ''}${c.BP - c.BC}</span></div>`).join('')}</div>
    <p class="aide-compo">${legendeClassement()}</p>
    ${P.finie ? '' : `<section class="carte"><p class="chances"><b>${chancesTitre(P)} %</b> de chances de finir premier</p><p class="texte">Le bureau suit ce chiffre de près : la montée est l’objectif du club.</p></section>`}`;
  if (vue === 'resultats') {
    const jj = Math.max(1, P.journee - (P.jour === 5 || P.finie ? 0 : 1)), l = P.resultats.filter(r => r.j === Math.min(jj, NB_JOURNEES));
    corps = l.length ? `<p class="surtitre">JOURNÉE ${l[0].j}</p>${l.map(r => `<div class="res${r.dom === 'rioz' || r.ext === 'rioz' ? ' rioz' : ''}"><span>${esc(clubPoule(r.dom).ville)}</span><b>${r.sd} - ${r.se}</b><span>${esc(clubPoule(r.ext).ville)}</span></div>`).join('')}` : '<p class="texte">Aucun match joué pour l’instant.</p>';
  }
  if (vue === 'buteurs') {
    const l = Object.values(P.buteurs).map(b => ({ nom: b.nom, club: clubPoule(b.club).ville, buts: b.buts })).concat(P.joueurs.filter(x => !x.gb).map(x => ({ nom: x.nom, club: 'Rioz', buts: x.saison.buts, rioz: true })))
      .sort((a, b) => b.buts - a.buts).slice(0, 12);
    corps = l.map((b, i) => `<div class="res buteur${b.rioz ? ' rioz' : ''}"><b>${i + 1}</b><span>${esc(b.nom)} <small>${esc(b.club)}</small></span><b>${b.buts}</b></div>`).join('');
  }
  if (vue === 'coupe') {
    const c = P.coupe, faits = c.parcours.map(x => {
      const t = TOURS_COUPE.find(k => k.id === x.tour);
      if (x.exempt) return `<div class="res coupe-l"><span class="ct">${esc(nomTour(t))}</span><span class="cadv">exempté</span><b></b></div>`;
      return `<div class="res coupe-l ${x.gagne ? 'gagne' : 'perdu'}"><span class="ct">${esc(nomTour(t))}</span><span class="cadv">${blason(x.adv, 20)}<em class="ell">${esc(clubParId(x.adv, P).ville)}</em></span><b>${x.score[0]} - ${x.score[1]}${x.tab ? `<small> tab ${x.tab[0]}-${x.tab[1]}</small>` : ''}</b></div>`;
    }).join('');
    const prochain = !c.elimine && !c.gagnee && tourCoupe(P) ? `<div class="res coupe-l prochain"><span class="ct">${esc(nomTour(tourCoupe(P)))}</span><span class="cadv">${blason(c.adv, 20)}<em class="ell">${esc(clubParId(c.adv, P).ville)}</em></span><b>${esc(dateCourte(tourCoupe(P).date))}</b></div>` : '';
    const reste = !c.elimine && !c.gagnee ? TOURS_COUPE.slice(c.tour + 1).map(t => `<div class="res coupe-l avenir"><span class="ct">${esc(nomTour(t))}</span><span class="cadv">${t.etape ? esc(t.etape) : 'tirage à venir'}</span><b>${esc(dateCourte(t.date))}</b></div>`).join('') : '';
    corps = `<p class="texte">${c.gagnee ? '<b>Rioz a gagné la Coupe de France régionale.</b>' : c.elimine ? 'Rioz est éliminé.' : 'Matchs secs : en cas d’égalité, tirs au but. Aux finales de secteur et de zone, deux matchs le même jour.'}</p>${faits}${prochain}${reste}`;
  }
  coquille('classement', `<p class="surtitre">${vue === 'coupe' ? 'COUPE DE FRANCE RÉGIONALE' : `${nomDivision(P).toUpperCase()} · SAISON ${P.saison} · ${j ? `J${j} SUR ${NB_JOURNEES}` : 'AVANT LA SAISON'}`}</p>
    <div class="seg" id="cl-vue">${[['classement', 'Classement'], ['resultats', 'Résultats'], ['buteurs', 'Buteurs'], ['coupe', 'Coupe']].map(([k, n]) => `<button type="button" data-v="${k}" class="${k === vue ? 'on' : ''}">${n}</button>`).join('')}</div>${corps}`);
  document.querySelectorAll('#cl-vue button').forEach(b => b.onclick = () => ecranClassement(b.dataset.v));
  guider('classement');
}

// ---------- Moi : ton gardien ----------
function ecranMoi() {
  const m = P.moi, j = joueurParId(P, 'moi'), s = j.saison, tirs = s.arrets + (s.enc || 0), tal = talentsMoi(P);
  const attrs = Object.entries(ATTR_GB).map(([a, d]) => `<div class="attr"><span>${d.nom}<small>${esc(d.aide)}</small></span><i class="jauge-attr"><i style="width:${attrMoi(P, a)}%"></i></i><b>${attrMoi(P, a)}</b>${m.points ? `<button type="button" class="plus" data-a="${a}" aria-label="+1 ${d.nom}">+</button>` : '<span></span>'}</div>`).join('');
  const choix = m.talentAChoisir ? `<section class="carte talent-choix"><p class="surtitre">NIVEAU ${m.talentAChoisir} · CHOISIS UN TALENT</p>${TALENTS[m.talentAChoisir].map(t => `<button type="button" class="opt" data-t="${t.id}"><b>${esc(t.nom)}</b><span>${esc(t.aide)}</span></button>`).join('')}</section>` : '';
  const prochains = Object.entries(TALENTS).filter(([n]) => +n > m.niveau).slice(0, 1).map(([n, l]) => `Au niveau ${n} : ${l.map(t => t.nom).join(' ou ')}.`).join('');
  coquille('moi', `
    <section class="carte-moi"><div class="maillot"><b>1</b></div><div class="cm-corps"><p class="surtitre">ENTRAÎNEUR-JOUEUR · GARDIEN</p><strong>Mathieu Cognard</strong><span>Pays Riolais HB · ${talentsMoi(P).length ? esc(talentsMoi(P).map(t => t.nom).join(', ')) : 'aucun talent'}</span></div>
      <div class="cm-niv"><b>${m.niveau}</b><span>niveau</span></div></section>
    <div class="carte radar-carte">${radarGardien()}<div class="note-gb"><b>${noteGardien(P)}</b><span>note de gardien</span></div></div>
    <i class="barre-xp grande"><i style="width:${Math.round(m.xp / xpNiveau(m.niveau) * 100)}%"></i></i><p class="aide-compo">${m.xp} / ${xpNiveau(m.niveau)} XP pour le niveau ${m.niveau + 1} · les matchs et les séances de gardien en rapportent</p>
    ${choix}
    <h3>Mes attributs${m.points ? ` <span class="a-repartir">${pluriel(m.points, 'point')} à répartir</span>` : ''}</h3>${attrs}
    <h3>Mes talents</h3>${tal.length ? tal.map(t => `<div class="talent"><b>${esc(t.nom)}</b><span>${esc(t.aide)}</span></div>`).join('') : '<p class="texte">Aucun pour l’instant.</p>'}<p class="aide-compo">${esc(prochains)}</p>
    <h3>Ma saison</h3><ul class="liste-st"><li>Matchs<em>${s.m}</em></li><li>Arrêts<em>${s.arrets}</em></li><li>Pourcentage d’arrêts<em>${tirs ? Math.round(s.arrets / tirs * 100) : 0} %</em></li><li>Note moyenne<em>${s.notes.length ? virgule(s.notes.reduce((a, b) => a + b, 0) / s.notes.length) : '-'}</em></li></ul>
    ${moiVieHtml()}${sauvegardeHtml()}`);
  document.querySelectorAll('.plus').forEach(b => b.onclick = () => { repartirPoint(P, b.dataset.a); sauver(); ecranMoi(); });
  document.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { choisirTalent(P, b.dataset.t); sauver(); ecranMoi(); });
  lierMoiVie(); lierSauvegarde();
  guider('moi');
}

// ---------- Fin de saison ----------
// Le barrage : la carte qui raconte l'aller, le retour et le cumul
function barrageHtml(f) {
  const b = f.barrage, adv = clubPoule(b.adv), lieu = dom => dom ? 'à Rioz' : `à ${esc(adv.ville)}`;
  const l = [];
  if (b.aller) l.push(`Aller ${lieu(b.allerDomicile)} : <b>${b.aller[0]}-${b.aller[1]}</b>`);
  if (b.retour) l.push(`Retour ${lieu(!b.allerDomicile)} : <b>${b.retour[0]}-${b.retour[1]}</b>`);
  const enjeu = b.monte ? `Le vainqueur des deux matchs jouera en ${NOMS_DIV[b.divCible]}.` : `Le perdant des deux matchs jouera en ${NOMS_DIV[b.divCible]}.`;
  const suite = !b.aller ? `Aller ${lieu(b.allerDomicile)}, retour ${lieu(!b.allerDomicile)}. On additionne les buts des deux matchs ; en cas d’égalité, séance de jets de 7 mètres.`
    : !b.retour ? `Au retour ${lieu(!b.allerDomicile)}, Rioz ${b.aller[0] > b.aller[1] ? `défend ${b.aller[0] - b.aller[1]} but${b.aller[0] - b.aller[1] > 1 ? 's' : ''} d’avance` : b.aller[0] < b.aller[1] ? `doit remonter ${b.aller[1] - b.aller[0]} but${b.aller[1] - b.aller[0] > 1 ? 's' : ''}` : 'repart à zéro'}.`
    : `Cumul ${b.pour}-${b.contre}${b.tab ? `, jets de 7 m ${b.tab[0]}-${b.tab[1]}` : ''} : ${b.gagne ? 'Rioz passe' : 'Rioz s’incline'}.`;
  return `<section class="carte barrage-carte"><p class="surtitre">BARRAGE ${b.monte ? 'D’ACCESSION' : 'DE MAINTIEN'}</p>
    <div class="bar-eqs"><div class="bar-eq">${blason('rioz', 40)}<span>RIOZ</span></div><b class="bar-cumul">${b.aller ? `${b.aller[0] + (b.retour ? b.retour[0] : 0)}-${b.aller[1] + (b.retour ? b.retour[1] : 0)}` : 'VS'}</b><div class="bar-eq">${blason(b.adv, 40)}<span>${esc(adv.court)}</span></div></div>
    <p class="texte">${enjeu}</p>${l.length ? `<p class="texte">${l.join('<br>')}</p>` : ''}<p class="texte">${suite}</p></section>`;
}
function jouerBarrageEnDirect() {
  const d = preparerBarrage(P), b = barrageEnAttente(P), adv = clubPoule(b.adv);
  M.d = d; M.vitesse = 1; M.pause = false; M.arret = false; M.vus = 0; M.onglet = 'fil';
  M.fin = dd => { enregistrerManche(P, dd.score, dd); sauver(); M.fin = null; ecranFinSaison(); };
  d.fil.push(ligne(d, 'tm', 'neutre', `Barrage ${d.barrage.manche}, ${d.domicile ? 'à Rioz' : 'à ' + adv.ville}${d.barrage.aller ? ` (aller : ${d.barrage.aller[0]}-${d.barrage.aller[1]})` : ''} : coup d’envoi.`));
  presentationEquipes(d, () => { rendreMatch(); boucleMatch(); });
}
function ecranFinSaison() {
  const f = P.finSaison || (P.finSaison = finDeSaison(P)), c = P.classement.rioz, r = f.rang, monte = /^monte/.test(f.issue), bonne = monte || f.issue === 'maintien-barrage';
  const barrage = f.barrage ? barrageHtml(f) : '';
  const salle = f.issue === 'refus' ? `<section class="carte"><p class="surtitre">LA FÉDÉRATION</p><p class="texte">Pour jouer en ${NOMS_DIV[DIV_ORDRE[DIV_ORDRE.indexOf(f.div) + 1]]}, il manque : ${f.salle.manque.map(m => `${m.nom} niveau ${m.requis} (tu es au niveau ${m.actuel})`).join(', ')}. La place revient au suivant du classement.</p></section>` : '';
  coquille('semaine', `<section class="carte fin-saison ${bonne ? 'fete' : ''}"><p class="surtitre">FIN DE LA SAISON ${P.saison} · ${NOMS_DIV[f.div].toUpperCase()}</p><h2 class="titre-ecran">${esc(TEXTES_ISSUE[f.issue](f))}</h2>
    <p class="texte">${r}${r === 1 ? 'er' : 'e'} sur 12 : ${c.V} victoires, ${c.N} nuls, ${c.D} défaites, ${c.Pts} points.</p>
    ${P.bilanClub ? `<p class="texte">${P.bilanClub.ok ? `Objectif du bureau atteint : prime de ${euros(P.bilanClub.prime)}.` : 'Objectif du bureau manqué : pas de prime, et une confiance en baisse.'} Budget : ${euros(P.club.budget)}.</p>` : ''}
    <p class="texte">${P.coupe && P.coupe.gagnee ? '<b>Et la Coupe de France régionale est dans la vitrine !</b>' : P.coupe && P.coupe.parcours.some(x => !x.exempt) ? `Coupe de France : ${esc(TOURS_COUPE.find(t => t.id === P.coupe.parcours[P.coupe.parcours.length - 1].tour).nom)}${P.coupe.elimine ? ', éliminé' : ''}.` : ''}</p></section>
    ${barrage}${salle}${retrospectiveHtml()}
    ${barrageEnAttente(P) ? '' : `<section class="carte"><p class="surtitre">LA SAISON PROCHAINE</p><p class="texte">Rioz jouera en <b>${NOMS_DIV[f.divSuivante]}</b>. ${f.divSuivante !== 'hon' ? 'Nouvelle poule, nouveaux adversaires : les vrais clubs de la division.' : ''} L’effectif et le club te suivent.</p></section>`}`,
    barrageEnAttente(P) ? `<button class="btn principal" type="button" id="barrage-jouer">Jouer le barrage ${mancheBarrage(f.barrage)}</button><button class="btn lien petit" type="button" id="barrage-simuler">Simuler la manche</button>`
      : `<button class="btn principal" type="button" id="saison-suivante">Saison ${P.saison + 1}</button><button class="btn lien petit" type="button" id="recommencer">Recommencer une carrière</button>`);
  if (bonne) confettis();
  if (barrageEnAttente(P)) {
    document.getElementById('barrage-jouer').onclick = jouerBarrageEnDirect;
    document.getElementById('barrage-simuler').onclick = () => { const b = barrageEnAttente(P), dom = barrageADomicile(b), g = (P.graine + P.saison * 911 + (b.aller ? 1 : 0)) >>> 0;
      const m = dom ? simulerMatch(equipeRiozMatch(P), equipeClub(b.adv, NB_JOURNEES), g) : simulerMatch(equipeClub(b.adv, NB_JOURNEES), equipeRiozMatch(P), g);
      enregistrerManche(P, dom ? m.score.slice() : [m.score[1], m.score[0]]); sauver(); ecranFinSaison(); };
    return;
  }
  document.getElementById('saison-suivante').onclick = () => { nouvelleSaison(P); sauver(); ecranSemaine(); };
  document.getElementById('recommencer').onclick = () => demarrerPartie(true);
}
