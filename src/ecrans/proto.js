// PROTOTYPE « Temps forts » : 3 possessions jouées en direct, terrain animé.
// But : sentir si lire le jeu en direct est fun, avant de réécrire la spec. Code jetable si le concept ne tient pas.

let ANIM_X = 1; // 0 pour les robots de test : pas d'attente
const PT = { score: [24, 24], minute: 52, tf: 0, journal: [] };
const COUL = { rioz: '#FF7A1A', adv: '#14365F', gbR: '#2E9B57', gbA: '#F2C230' };
const pause = ms => new Promise(r => setTimeout(r, ms * ANIM_X));
const doux = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
const reduit = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- Terrain et joueurs (vue de dessus, but en haut) ----------
function terrainComplet() {
  return `<svg id="pt-svg" viewBox="0 -18 340 268" role="img" aria-label="Terrain de hand vu de dessus">
    <rect x="0" y="-18" width="340" height="268" fill="#2D6BB5"/>
    <rect x="144.5" y="-16" width="51" height="16" fill="#E8EEF6"/><path d="M150 -16 V0 M156 -16 V0 M162 -16 V0 M168 -16 V0 M174 -16 V0 M180 -16 V0 M186 -16 V0 M192 -16 V0 M144.5 -10 H195.5 M144.5 -4 H195.5" stroke="#B8C6D8" stroke-width="0.8"/>
    <path d="M0 50.3 A153 153 0 0 0 144.5 153 L195.5 153 A153 153 0 0 0 340 50.3" fill="none" stroke="#FFFFFF" stroke-width="2.5" stroke-dasharray="9 7"/>
    <path d="M42.5 0 A102 102 0 0 0 144.5 102 L195.5 102 A102 102 0 0 0 297.5 0 Z" fill="#F07F2E" stroke="#FFFFFF" stroke-width="3"/>
    <path d="M161.5 119 H178.5" stroke="#FFFFFF" stroke-width="3"/><path d="M0 0 H340" stroke="#FFFFFF" stroke-width="3"/>
    <path d="M144.5 0 H195.5" stroke="#FFFFFF" stroke-width="5"/><path d="M144.5 0 H195.5" stroke="#D7262E" stroke-width="5" stroke-dasharray="6.4 6.4"/>
    <g id="pt-fleches"></g><g id="pt-joueurs"></g><g id="pt-ballon"><circle r="4" fill="#FFFFFF" stroke="#14365F" stroke-width="1.5"/><path d="M-4 0 q2 -2 4 0 q2 2 4 0" fill="none" stroke="#FF7A1A" stroke-width="1.4"/></g>
    <g id="pt-bulle"></g></svg>`;
}
// Un joueur vu de dessus : ombre, jambes (qui alternent en course), épaules au maillot, tête, numéro
function silhouette(j) {
  return `<g id="pj-${j.id}" class="pj"><ellipse cx="1.5" cy="2.5" rx="10" ry="6.5" fill="rgba(0,0,0,0.22)"/>
    <g class="corps"><ellipse class="jg" cx="-3.5" cy="0" rx="2.6" ry="4.4" fill="#1B1A17"/><ellipse class="jd" cx="3.5" cy="0" rx="2.6" ry="4.4" fill="#1B1A17"/>
    <ellipse cx="0" cy="0" rx="10" ry="6" fill="${j.coul}" stroke="#FFFFFF" stroke-width="1.2"/><circle cx="0" cy="-0.5" r="4.2" fill="#3B2A1E"/></g>
    <text y="16" text-anchor="middle" font-family="Oswald, sans-serif" font-weight="700" font-size="9" fill="#FFFFFF" stroke="#14365F" stroke-width="2.4" paint-order="stroke">${j.num}</text>
    <g class="badge"></g></g>`;
}
function poser(j) {
  const el = document.getElementById('pj-' + j.id); if (!el) return;
  el.setAttribute('transform', `translate(${j.x.toFixed(1)} ${j.y.toFixed(1)}) scale(1.3)`);
  el.querySelector('.corps').setAttribute('transform', `rotate(${j.angle.toFixed(0)})`);
  const pas = j.court ? Math.sin(j.phase) * 2.2 : 0;
  el.querySelector('.jg').setAttribute('cy', pas); el.querySelector('.jd').setAttribute('cy', -pas);
}
function badge(j, texte, coul) {
  const el = document.querySelector(`#pj-${j.id} .badge`); if (!el) return;
  el.innerHTML = texte ? `<rect x="-22" y="-27" width="44" height="13" rx="6.5" fill="${coul}"/><text y="-17.5" text-anchor="middle" font-family="Inter, sans-serif" font-weight="700" font-size="8" fill="#FFFFFF">${texte}</text>` : '';
}
let JOUEURS = [], PORTEUR = null;
function placerEquipes(attaqueRioz) {
  const att = [['AG', 18, 34], ['ARG', 82, 168], ['DC', 170, 196], ['ARD', 258, 168], ['AD', 322, 34], ['PIV', 176, 116]];
  const def = [[34, 22], [72, 86], [140, 116], [200, 116], [268, 86], [306, 22]];
  const nAtt = [4, 6, 8, 10, 12, 14], nDef = [3, 5, 7, 9, 11, 13];
  JOUEURS = [];
  att.forEach(([p, x, y], i) => JOUEURS.push({ id: 'a' + p, poste: p, camp: 'att', x, y, angle: 180, coul: attaqueRioz ? COUL.rioz : COUL.adv, num: attaqueRioz ? nAtt[i] : nDef[i] }));
  def.forEach(([x, y], i) => JOUEURS.push({ id: 'd' + i, poste: 'D' + i, camp: 'def', x, y, angle: 0, coul: attaqueRioz ? COUL.adv : COUL.rioz, num: attaqueRioz ? nDef[i] : nAtt[i] }));
  JOUEURS.push({ id: 'gb', poste: 'GB', camp: 'def', x: 170, y: 10, angle: 0, coul: attaqueRioz ? COUL.gbA : COUL.gbR, num: attaqueRioz ? 16 : 1 });
  document.getElementById('pt-joueurs').innerHTML = JOUEURS.map(silhouette).join('');
  JOUEURS.forEach(j => { j.phase = 0; poser(j); });
}
const J = id => JOUEURS.find(j => j.id === id);
function ballonSur(j) { PORTEUR = j; const b = document.getElementById('pt-ballon'); b.setAttribute('transform', `translate(${(j.x + 7).toFixed(1)} ${(j.y - 5).toFixed(1)})`); }

// Déplacements simultanés : {id: [x, y]} en ms ; les joueurs courent, s'orientent, le ballon suit son porteur
function bouger(cibles, ms) {
  const dep = Object.entries(cibles).map(([id, [x, y]]) => { const j = J(id); return { j, x0: j.x, y0: j.y, x, y }; });
  dep.forEach(d => { if (Math.hypot(d.x - d.x0, d.y - d.y0) > 2) { d.j.angle = Math.atan2(d.y - d.y0, d.x - d.x0) * 180 / Math.PI + 90; d.j.court = true; } });
  return new Promise(res => {
    const t0 = performance.now(), duree = Math.max(1, ms * ANIM_X * (reduit() ? 0.3 : 1));
    const pas = now => {
      const t = Math.min(1, (now - t0) / duree), e = doux(t);
      dep.forEach(d => { d.j.x = d.x0 + (d.x - d.x0) * e; d.j.y = d.y0 + (d.y - d.y0) * e; d.j.phase += 0.45; poser(d.j); });
      if (PORTEUR) ballonSur(PORTEUR);
      if (t < 1) requestAnimationFrame(pas); else { dep.forEach(d => { d.j.court = false; poser(d.j); }); res(); }
    };
    requestAnimationFrame(pas);
  });
}
// Passe ou tir : le ballon vole d'un point à un autre (légère courbe : il monte puis redescend)
function lancer(x1, y1, ms, cible) {
  const b = document.getElementById('pt-ballon'), x0 = PORTEUR.x + 7, y0 = PORTEUR.y - 5; PORTEUR = null;
  return new Promise(res => {
    const t0 = performance.now(), duree = Math.max(1, ms * ANIM_X);
    const pas = now => {
      const t = Math.min(1, (now - t0) / duree), s = 1 + Math.sin(t * Math.PI) * 0.6;
      b.setAttribute('transform', `translate(${(x0 + (x1 - x0) * t).toFixed(1)} ${(y0 + (y1 - y0) * t).toFixed(1)}) scale(${s.toFixed(2)})`);
      if (t < 1) requestAnimationFrame(pas); else { if (cible) ballonSur(cible); res(); }
    };
    requestAnimationFrame(pas);
  });
}
function zoomSur(x, y, z) {
  const svg = document.getElementById('pt-svg'); if (!svg) return;
  svg.style.transformOrigin = `${(x / 340 * 100).toFixed(0)}% ${((y + 18) / 268 * 100).toFixed(0)}%`;
  svg.style.transform = z ? 'scale(1.25)' : 'scale(1)';
}

// ---------- Cadre des écrans ----------
function ptBandeau(titre) {
  return `<header class="score"><span class="eq">RIO</span><span class="pts"><b class="dom">${PT.score[0]}</b><i>·</i>${PT.score[1]}</span><span class="eq ext">LUR</span>
    <span class="temps">${PT.minute}’ · ${titre}</span></header><div class="liseré"></div>`;
}
function ptEcran(titre, contexte) {
  app().innerHTML = `${ptBandeau(titre)}<main class="ecran-m pt">
    <p class="pt-contexte" id="pt-ctx">${contexte}</p>
    <div class="pt-cadre">${terrainComplet()}</div>
    <div class="pt-bas" id="pt-bas"></div></main>`;
}
const bas = html => { document.getElementById('pt-bas').innerHTML = html; };
const ctx = html => { document.getElementById('pt-ctx').innerHTML = html; };
// Boutons de choix ; avec un délai, une barre se vide et un choix « par défaut » (mauvais) est pris à la fin
function choisir(titre, options, delaiMs) {
  return new Promise(res => {
    let fini = false, minuteur = null;
    bas(`<p class="pt-q">${titre}</p>${delaiMs ? '<div class="pt-temps"><i id="pt-barre"></i></div>' : ''}
      <div class="pt-opts">${options.map((o, i) => `<button class="pt-opt" data-i="${i}"><b>${o.nom}</b>${o.aide ? `<span>${o.aide}</span>` : ''}</button>`).join('')}</div>`);
    const fin = i => { if (fini) return; fini = true; clearTimeout(minuteur); res(i); };
    document.querySelectorAll('.pt-opt').forEach(b => b.onclick = () => fin(+b.dataset.i));
    if (delaiMs && ANIM_X) {
      const barre = document.getElementById('pt-barre');
      barre.style.transition = `transform ${delaiMs}ms linear`; requestAnimationFrame(() => requestAnimationFrame(() => { barre.style.transform = 'scaleX(0)'; }));
      minuteur = setTimeout(() => fin(-1), delaiMs);
    }
  });
}
function resultat(texte, bon) {
  bas(`<p class="pt-res ${bon ? 'bon' : 'rate'}">${texte}</p><button class="btn principal" id="pt-suite">Continuer</button>`);
  return new Promise(res => { document.getElementById('pt-suite').onclick = res; });
}
function marquer(eq) { PT.score[eq]++; const s = document.querySelector('.pts'); if (s) s.innerHTML = `<b class="dom">${PT.score[0]}</b><i>·</i>${PT.score[1]}`; if (eq === 0) smVibrer(); }

// ---------- Temps fort 1 : attaque placée, lecture de la défense ----------
const ENCL = [
  { nom: 'Croisé', aide: 'ARG et DC se croisent', reactions: { sort: 0.45, glisse: 0.3, recule: 0.25 },
    jeu: async () => { await bouger({ aDC: [150, 178], aARG: [118, 160] }, 700); await lancer(J('aARG').x + 7, J('aARG').y - 5, 280, J('aARG')); await bouger({ aARG: [138, 146], aDC: [205, 180], aPIV: [160, 118] }, 650); } },
  { nom: 'Écran du pivot', aide: 'le pivot bloque, l’arrière perce', reactions: { sort: 0.25, glisse: 0.3, recule: 0.45 },
    jeu: async () => { await lancer(J('aARG').x + 7, J('aARG').y - 5, 300, J('aARG')); await bouger({ aPIV: [112, 112], aARG: [128, 150], aDC: [185, 188] }, 900); } },
  { nom: 'Décalage', aide: 'on fait vite tourner le ballon', reactions: { sort: 0.3, glisse: 0.5, recule: 0.2 },
    jeu: async () => { await lancer(J('aARD').x + 7, J('aARD').y - 5, 280, J('aARD')); await bouger({ aARD: [240, 160] }, 350); await lancer(J('aDC').x + 7, J('aDC').y - 5, 260, J('aDC')); await lancer(J('aARG').x + 7, J('aARG').y - 5, 280, J('aARG')); await bouger({ aARG: [130, 152], aAG: [14, 56] }, 500); } }
];
const tirage = (poids) => { let r = Math.random(), c = 0; for (const [k, p] of Object.entries(poids)) { c += p; if (r < c) return k; } return Object.keys(poids)[0]; };
// Réaction de la défense, visible avant l'arrêt sur image
async function reactionDefense(type) {
  const p = PORTEUR;
  if (type === 'sort') { await bouger({ d1: [p.x + 4, p.y - 16], d2: [150, 112] }, 450); return; }           // le défenseur monte sur le porteur : le pivot se libère derrière lui
  if (type === 'glisse') await bouger({ d0: [52, 64], d1: [94, 104], d2: [146, 122], d3: [198, 120], d4: [244, 100], d5: [270, 60] }, 550); // bloc qui glisse côté ballon : l'aile opposée s'ouvre
  if (type === 'recule') await bouger({ d1: [76, 76], d2: [138, 104], d3: [198, 104] }, 450);                                    // la défense reste basse : le tir de loin est libre
}
const BONNE = { sort: 'pivot', glisse: 'aile', recule: 'tir' };
async function tempsFortAttaque() {
  PT.minute = 52;
  ptEcran('Temps fort 1/3', 'Attaque placée face à leur 6-0. À toi de lancer le jeu.');
  placerEquipes(true); ballonSur(J('aDC'));
  const e = ENCL[await choisir('Quel enclenchement ?', ENCL)] ;
  const type = tirage(e.reactions);
  bas('<p class="pt-q">…</p>');
  await e.jeu(); await reactionDefense(type);
  zoomSur(PORTEUR.x, PORTEUR.y, true);
  const opts = [{ nom: 'Tirer', aide: 'à 9 m' }, { nom: 'Passe au pivot', aide: '' }, { nom: 'Passe à l’aile', aide: '' }], cles = ['tir', 'pivot', 'aile'];
  const i = await choisir('Lis leur défense !', opts, 3500);
  zoomSur(PORTEUR.x, PORTEUR.y, false);
  const choix = i < 0 ? 'force' : cles[i], bon = choix === BONNE[type];
  // Finition : vers le pivot ou l'aile, le ballon part ; puis le tir au but
  let tireur = PORTEUR;
  if (choix === 'pivot') { tireur = J('aPIV'); await lancer(tireur.x + 7, tireur.y - 5, 250, tireur); }
  if (choix === 'aile') { tireur = type === 'glisse' ? J('aAD') : J('aAG'); await lancer(tireur.x + 7, tireur.y - 5, 420, tireur); } // aile opposée ouverte seulement si le bloc a glissé
  let zone = null;
  if (choix !== 'force') {
    const zones = [{ nom: 'Haut', aide: '' }, { nom: 'Bas', aide: '' }, { nom: 'Lob', aide: '' }];
    ctx(`Leur gardien : <b>grand, couvre bien le haut</b>`);
    zone = await choisir('Où tires-tu ?', zones, 2500);
  }
  const p = choix === 'force' ? 0.12 : (bon ? 0.72 : 0.28) + (zone === 1 ? 0.1 : zone === 0 ? -0.12 : zone === 2 ? (tireur.poste === 'PIV' ? 0.02 : -0.08) : -0.2);
  const but = Math.random() < p;
  await lancer(but ? 152 + Math.random() * 36 : 168, but ? -8 : 8, 300);
  if (but) marquer(0);
  const lecture = { sort: 'Leur défenseur est sorti sur toi : le pivot était libre dans son dos.', glisse: 'Leur défense a glissé côté ballon : l’aile opposée était ouverte.', recule: 'Leur défense est restée basse : tu avais le tir à 9 m.' }[type];
  PT.journal.push({ tf: 'Attaque', bon, but });
  await resultat(`${but ? 'But !' : choix === 'force' ? 'Trop tard : tir forcé, contré.' : 'Raté.'} ${bon ? 'Bonne lecture.' : 'Mauvaise lecture.'}<br><small>${lecture}</small>`, but);
}

// ---------- Temps fort 2 : défense face à un tireur chaud ----------
async function tempsFortDefense() {
  PT.minute = 55; PT.score[1]++; // la séquence avance entre deux temps forts
  ptEcran('Temps fort 2/3', 'Ils attaquent. Leur arrière droit est en feu.');
  placerEquipes(false);
  ballonSur(J('aDC')); badge(J('aARD'), '4/5 TIRS', '#D7262E');
  // Leur intention (cachée) : le tireur chaud tire souvent, mais les indices trahissent le reste
  const intention = tirage({ tir: 0.45, pivot: 0.3, aile: 0.25 });
  await bouger({ aARD: [244, 170] }, 300);
  await lancer(J('aARD').x + 7, J('aARD').y - 5, 280, J('aARD'));
  if (intention === 'tir') await bouger({ aARD: [226, 150], aPIV: [190, 116] }, 650);                  // il prend son élan, le pivot ne bouge presque pas
  if (intention === 'pivot') await bouger({ aARD: [236, 156], aPIV: [214, 118] }, 650);                // le pivot glisse vers lui pour recevoir
  if (intention === 'aile') await bouger({ aARD: [232, 154], aAD: [300, 66] }, 650);                   // l'ailier droit remonte et appelle
  zoomSur(J('aARD').x, J('aARD').y, true);
  const opts = [{ nom: 'Sortir sur le tireur', aide: 'contrer son tir' }, { nom: 'Rester en 6-0', aide: 'fermer l’aile' }, { nom: 'Aider sur le pivot', aide: 'couper la passe' }], cles = ['tir', 'aile', 'pivot'];
  const i = await choisir('Ta défense ?', opts, 3000);
  zoomSur(0, 0, false);
  const choix = i < 0 ? 'rien' : cles[i], bon = choix === intention;
  if (choix === 'tir') await bouger({ d4: [J('aARD').x - 6, J('aARD').y - 18] }, 300);
  if (choix === 'pivot') await bouger({ d3: [J('aPIV').x, J('aPIV').y - 8], d4: [236, 96] }, 300);
  if (choix === 'aile') await bouger({ d5: [300, 40] }, 300);
  const cible = intention === 'pivot' ? J('aPIV') : intention === 'aile' ? J('aAD') : null;
  if (cible) await lancer(cible.x + 7, cible.y - 5, 260, cible);
  const but = Math.random() < (bon ? 0.18 : 0.78);
  await lancer(but ? 150 + Math.random() * 40 : 172, but ? -8 : 10, 300);
  if (but) marquer(1);
  const ind = { tir: 'Le pivot ne bougeait pas : il allait tirer.', pivot: 'Le pivot glissait vers lui : la passe au pivot arrivait.', aile: 'Leur ailier remontait en appelant : c’était le décalage.' }[intention];
  PT.journal.push({ tf: 'Défense', bon, but: !but });
  await resultat(`${but ? 'But encaissé.' : 'Stoppé !'} ${bon ? 'Bien lu.' : 'Mal lu.'}<br><small>${ind}</small>`, !but);
}

// ---------- Temps fort 3 : jet de 7 m dans la dernière minute ----------
async function tempsFort7m() {
  PT.minute = 59; if (PT.score[0] > PT.score[1]) PT.score[1]++; else if (PT.score[0] < PT.score[1] - 1) PT.score[0]++;
  ptEcran('Temps fort 3/3', '59’ : jet de 7 m pour Rioz. Le gardien adverse a déjà arrêté 2 penaltys en partant tôt.');
  placerEquipes(true);
  JOUEURS.forEach(j => { if (j.id !== 'aDC' && j.id !== 'gb') { j.y = Math.max(j.y, 170); if (j.camp === 'def') j.y = 172 + (j.x % 3) * 6; poser(j); } });
  await bouger({ aDC: [170, 121], gb: [170, 14] }, 600);
  ballonSur(J('aDC')); zoomSur(170, 60, true);
  // Le gardien choisit son côté au hasard, avec une tendance à partir du côté du bras du tireur
  const plonge = tirage({ gauche: 0.5, droite: 0.3, reste: 0.2 });
  const opts = [{ nom: 'Lucarne gauche' }, { nom: 'Ras du sol droite' }, { nom: 'Lob' }];
  const i = await choisir('Où tires-tu ?', opts, 4000);
  const zone = ['gauche', 'droite', 'lob'][i < 0 ? 0 : i];
  await bouger({ gb: [plonge === 'gauche' ? 156 : plonge === 'droite' ? 184 : 170, 14] }, 160);
  const p = zone === 'lob' ? (plonge === 'reste' ? 0.15 : 0.85) : zone === plonge ? 0.15 : plonge === 'reste' ? 0.55 : 0.88;
  const but = Math.random() < p;
  await lancer(but ? (zone === 'gauche' ? 150 : zone === 'droite' ? 190 : 170) : J('gb').x, but ? -8 : 12, 320);
  zoomSur(0, 0, false);
  if (but) marquer(0);
  PT.journal.push({ tf: '7 m', bon: but, but });
  await resultat(`${but ? 'Il est dedans !' : 'Arrêté !'}<br><small>Le gardien est parti ${plonge === 'reste' ? 'en restant debout' : 'à ' + plonge}.</small>`, but);
}

// ---------- Déroulé du prototype ----------
async function lancerProto() {
  PT.score = [24, 24]; PT.journal = [];
  app().innerHTML = `${ptBandeau('Prototype')}<main class="ecran-m">
    <h2>Temps forts</h2><p class="sous">Fin de match contre Lure, 24-24. Trois moments joués en direct : lis le jeu et décide vite.</p>
    <ul class="compo"><li><b>1</b><span>Attaque placée</span><em>lire la défense</em></li><li><b>2</b><span>Défense</span><em>lire leur attaque</em></li><li><b>3</b><span>Jet de 7 m</span><em>battre le gardien</em></li></ul></main>
    <div class="actions"><button class="btn principal" id="pt-go">C’est parti</button><button class="btn lien" id="pt-ret">Retour</button></div>`;
  document.getElementById('pt-ret').onclick = afficherAccueil;
  await new Promise(r => { document.getElementById('pt-go').onclick = r; });
  await tempsFortAttaque(); await tempsFortDefense(); await tempsFort7m();
  const res = PT.score[0] > PT.score[1] ? 'Victoire' : PT.score[0] < PT.score[1] ? 'Défaite' : 'Match nul';
  app().innerHTML = `${ptBandeau('Fin')}<main class="ecran-m"><h2>${res}</h2><p class="sous">Rioz ${PT.score[0]} · ${PT.score[1]} Lure</p>
    <ul class="compo">${PT.journal.map((t, i) => `<li><b>${i + 1}</b><span>${t.tf}</span><em>${t.bon ? 'bien lu' : 'mal lu'} · ${t.but ? 'réussi' : 'raté'}</em></li>`).join('')}</ul>
    <p class="sous">Rejoue plusieurs fois : la défense ne réagit pas toujours pareil.</p></main>
    <div class="actions"><button class="btn principal" id="pt-re">Rejouer</button><button class="btn lien" id="pt-acc">Accueil</button></div>`;
  document.getElementById('pt-re').onclick = lancerProto;
  document.getElementById('pt-acc').onclick = afficherAccueil;
}
