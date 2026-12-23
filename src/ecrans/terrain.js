// Le mini-terrain du direct : chaque possession se joue en petit, vue du dessus
// Rioz attaque toujours vers la droite. Le terrain fait 400 x 110 (40 m x 20 m, un peu tassé en hauteur).
const TERRAIN_W = 400, TERRAIN_H = 110, CY = TERRAIN_H / 2;
// Placements d'une équipe qui attaque vers la droite (but en x = 400)
const POS_ATT = { GB: [26, CY], AG: [372, 12], ARG: [318, 28], DC: [300, CY], ARD: [318, 82], AD: [372, 98], PIV: [350, CY + 6] };
// Placements d'une défense 6-0 devant le but de droite
const POS_DEF = { GB: [392, CY], AG: [362, 16], ARG: [346, 34], DC: [340, CY - 6], ARD: [346, 76], AD: [362, 94], PIV: [340, CY + 10] };
const POSTES_T = ['GB', 'AG', 'ARG', 'DC', 'ARD', 'AD', 'PIV'];
const miroir = ([x, y]) => [TERRAIN_W - x, TERRAIN_H - y];

function terrainHtml() {
  const arc = g => { const x = g ? TERRAIN_W : 0, s = g ? -1 : 1; return `<path d="M${x} ${CY - 46} Q${x + s * 62} ${CY - 30} ${x + s * 62} ${CY} Q${x + s * 62} ${CY + 30} ${x} ${CY + 46}" class="t-6m"/><path d="M${x} ${CY - 54} Q${x + s * 92} ${CY - 38} ${x + s * 92} ${CY} Q${x + s * 92} ${CY + 38} ${x} ${CY + 54}" class="t-9m"/>`; };
  const pions = eq => POSTES_T.map(p => `<g class="pion ${eq ? 'adv' : 'rioz'}${p === 'GB' ? ' gb' : ''}" data-eq="${eq}" data-p="${p}"><circle r="5.2"/></g>`).join('');
  return `<div class="terrain" id="terrain" aria-hidden="true"><svg viewBox="0 0 ${TERRAIN_W} ${TERRAIN_H}" preserveAspectRatio="xMidYMid meet">
    <rect class="t-sol" x="0" y="0" width="${TERRAIN_W}" height="${TERRAIN_H}" rx="6"/>
    <line class="t-ligne" x1="${TERRAIN_W / 2}" y1="0" x2="${TERRAIN_W / 2}" y2="${TERRAIN_H}"/>${arc(0)}${arc(1)}
    <rect class="t-but" x="-3" y="${CY - 9}" width="5" height="18"/><rect class="t-but" id="t-but-d" x="${TERRAIN_W - 2}" y="${CY - 9}" width="5" height="18"/>
    ${pions(0)}${pions(1)}<g class="t-balle" id="t-balle"><circle r="3.2"/></g></svg></div>`;
}
const pionT = (eq, p) => document.querySelector(`#terrain .pion[data-eq="${eq}"][data-p="${p}"]`);
function placerT(el, [x, y], ms) { if (!el) return; el.style.transitionDuration = `${Math.round(ms)}ms`; el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; }
// Met les deux équipes en place : l'équipe qui attaque, l'autre en défense
function miseEnPlaceT(iAtt, ms, recule) {
  for (const p of POSTES_T) {
    let a = POS_ATT[p], d = POS_DEF[p];
    if (recule) { a = [a[0] - 150, a[1]]; d = p === 'GB' ? d : [d[0] - 40, d[1]]; }
    placerT(pionT(iAtt, p), iAtt === 0 ? a : miroir(a), ms);
    placerT(pionT(1 - iAtt, p), iAtt === 0 ? d : miroir(d), ms);
  }
}
const T = { vu: 0, file: [], enCours: false };
function initTerrain() {
  const d = M.d; T.vu = d.evenements.length; T.file = []; T.enCours = false; T.dernierEq = null;
  miseEnPlaceT(d.iAtt || 0, 0);
  const b = document.getElementById('t-balle'); placerT(b, d.iAtt === 1 ? miroir(POS_ATT.DC) : POS_ATT.DC, 0);
}
// Appelée après chaque avancée du direct : les nouvelles possessions entrent dans la file
function majTerrain(delai) {
  const d = M.d; if (!d || !document.getElementById('terrain')) return;
  const nouveaux = d.evenements.slice(T.vu); T.vu = d.evenements.length;
  for (const e of nouveaux) if (!e.tf) T.file.push(e);
  if (T.file.length > 2) T.file = T.file.slice(-2); // en accéléré, on ne garde que les dernières actions
  if (!T.enCours && T.file.length) jouerPossessionT(T.file.shift(), Math.max(500, delai || 1000));
}
const attendreT = ms => new Promise(r => setTimeout(r, ms));
async function jouerPossessionT(e, duree) {
  T.enCours = true;
  const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const v = Math.min(1, duree / 1400), pas = (reduit ? 0 : 260) * v, eq = e.eq, M2 = p => eq === 0 ? p : miroir(p);
  const balle = document.getElementById('t-balle'), d = M.d;
  const tireur = d && d.parId[e.j], poste = tireur && POSTES_T.includes(tireur.poste) && tireur.poste !== 'GB' ? tireur.poste : 'ARG';
  if (!e.placee) { // contre-attaque : on part de loin et on court
    miseEnPlaceT(eq, 0, true); placerT(balle, M2([POS_ATT[poste][0] - 150, POS_ATT[poste][1]]), 0);
    await attendreT(30);
    placerT(pionT(eq, poste), M2([336, POS_ATT[poste][1] * 0.6 + CY * 0.4]), pas * 2.2);
    placerT(balle, M2([336, POS_ATT[poste][1] * 0.6 + CY * 0.4]), pas * 2.2);
    for (const p of POSTES_T) if (p !== 'GB') placerT(pionT(1 - eq, p), M2([POS_DEF[p][0] - 30, POS_DEF[p][1]]), pas * 2.6);
    await attendreT(pas * 2.2);
  } else {
    if (T.dernierEq !== eq) { miseEnPlaceT(eq, pas * 1.6); placerT(balle, M2(POS_ATT.DC), pas * 1.6); await attendreT(pas * 1.6); }
    // une ou deux passes avant le tir
    const relais = ['DC', 'ARG', 'ARD'].filter(p => p !== poste);
    for (const p of [relais[Math.floor(Math.random() * relais.length)], poste]) { placerT(balle, M2(POS_ATT[p]), pas * 0.9); await attendreT(pas * 0.9); }
    placerT(pionT(eq, poste), M2([POS_ATT[poste][0] + 12, POS_ATT[poste][1] + (CY - POS_ATT[poste][1]) * 0.15]), pas);
    placerT(balle, M2([POS_ATT[poste][0] + 12, POS_ATT[poste][1] + (CY - POS_ATT[poste][1]) * 0.15]), pas);
    await attendreT(pas);
  }
  // le tir, l'arrêt ou la perte
  const gbD = pionT(1 - eq, 'GB'), cible = [TERRAIN_W - 2, CY + (Math.random() - 0.5) * 14];
  if (e.type === 'perte') {
    const def = pionT(1 - eq, POSTES_T[2 + Math.floor(Math.random() * 3)]);
    const pos = def && def.style.transform.match(/-?[\d.]+/g); if (pos) placerT(balle, [+pos[0], +pos[1]], pas);
    await attendreT(pas);
  } else if (e.type === 'but') {
    placerT(balle, M2(cible), pas * 0.8); await attendreT(pas * 0.8);
    const but = document.querySelector(eq === 0 ? '#t-but-d' : '#terrain .t-but'); if (but) { but.classList.remove('flash'); void but.getBoundingClientRect(); but.classList.add('flash'); }
  } else if (e.type === 'arret') {
    placerT(gbD, M2([388, cible[1]]), pas * 0.6); placerT(balle, M2([386, cible[1]]), pas * 0.8); await attendreT(pas * 0.8);
  } else { // poteau ou à côté
    placerT(balle, M2([TERRAIN_W + 2, CY + (Math.random() < 0.5 ? -16 : 16)]), pas * 0.8); await attendreT(pas * 0.8);
  }
  T.dernierEq = e.type === 'but' || e.type === 'arret' || e.type === 'perte' || e.type === 'poteau' || e.type === 'hors' ? 1 - eq : eq;
  await attendreT(pas * 0.6);
  T.enCours = false;
  if (T.file.length) jouerPossessionT(T.file.shift(), duree);
}
