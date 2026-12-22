// Les temps forts jouables, en plus de la contre-attaque : 7 m (tireur ou gardien), tir de loin, face-à-face,
// suspension, pivot, kung-fu, interception et contre. Trois par match, choisis par le moteur selon le contexte.
// Vues : derrière le porteur (comme une caméra télé placée dans son dos), subjective du tireur, ou depuis tes buts.

const MAILLOT_RIOZ = '#FF7A1A', MAILLOT_ADV = '#14365F', MAILLOT_GB_ADV = '#F2C230';
const CIBLES_TF = { hg: { x: -1.1, h: 1.7 }, hd: { x: 1.1, h: 1.7 }, bg: { x: -1.15, h: 0.3 }, bd: { x: 1.15, h: 0.3 }, mi: { x: 0, h: 0.25 }, lob: { x: 0, h: 1.85, lob: true } };
const CIBLES_GB = { hg: { x: -1.1, h: 1.7 }, hd: { x: 1.1, h: 1.7 }, bg: { x: -1.15, h: 0.3 }, bd: { x: 1.15, h: 0.3 }, mi: { x: 0, h: 1.1, lob: true } };
const POS_GANTS = { hg: { x: 72, y: 136, e: 28 }, hd: { x: 288, y: 136, e: 28 }, bg: { x: 72, y: 290, e: 30 }, bd: { x: 288, y: 290, e: 30 }, mi: { x: 180, y: 150, e: 40 }, repos: { x: 180, y: 300, e: 54 } };
const LIBELLE_ZONE = { hg: 'en haut à gauche', hd: 'en haut à droite', bg: 'en bas à gauche', bd: 'en bas à droite', mi: 'au centre' };

// ---------- Avant chaque temps fort : comment ça marche ----------
const INTRO_TF = {
  contre_attaque: ['Le ballon arrive dans ton dos : touche « Une main » ou « Deux mains » quand il remplit le cercle.', 'Tu cours : regarde ce que fait leur gardien.', 'Choisis ta finition (lob, roucoulette, tir fort), puis déclenche quand l’aiguille est dans le vert.'],
  sept_tireur: ['Tu as 5 secondes pour observer le gardien : sa position, ses bras.', 'Touche la zone où tu tires. Les 6 boutons sont disposés comme le but.'],
  suspension: ['Ton arrière prend son élan, vu de derrière.', 'Au ralenti, choisis haut ou bas, gauche ou droite : regarde le bloc et le gardien.', 'Déclenche quand l’aiguille est dans le vert.'],
  pivot: ['Le défenseur central bouge devant ton pivot.', 'Touche « Passe au pivot » ou « Tir de loin » selon ce qu’il fait.', 'S’il reçoit, choisis de quel côté il se retourne.'],
  kungfu: ['Le ballon arrive en cloche : touche « Attraper en l’air » quand il remplit le cercle.', 'Encore en l’air, regarde le gardien et choisis lob, rebond ou tir fort.'],
  sept_gb: ['Tu es dans tes buts, le tireur prend son élan.', 'Attention aux feintes : plonger avant que le ballon parte, c’est souvent perdu.', 'Dès que le ballon part, touche la direction : haut ou bas, gauche ou droite, ou rester debout.'],
  neuf_gb: ['Regarde où ton bloc se place devant le tireur.', 'Choisis ta position dans le but : gauche, centre ou droite.', 'Quand le ballon part, touche « En haut » ou « En bas ».'],
  duel_gb: ['L’ailier fonce sur toi : touche « Sortir sur lui » au moment que tu choisis, ou reste sur ta ligne.', 'Quand il saute, regarde son bras et choisis ta parade.'],
  interception: ['Ils se font des passes devant toi.', 'Une seule tentative : touche « Couper ! » pendant la passe que tu peux atteindre.', 'Couper au mauvais moment, c’est laisser un trou derrière toi.'],
  contre: ['Le tireur prend son élan et saute.', 'Touche « Bras gauche » ou « Bras droit » au moment où il arme, du côté de son bras.']
};
function introTF(genre) {
  return new Promise(res => {
    const ecran = document.querySelector('.ecran-m.tf'); if (ecran) ecran.classList.add('intro');
    tfBas(`<div class="tf-intro"><b>Comment ça marche</b><ol>${(INTRO_TF[genre] || []).map(e => `<li>${e}</li>`).join('')}</ol></div>
      <button type="button" class="btn principal" id="tf-pret">C’est parti</button>`);
    document.getElementById('tf-pret').onclick = () => { if (ecran) ecran.classList.remove('intro'); tfBas(''); res(); };
  });
}

// ---------- Cadre commun ----------
async function tfPreparer(genre, o, vue, contexte) {
  const alea = Math.random;
  Object.assign(TF, {
    genre, vue, titre: GENRES_TF[genre].court, aria: vue === 'gb' ? 'Vue depuis tes buts' : 'Vue de derrière le porteur du ballon',
    dessin: null, acteurs: [], balleM: null, balle: null, anneau: 0, tenu: false, filet: null, flash: 0, course: false, defZ: null, yaw: 0, camX: 0, camZ: 12, gants: null,
    score: o.score ? o.score.slice() : [18 + Math.floor(alea() * 6), 0], adv: o.adv || smPioche(alea, ['LUR', 'CHE', 'MAI', 'DCE', 'VAL']),
    minute: o.minute || 20 + Math.floor(alea() * 35), note: o.joueur ? o.joueur.note : 58 + Math.floor(alea() * 20),
    fin: o.fin || null, libelle: o.libelle || 'Reprendre le match', rejouer: () => lancerTempsFort(genre)
  });
  if (!o.score) TF.score[1] = TF.score[0] + Math.floor(alea() * 3) - 1;
  tfEcran(contexte);
  TF.introAFaire = true; // la consigne s'affiche quand la scène est en place, juste avant la première animation
}
const nomTF = (o, defaut) => esc(o.joueur ? o.joueur.nom : defaut);
function majScoreTF() { const e = document.querySelector('.score .pts'); if (e) e.innerHTML = `<b class="dom">${TF.score[0]}</b><i>·</i>${TF.score[1]}`; }
function dessinerActeurs(ctx) {
  const items = TF.acteurs.map(a => ({ ...a, k: 'j' }));
  if (TF.balleM) items.push({ ...TF.balleM, k: 'b' });
  items.sort((a, b) => TF.vue === 'gb' ? b.z - a.z : a.z - b.z); // du plus loin au plus près
  for (const a of items) {
    if (a.k === 'b') { const p = proj(a.x, a.z, a.h); if (p) dessinerBallon(ctx, p.x, p.y, Math.min(40, Math.max(3, 0.11 * p.s))); }
    else silhouetteFace(ctx, a.x, a.z, a.pose, a.maillot, a.ouv, a.h);
  }
}
function sceneTF(ctx) { if (TF.vue !== 'gb') viserBut(); else TF.yaw = 0; dessinerSalle(ctx); dessinerActeurs(ctx); }
function cadreGB(ctx) { // tes poteaux et ta barre, vus de l'intérieur du but
  const ep = 12, n = 8;
  for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? '#FFFFFF' : '#D7262E'; ctx.fillRect(i * W / 6, 0, W / 6, ep); }
  for (const x of [0, W - ep]) for (let i = 0; i < n; i++) { ctx.fillStyle = i % 2 ? '#FFFFFF' : '#D7262E'; ctx.fillRect(x, ep + i * (H - ep) / n, ep, (H - ep) / n); }
}
function gantsGB(ctx) {
  const g = TF.gants || POS_GANTS.repos;
  for (const sx of [-1, 1]) {
    ctx.fillStyle = '#2FA35E'; ctx.beginPath(); ctx.ellipse(g.x + sx * (g.e + 14), g.y + 34, 16, 30, sx * 0.5, 0, 7); ctx.fill(); // tes manches
    ctx.fillStyle = '#F2C230'; ctx.beginPath(); ctx.ellipse(g.x + sx * g.e, g.y, 19, 24, sx * 0.3, 0, 7); ctx.fill();
    ctx.strokeStyle = '#8A6A00'; ctx.lineWidth = 2; ctx.stroke();
  }
}
function mainsDefense(ctx, cote, k) { // tes bras de défenseur qui montent au contre
  for (const sx of [-1, 1]) {
    const leve = cote ? (sx === cote ? k : k * 0.6) : 0, x = W / 2 + sx * 70 + (cote || 0) * 30 * k, y = H - 20 - leve * 210;
    ctx.fillStyle = MAILLOT_RIOZ; ctx.beginPath(); ctx.ellipse(W / 2 + sx * 80, H + 10, 34, 40, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = MAILLOT_RIOZ; ctx.lineWidth = 26; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(W / 2 + sx * 80, H); ctx.lineTo(x, y + 20); ctx.stroke();
    ctx.fillStyle = '#E0A882'; ctx.beginPath(); ctx.ellipse(x, y, 17, 22, 0, 0, 7); ctx.fill();
  }
}
const chronoTF = '<div class="tf-temps"><i id="tf-chr"></i></div>';
const boutonsTF = (liste, cls) => `<div class="${cls || (liste.length === 3 ? 'tf-trois' : 'tf-deux')}">${liste.map(b => b ? `<button type="button" class="tf-btn" data-c="${b[0]}"><b>${b[1]}</b>${b[2] ? `<span>${b[2]}</span>` : ''}</button>` : '<span></span>').join('')}</div>`;
// Anime une scène tout en attendant un appui : rend { id, t } (t de 0 à 1 dans la scène) ou null si rien n'est touché
async function tfFenetre(duree, maj, html) {
  if (TF.introAFaire) { TF.introAFaire = false; rendu(); await introTF(TF.genre); }
  return new Promise(res => {
    let fini = false, cur = 0;
    tfBas(html);
    const fin = v => { if (fini) return; fini = true; res(v); };
    document.querySelectorAll('#tf-bas [data-c]').forEach(b => { const f = e => { if (e) e.preventDefault(); fin({ id: b.dataset.c, t: cur }); }; b.onpointerdown = f; b.onclick = f; });
    const t0 = performance.now(), d = duree / TFX, chr = document.getElementById('tf-chr'), jeton = TF.jeton;
    const pas = now => {
      if (fini || TF.jeton !== jeton) return; if (!document.getElementById('tf-canvas')) return fin(null);
      cur = Math.min(1, (now - t0) / d); TF.temps = now; if (chr) chr.style.transform = `scaleX(${1 - cur})`;
      if (maj) maj(cur); rendu();
      if (cur < 1) requestAnimationFrame(pas); else fin(null);
    };
    requestAnimationFrame(pas);
  });
}
function jaugeTF(largeur, titre) {
  return new Promise(res => {
    tfBas(`<p class="tf-q">${titre}</p><div class="tf-saut"><span class="vert" style="left:${(50 - largeur * 50).toFixed(1)}%;width:${(largeur * 100).toFixed(1)}%"></span><i id="tf-aig"></i></div>
      <button class="btn principal" id="tf-go">Déclencher</button>`);
    const t0 = performance.now(), periode = 1150 / TFX, aig = document.getElementById('tf-aig'), jeton = TF.jeton; let fini = false;
    const pos = () => { const u = ((performance.now() - t0) % periode) / periode; return u < 0.5 ? u * 2 : 2 - u * 2; };
    const boucle = () => { if (fini || !aig.isConnected) return; aig.style.left = (pos() * 100).toFixed(1) + '%'; rendu(); requestAnimationFrame(boucle); };
    boucle();
    document.getElementById('tf-go').onclick = () => { if (fini) return; fini = true; const d = Math.abs(pos() - 0.5); res(d <= largeur / 2 ? 1 - d / (largeur / 2) * 0.4 : Math.max(0, 0.5 - (d - largeur / 2) * 2)); };
    setTimeout(() => { if (!fini && TF.jeton === jeton) { fini = true; res(0.1); } }, 4500 / TFX);
  });
}
// Un tir de Rioz vers le but adverse ; le gardien plonge du bon côté si le tir est arrêté
async function tirAuBut(dep, cible, but, duree) {
  const gk = TF.acteurs.find(a => a.gk), gx0 = gk.x, gz0 = gk.z;
  const plonge = but ? (cible.x >= gx0 ? gx0 - 0.8 : gx0 + 0.8) : cible.x, haut = cible.h > 1 ? 0.45 : 0;
  const arrivee = but ? { x: cible.x, z: 0.05, h: cible.h } : { x: cible.x * 0.8, z: gz0 + 0.1, h: Math.max(0.6, cible.h * 0.9) };
  tfBas('');
  await animer(duree || 600, t => {
    TF.balleM = { x: dep.x + (arrivee.x - dep.x) * t, z: dep.z + (arrivee.z - dep.z) * t, h: dep.h + (arrivee.h - dep.h) * t + (cible.lob ? Math.sin(t * Math.PI) * 1.3 : 0) };
    const k = Math.max(0, Math.min(1, (t - 0.25) / 0.55)); if (k > 0) { gk.x = gx0 + (plonge - gx0) * k; gk.pose = 'etoile'; gk.ouv = k; gk.h = haut * Math.sin(k * Math.PI / 2); }
  });
  if (but) { TF.filet = proj(cible.x, 0, cible.h); TF.score[0]++; majScoreTF(); smVibrer(); son('filet'); son('but'); }
  else { son('arret'); } if (!but) await animer(320, t => { TF.balleM = { x: arrivee.x + (arrivee.x < 0 ? -2 : 2) * t, z: arrivee.z + 2.5 * t, h: arrivee.h + Math.sin(t * Math.PI) * 0.6 }; });
  TF.balleM = null;
  await animer(450, t => { TF.flash = but ? 0.25 * (1 - t) : 0; });
  TF.filet = null; TF.flash = 0;
}
// Un tir adverse vers tes buts (vue gardien) : tes gants vont vers dir
async function tirVersGB(dep, cible, arret, dir) {
  const g0 = { ...(TF.gants || POS_GANTS.repos) }, g1 = POS_GANTS[dir] || g0, z1 = 1.8;
  tfBas('');
  await animer(520, t => {
    TF.balleM = { x: dep.x + (cible.x - dep.x) * t, z: dep.z + (z1 - dep.z) * t, h: dep.h + (cible.h - dep.h) * t + (cible.lob ? Math.sin(t * Math.PI) * 1.2 : 0) };
    const k = Math.min(1, t * 1.6); TF.gants = { x: g0.x + (g1.x - g0.x) * k, y: g0.y + (g1.y - g0.y) * k, e: g0.e + (g1.e - g0.e) * k };
  });
  if (arret) { smVibrer(); son('arret'); await animer(380, t => { TF.balleM = { x: cible.x + (cible.x < 0 ? -1 : 1) * 3 * t, z: z1 + 4 * t, h: cible.h + Math.sin(t * Math.PI) }; }); }
  else { TF.score[1]++; majScoreTF(); son('filet'); son('butContre'); await animer(300, t => { TF.balleM = { x: cible.x, z: z1 - 1.2 * t, h: cible.h }; }); }
  TF.balleM = null;
  await animer(350, t => { TF.flash = arret ? 0.2 * (1 - t) : 0; });
  TF.flash = 0;
}
const chanceNote = (base, note) => Math.max(0.03, Math.min(0.95, base + (note - 65) / 200));

// ---------- 7 m : tu tires ----------
async function tfSeptTireur(o) {
  await tfPreparer('sept_tireur', o, 'att', `Tu es ${nomTF(o, 'le tireur')}, seul face au gardien. Regarde-le bien avant de choisir.`);
  TF.camX = 0; TF.camZ = 7.8;
  const alea = Math.random, c = alea() < 0.5 ? -1 : 1;
  const st = smPioche(alea, [
    { type: 'penche', bon: c < 0 ? ['hd', 'bd'] : ['hg', 'bg'], lecture: `Il se décalait côté ${c < 0 ? 'gauche' : 'droit'} : l’autre côté était ouvert.` },
    { type: 'bas', bon: ['hg', 'hd'], lecture: 'Il restait accroupi, bras bas : les lucarnes étaient libres.' },
    { type: 'haut', bon: ['bg', 'bd', 'mi'], lecture: 'Il levait les bras très haut : il fallait viser bas.' },
    { type: 'avance', bon: ['lob'], lecture: 'Il avançait sur toi pour fermer les angles : la balle piquée passait.' }]);
  const gk = { gk: true, x: st.type === 'penche' ? c * 0.55 : 0, z: st.type === 'avance' ? 1.3 : 0.5, pose: st.type === 'haut' ? 'bloc' : st.type === 'bas' ? 'garde' : 'sortie', maillot: MAILLOT_GB_ADV, h: 0 };
  TF.acteurs = [gk];
  TF.dessin = ctx => { sceneTF(ctx); dessinerMains(ctx, true); };
  const bx = gk.x, bz = gk.z;
  const r = await tfFenetre(5200, t => { gk.x = bx + Math.sin(t * 18) * 0.12; if (st.type === 'avance') gk.z = bz + Math.sin(t * 9) * 0.25; },
    `<p class="tf-q">Où tires-tu ?</p>${chronoTF}${boutonsTF([['hg', 'Lucarne', 'gauche'], ['lob', 'Piquée', 'par-dessus'], ['hd', 'Lucarne', 'droite'], ['bg', 'Ras du sol', 'gauche'], ['mi', 'Jambes', 'entre elles'], ['bd', 'Ras du sol', 'droite']], 'tf-trois tf-six')}`);
  const id = r && r.id, bon = !!id && st.bon.includes(id);
  const but = Math.random() < (!id ? 0.2 : chanceNote(bon ? 0.8 : 0.3, TF.note));
  await tirAuBut({ x: 0, z: 7.2, h: 1.6 }, CIBLES_TF[id || 'mi'], but);
  return finTempsFort(but, but ? (bon ? 'But ! Bien lu.' : 'But quand même.') : !id ? 'Trop long : tir précipité, arrêté.' : bon ? 'Arrêté : bon choix, il a deviné.' : 'Arrêté : il t’attendait là.', st.lecture);
}

// ---------- Tir en suspension (vue de derrière) ----------
async function tfSuspension(o) {
  const alea = Math.random, c = alea() < 0.5 ? -1 : 1;
  await tfPreparer('suspension', o, 'att', `Caméra dans le dos de ${nomTF(o, 'ton arrière')}, à 9 m. Choisis ton coin pendant le saut, puis déclenche au sommet.`);
  TF.camX = c * 4.6; TF.camZ = 16;
  const blocHaut = alea() < 0.5, gkCote = alea() < 0.5 ? -1 : 1;
  const tireur = { x: c * 3, z: 11.5, pose: 'course', maillot: MAILLOT_RIOZ, h: 0 };
  const d1 = { x: c * 2.3, z: 7.1, pose: blocHaut ? 'bloc' : 'garde', maillot: MAILLOT_ADV, h: 0 }, d2 = { x: c * 3.5, z: 7.3, pose: blocHaut ? 'bloc' : 'passe', maillot: MAILLOT_ADV, h: 0 };
  const gk = { gk: true, x: gkCote * 0.5, z: 0.6, pose: 'garde', maillot: MAILLOT_GB_ADV, h: 0 };
  TF.acteurs = [tireur, d1, d2, gk]; TF.dessin = sceneTF;
  tfBas('<p class="tf-q">Prends ton élan…</p>');
  await animer(1300, t => { tireur.z = 11.5 - 2 * t; TF.camZ = 16 - 1.6 * t; });
  tireur.pose = 'arme';
  const r = await tfFenetre(4200, t => { const k = Math.min(1, t * 3); tireur.h = 0.7 * Math.sin(k * Math.PI / 2); if (blocHaut) d1.h = d2.h = 0.35 * Math.sin(k * Math.PI / 2); },
    `<p class="tf-q">Au ralenti : où vises-tu ?</p>${chronoTF}${boutonsTF([['hg', 'Haut', 'gauche'], ['hd', 'Haut', 'droite'], ['bg', 'Bas', 'gauche'], ['bd', 'Bas', 'droite']])}`);
  const id = r && r.id;
  const q = id ? await jaugeTF(0.18 + (TF.note - 55) / 300, 'Déclenche au sommet du saut !') : 0;
  const bonId = (blocHaut ? 'b' : 'h') + (gkCote > 0 ? 'g' : 'd');
  const base = !id ? 0.1 : id === bonId ? 0.74 : id[0] === bonId[0] ? 0.42 : id[1] === bonId[1] ? 0.3 : 0.14;
  const but = Math.random() < chanceNote(base * (0.55 + 0.45 * q), TF.note);
  await tirAuBut({ x: tireur.x, z: tireur.z - 0.5, h: 2.3 }, CIBLES_TF[id || 'hd'], but, 560);
  const lecture = `${blocHaut ? 'Le bloc sautait bras tendus : il fallait passer dessous.' : 'Le bloc restait bas : la lucarne était libre.'} Le gardien penchait à ${gkCote > 0 ? 'droite' : 'gauche'}, l’autre côté était ouvert.`;
  return finTempsFort(but, but ? 'But en suspension !' : !id ? 'Retombé sans tirer : marcher.' : blocHaut && id[0] === 'h' ? 'Contré par le bloc.' : 'Arrêté.', lecture);
}

// ---------- Jeu avec le pivot (vue de derrière le demi-centre) ----------
async function tfPivot(o) {
  const alea = Math.random, piv = o.joueur ? o.joueur.nom : 'ton pivot';
  await tfPreparer('pivot', o, 'att', `Caméra dans ton dos : tu as le ballon à 9 m, ${esc(piv)} se bat au pivot. Lis le défenseur central avant de choisir.`);
  TF.camX = -1.6; TF.camZ = 14.6;
  const moi = { x: 0, z: 10.4, pose: 'passe', maillot: MAILLOT_RIOZ, h: 0 }, pivot = { x: 0.4, z: 6.5, pose: 'bras', maillot: MAILLOT_RIOZ, h: 0 };
  const dc = { x: 0, z: 6.1, pose: 'garde', maillot: MAILLOT_ADV, h: 0 }, dg = { x: -2, z: 6.2, pose: 'garde', maillot: MAILLOT_ADV, h: 0 }, dd = { x: 2.1, z: 6.2, pose: 'garde', maillot: MAILLOT_ADV, h: 0 };
  const gk = { gk: true, x: 0, z: 0.6, pose: 'garde', maillot: MAILLOT_GB_ADV, h: 0 };
  TF.acteurs = [moi, pivot, dc, dg, dd, gk]; TF.dessin = sceneTF;
  const phase = alea() * 6, sortie = t => Math.max(0, Math.sin(t * Math.PI * 3 + phase)); // il sort sur toi puis revient, deux à trois fois
  const r = await tfFenetre(4400, t => { const s = sortie(t); dc.z = 6.1 + 2 * s; dc.pose = s > 0.5 ? 'sortie' : 'garde'; pivot.x = 0.4 + Math.sin(t * 7) * 0.15; },
    `<p class="tf-q">Passe ou tir ?</p>${chronoTF}${boutonsTF([['passe', 'Passe au pivot', 'dans son dos'], ['tir', 'Tir de loin', 'au-dessus']])}`);
  const sorti = r ? sortie(r.t) > 0.5 : false;
  if (!r) return finTempsFort(false, 'Trop long : passif sifflé.', 'Le défenseur central sortait sur toi par moments : c’était le moment de servir le pivot.');
  if (r.id === 'tir') {
    const but = Math.random() < chanceNote(sorti ? 0.18 : 0.5, TF.note);
    await tirAuBut({ x: 0, z: 10, h: 2.2 }, CIBLES_TF[Math.random() < 0.5 ? 'hg' : 'hd'], but);
    return finTempsFort(but, but ? 'But de loin !' : sorti ? 'Contré : il était sorti sur toi.' : 'Arrêté.', sorti ? 'Quand le central sort sur toi, le pivot est libre dans son dos.' : 'Le central restait collé au pivot : le tir de loin était la bonne option.');
  }
  // la passe part
  tfBas('');
  await animer(450, t => { TF.balleM = { x: moi.x + (pivot.x - moi.x) * t, z: moi.z + (pivot.z - moi.z) * t, h: 1.4 - Math.sin(t * Math.PI) * 0.6 }; if (!sorti) { dc.x = pivot.x * t; } });
  TF.balleM = null;
  if (!sorti) return finTempsFort(false, 'Passe interceptée.', 'Le central était resté collé au pivot : il fallait attendre qu’il sorte sur toi, ou tirer.');
  smVibrer();
  // 2. le pivot reçoit : son dernier défenseur s'appuie d'un côté, il faut pivoter de l'autre
  const appui = alea() < 0.5 ? -1 : 1;
  dc.z = 5.7; dc.x = pivot.x + appui * 0.55; dc.pose = 'passe';
  const r2 = await tfFenetre(3000, t => { TF.camZ = 14.6 - 3.4 * Math.min(1, t * 2); TF.camX = -1.6 + 1.2 * Math.min(1, t * 2); dc.x = pivot.x + appui * (0.55 + Math.sin(t * 10) * 0.05); },
    `<p class="tf-q">${esc(piv)} a le ballon : pivote !</p>${chronoTF}${boutonsTF([['g', 'À gauche', ''], ['d', 'À droite', '']])}`);
  const bonSens = r2 && (r2.id === 'g' ? -1 : 1) === -appui;
  const but = Math.random() < (!r2 ? 0.15 : chanceNote(bonSens ? 0.74 : 0.25, TF.note));
  const sens = r2 ? (r2.id === 'g' ? -1 : 1) : appui;
  pivot.x += sens * 0.5;
  await tirAuBut({ x: pivot.x, z: 6, h: 1.4 }, CIBLES_TF[sens < 0 ? 'bg' : 'bd'], but, 480);
  return finTempsFort(but, but ? 'But du pivot !' : bonSens ? 'Arrêté : bien pivoté, le gardien sort la parade.' : 'Bloqué par son défenseur.', `Son défenseur s’appuyait côté ${appui < 0 ? 'gauche' : 'droit'} : il fallait pivoter de l’autre côté.`);
}

// ---------- Kung-fu à l'aile (vue subjective) ----------
async function tfKungfu(o) {
  const alea = Math.random, c = alea() < 0.5 ? -1 : 1;
  await tfPreparer('kungfu', o, 'att', `Tu es ${nomTF(o, 'l’ailier')}. ${esc(o.passeur || 'Ton demi-centre')} lobe le ballon dans la zone : attrape-le en l’air.`);
  TF.camX = c * 6.5; TF.camZ = 7.5;
  TF.gardien = smPioche(alea, [{ type: 'sortie', bon: 'lob' }, { type: 'ligne', bon: 'fort' }, { type: 'etoile', bon: 'rebond' }]);
  const gk = { gk: true, x: c * 0.4, z: 0.5, pose: 'garde', maillot: MAILLOT_GB_ADV, h: 0 };
  TF.acteurs = [gk];
  TF.dessin = ctx => {
    sceneTF(ctx);
    if (TF.balle) {
      if (TF.anneau) { ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(W / 2, H - 52, TF.anneau, 0, 7); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(W / 2, H - 52, 30, 0, 7); ctx.stroke();
      dessinerBallon(ctx, TF.balle.x, TF.balle.y, TF.balle.r);
    }
    dessinerMains(ctx, TF.tenu);
  };
  const ideal = 0.85;
  const r = await tfFenetre(1900, t => {
    const k = Math.min(1, t / ideal); TF.camX = c * (6.5 - 2.6 * k); TF.camZ = 7.5 - 2.6 * k;
    TF.balle = { x: W / 2 - c * W * 0.45 * (1 - k), y: (H - 52) - Math.sin(k * Math.PI) * 150 - (1 - k) * 60, r: 6 + 22 * k * k };
    TF.anneau = 30 + 140 * (1 - k);
  }, `<p class="tf-q">Attrape quand le ballon remplit le cercle</p>${boutonsTF([['prise', 'Attraper en l’air', 'au bon moment']], 'tf-un')}`);
  TF.balle = null; TF.anneau = 0;
  const q = r ? Math.max(0, 1 - Math.abs(r.t - ideal) / 0.12) : 0;
  if (q <= 0) { verdict('Échappé !', 'rate'); await animer(500, () => { }); return finTempsFort(false, r && r.t < ideal ? 'Trop tôt : le ballon passe au-dessus.' : 'Trop tard : le ballon file en touche.', 'Vise le moment où le ballon remplit le cercle.'); }
  TF.tenu = true; smVibrer(); verdict(q > 0.7 ? 'En l’air !' : 'Attrapé', q > 0.7 ? 'bon' : '');
  const g = TF.gardien;
  const r2 = await tfFenetre(2200, t => {
    if (g.type === 'sortie') { gk.z = 0.5 + 2 * t; gk.x = c * (0.4 + 0.8 * t); gk.pose = 'sortie'; }
    if (g.type === 'etoile') { gk.z = 0.5 + 0.8 * t; gk.x = c * (0.4 + 0.5 * t); gk.pose = t > 0.4 ? 'etoile' : 'garde'; gk.ouv = Math.max(0, t - 0.4) * 1.6; }
    if (g.type === 'ligne') { gk.x = c * (0.4 + 0.6 * t); }
  }, `<p class="tf-q">Toujours en l’air : ta finition ?</p>${chronoTF}${boutonsTF([['lob', 'Lob', 'par-dessus'], ['rebond', 'Rebond', 'au sol'], ['fort', 'Tir fort', 'premier poteau']])}`);
  const id = r2 && r2.id, bon = id === g.bon;
  const but = Math.random() < (!id ? 0.1 : chanceNote((bon ? 0.75 : 0.25) * (0.6 + 0.4 * q), TF.note));
  TF.tenu = false;
  const cible = id === 'lob' ? { x: -c * 0.4, h: 1.8, lob: true } : id === 'rebond' ? { x: -c * 0.9, h: 0.25 } : { x: c * 1.2, h: 0.9 };
  await tirAuBut({ x: TF.camX, z: TF.camZ - 0.8, h: 1.9 }, cible, but, 500);
  const lecture = { lob: 'Il sortait vers toi : le lob passait au-dessus.', fort: 'Il restait sur sa ligne : un tir fort au premier poteau.', rebond: 'Il se jetait en étoile : le rebond au sol le prenait à contre-pied.' }[g.bon];
  return finTempsFort(but, but ? 'Kung-fu réussi !' : !id ? 'Retombé dans la zone avec le ballon.' : bon ? 'Arrêté : bonne lecture, geste un peu court.' : 'Arrêté : il t’attendait.', lecture);
}

// ---------- 7 m contre toi (vue gardien) ----------
async function tfSeptGB(o) {
  const alea = Math.random;
  await tfPreparer('sept_gb', o, 'gb', `Tu es ${nomTF(o, 'le gardien')}, ${esc(o.advNom || 'leur tireur')} est sur la ligne des 7 m. Plonge au départ du ballon, pas avant.`);
  TF.camX = 0; TF.camZ = -0.6;
  const feinte = alea() < 0.45, cle = smPioche(alea, ['hg', 'hd', 'bg', 'bd', 'mi']), cible = CIBLES_GB[cle], cote = Math.sign(cible.x);
  const tireur = { x: 0, z: 7.2, pose: 'garde', maillot: MAILLOT_ADV, h: 0 };
  TF.acteurs = [tireur]; TF.gants = { ...POS_GANTS.repos };
  TF.dessin = ctx => { sceneTF(ctx); cadreGB(ctx); gantsGB(ctx); };
  const tR = feinte ? 0.62 : 0.5, tA = tR + 0.2, main = { x: 0.35, z: 7.0, h: 2.1 };
  const pos = t => { const k = Math.max(0, Math.min(1, (t - tR) / (tA - tR))); return { x: main.x + (cible.x - main.x) * k, z: main.z + (1.8 - main.z) * k, h: main.h + (cible.h - main.h) * k + (cible.lob ? Math.sin(k * Math.PI) * 1.2 : 0) }; };
  const r = await tfFenetre(3600, t => {
    if (t < 0.32) { tireur.pose = 'garde'; tireur.x = Math.sin(t * 30) * 0.05; }
    else if (t < tR) {
      const feinteEnCours = feinte && t > 0.42 && t < 0.52; tireur.pose = feinteEnCours ? 'garde' : 'arme';
      tireur.x = (feinte && t < 0.52 ? -cote : cote) * 0.18; // il se penche du côté où il va tirer, sauf quand il feinte
    }
    TF.balleM = t >= tR && t <= tA ? pos(t) : null;
  }, `<p class="tf-q">Plonge !</p>${boutonsTF([['hg', 'Haut', 'gauche'], ['mi', 'Rester', 'debout'], ['hd', 'Haut', 'droite'], ['bg', 'Bas', 'gauche'], null, ['bd', 'Bas', 'droite']], 'tf-trois tf-six')}`);
  let reel = cle, arret = false, titre, dir = r && r.id;
  if (!r || r.t > tA) titre = 'Trop tard : le ballon est au fond.';
  else if (r.t < tR) {
    if (feinte) { reel = { hg: 'hd', hd: 'hg', bg: 'bd', bd: 'bg', mi: 'bd' }[r.id]; titre = 'Tu as plongé sur sa feinte.'; }
    else { arret = r.id === cle && Math.random() < 0.55; titre = arret ? 'Arrêt : pari gagnant !' : 'Parti trop tôt : il a vu ton plongeon.'; if (!arret && r.id === cle) reel = r.id === 'mi' ? 'bd' : { hg: 'hd', hd: 'hg', bg: 'bd', bd: 'bg' }[r.id]; }
  } else {
    const retard = (r.t - tR) / (tA - tR), memeCote = r.id !== 'mi' && Math.sign(CIBLES_GB[r.id].x) === cote;
    arret = Math.random() < (r.id === cle ? chanceNote(0.84 - retard * 0.3, TF.note) : memeCote ? 0.3 : 0.05);
    titre = arret ? 'Arrêt sur 7 m !' : r.id === cle ? 'Bon côté, mais il te passe sous les gants.' : 'Mauvais côté.';
  }
  const dep = TF.balleM || main; TF.balleM = null;
  await tirVersGB(dep, CIBLES_GB[reel], arret, dir || 'repos');
  return finTempsFort(arret, titre, `${feinte ? 'Il a feinté avant de tirer' : 'Il a tiré sans feinte'}, ${LIBELLE_ZONE[cle]}. Son épaule penchait du côté du tir au moment de lâcher le ballon.`);
}

// ---------- Tir de loin (vue gardien) ----------
async function tfNeufGB(o) {
  const alea = Math.random, c = alea() < 0.5 ? -1 : 1, blocCourt = alea() < 0.5;
  await tfPreparer('neuf_gb', o, 'gb', `Tu es ${nomTF(o, 'le gardien')}. ${esc(o.advNom || 'Leur arrière')} arme à 9 m, tes défenseurs montent au bloc. Partage le but avec eux.`);
  TF.camX = 0; TF.camZ = -0.6;
  const tireur = { x: c * 3.6, z: 10, pose: 'course', maillot: MAILLOT_ADV, h: 0 };
  const bx = blocCourt ? c * 2.1 : c * 0.9, b1 = { x: bx - 0.35, z: 6.6, pose: 'bloc', maillot: MAILLOT_RIOZ, h: 0 }, b2 = { x: bx + 0.35, z: 6.6, pose: 'bloc', maillot: MAILLOT_RIOZ, h: 0 };
  TF.acteurs = [tireur, b1, b2]; TF.gants = { ...POS_GANTS.repos };
  TF.dessin = ctx => { sceneTF(ctx); cadreGB(ctx); gantsGB(ctx); };
  const r = await tfFenetre(4800, t => { tireur.z = 10.6 - t * 0.8; tireur.x = c * (3.6 - t * 0.4); },
    `<p class="tf-q">Où te places-tu ?</p>${chronoTF}${boutonsTF([['g', 'Côté gauche', ''], ['m', 'Au centre', ''], ['d', 'Côté droit', '']])}`);
  const ouvert = blocCourt ? -c : c, place = r ? r.id : 'm', bonPlace = place === (ouvert < 0 ? 'g' : 'd');
  TF.gants = { ...POS_GANTS.repos, x: place === 'g' ? 128 : place === 'd' ? 232 : 180 };
  const haut = alea() < 0.5, cle = (haut ? 'h' : 'b') + (ouvert < 0 ? 'g' : 'd'), cible = CIBLES_GB[cle];
  tireur.pose = 'arme'; tireur.h = 0.5;
  const main = { x: tireur.x + 0.3, z: tireur.z - 0.2, h: 2.4 }, tR = 0.3;
  const r2 = await tfFenetre(1700, t => {
    const k = Math.max(0, (t - tR) / (1 - tR)); TF.balleM = t >= tR ? { x: main.x + (cible.x - main.x) * k, z: main.z + (1.8 - main.z) * k, h: main.h + (cible.h - main.h) * k } : null;
  }, `<p class="tf-q">Le ballon part : parade !</p>${boutonsTF([['h', 'En haut', ''], ['b', 'En bas', '']])}`);
  const reaction = r2 && r2.t >= tR && r2.id === cle[0];
  const arret = Math.random() < chanceNote((bonPlace ? 0.52 : place === 'm' ? 0.26 : 0.1) + (reaction ? 0.26 : 0), TF.note);
  const dep = TF.balleM || main; TF.balleM = null;
  await tirVersGB(dep, cible, arret, r2 ? (r2.id === 'h' ? 'h' : 'b') + (place === 'g' ? 'g' : place === 'd' ? 'd' : ouvert < 0 ? 'g' : 'd') : 'repos');
  return finTempsFort(arret, arret ? 'Arrêt de loin !' : bonPlace ? 'Bien placé, mais le tir était trop fort.' : 'Mal placé : le tir passe du côté libre.', `Ton bloc couvrait le côté ${blocCourt ? 'du premier poteau' : 'du second poteau'} : à toi l’autre côté. Le tir est parti ${LIBELLE_ZONE[cle]}.`);
}

// ---------- Face-à-face (vue gardien) ----------
async function tfDuelGB(o) {
  const alea = Math.random, c = alea() < 0.5 ? -1 : 1;
  await tfPreparer('duel_gb', o, 'gb', `Tu es ${nomTF(o, 'le gardien')}. ${esc(o.advNom || 'Leur ailier')} file seul vers toi. Choisis quand sortir, puis lis son bras.`);
  TF.camX = 0; TF.camZ = -0.6;
  const att = { x: c * 5, z: 13, pose: 'course', maillot: MAILLOT_ADV, h: 0 };
  TF.acteurs = [att]; TF.gants = { ...POS_GANTS.repos };
  TF.dessin = ctx => { sceneTF(ctx); if (TF.camZ < 0.4) cadreGB(ctx); gantsGB(ctx); };
  const r = await tfFenetre(2800, t => { att.z = 13 - 7 * t; att.x = c * (5 - 3 * t); }, `<p class="tf-q">Il arrive…</p>${chronoTF}${boutonsTF([['sortir', 'Sortir sur lui', 'réduire l’angle']], 'tf-un')}`);
  const sortie = r ? (r.t < 0.45 ? 'tot' : 'bien') : 'non';
  if (r) { const z0 = TF.camZ; await animer(300, t => { TF.camZ = z0 + 1.6 * t; att.z = 6 + 7 * (1 - r.t) * (1 - t); }); }
  const geste = sortie === 'tot' ? (alea() < 0.7 ? 'lob' : smPioche(alea, ['fort', 'roucoulette'])) : sortie === 'non' ? (alea() < 0.6 ? 'fort' : smPioche(alea, ['lob', 'roucoulette'])) : smPioche(alea, ['lob', 'fort', 'roucoulette']);
  att.pose = { lob: 'lob', fort: 'arme', roucoulette: 'roule' }[geste];
  const r2 = await tfFenetre(2200, t => { att.h = 0.6 * Math.sin(Math.min(1, t * 2.5) * Math.PI / 2); att.z = 6 - t * 0.6; },
    `<p class="tf-q">Il saute : ta parade ?</p>${chronoTF}${boutonsTF([['haut', 'Bras hauts', ''], ['poteau', 'Fermer le poteau', ''], ['bas', 'Rester bas', 'jambes serrées']])}`);
  const bonne = { lob: 'haut', fort: 'poteau', roucoulette: 'bas' }[geste], id = r2 && r2.id;
  const arret = Math.random() < (!id ? 0.08 : chanceNote((id === bonne ? 0.68 : 0.14) + (sortie === 'bien' ? 0.1 : 0), TF.note));
  const cible = { lob: { x: -c * 0.3, h: 1.9, lob: true }, fort: { x: c * 1.2, h: 0.6 }, roucoulette: { x: -c * 0.8, h: 0.2 } }[geste];
  const dir = { haut: 'mi', poteau: c < 0 ? 'bg' : 'bd', bas: 'repos' }[id] || 'repos';
  await tirVersGB({ x: att.x, z: att.z - 0.3, h: 1.7 + att.h }, cible, arret, dir);
  const lecture = { lob: 'Son bras montait vers l’avant, poignet cassé : un lob.', fort: 'Il armait loin derrière : un tir fort au poteau.', roucoulette: 'Il gardait le ballon bas : une roucoulette.' }[geste];
  return finTempsFort(arret, arret ? 'Face-à-face gagné !' : !id ? 'Pas de réaction : il marque.' : id === bonne ? 'Bonne lecture, il trouve quand même la faille.' : 'Mauvaise parade.', `${lecture}${sortie === 'tot' ? ' Sorti trop tôt, tu l’invitais à lober.' : sortie === 'bien' ? ' Ta sortie au bon moment lui fermait l’angle.' : ''}`);
}

// ---------- Interception (vue depuis ta défense) ----------
async function tfInterception(o) {
  const alea = Math.random;
  await tfPreparer('interception', o, 'gb', `Tu es ${nomTF(o, 'en défense')}. Ils font tourner le ballon devant toi : coupe une passe, mais une seule chance.`);
  TF.camX = 1.8; TF.camZ = 5.6;
  const A = [{ x: -5, z: 10.5 }, { x: 0, z: 10 }, { x: 5, z: 10.5 }].map(p => ({ ...p, pose: 'garde', maillot: MAILLOT_ADV, h: 0 }));
  const copains = [{ x: -3.2, z: 6.3 }, { x: -0.6, z: 6.6 }, { x: 4.6, z: 6.2 }].map(p => ({ ...p, pose: 'garde', maillot: MAILLOT_RIOZ, h: 0 }));
  TF.acteurs = [...A, ...copains]; TF.dessin = sceneTF;
  // la séquence de passes : rapides, puis une passe molle du centre vers ton côté, puis une dernière
  const chemin = [0, 1, 2, 1, 0, 1], avant = alea() < 0.5 ? 3 : 5, passes = [];
  for (let i = 0; i < avant; i++) passes.push({ de: chemin[i], vers: chemin[i + 1], d: 560 });
  passes.push({ de: 1, vers: 2, d: 1150, risque: true }, { de: 2, vers: 1, d: 560 });
  const total = passes.reduce((s, p) => s + p.d, 0), bornes = []; let acc = 0; for (const p of passes) { bornes.push(acc / total); acc += p.d; }
  const ou = t => { let i = passes.length - 1; while (i > 0 && bornes[i] > t) i--; const p = passes[i], f = Math.min(1, (t - bornes[i]) / (p.d / total)); return { p, f }; };
  const r = await tfFenetre(total + 300, t => {
    const tt = t * (total + 300) / total; if (tt >= 1) return;
    const { p, f } = ou(tt), a = A[p.de], b = A[p.vers];
    A.forEach(x => { x.pose = 'garde'; }); a.pose = f < 0.15 ? 'passe' : 'garde';
    TF.balleM = { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, h: 1.4 + Math.sin(f * Math.PI) * (p.risque ? 1.1 : 0.3) };
  }, `<p class="tf-q">Coupe la bonne passe</p>${boutonsTF([['coupe', 'Couper !', 'une seule tentative']], 'tf-un')}`);
  let ok = false, titre;
  if (!r) titre = 'Tu n’as pas tenté : ils trouvent l’ouverture.';
  else {
    const tt = r.t * (total + 300) / total, { p, f } = ou(Math.min(0.999, tt));
    ok = p.risque && f > 0.3 && f < 0.85 && Math.random() < chanceNote(0.86, TF.note);
    titre = ok ? 'Interception !' : p.risque ? (f <= 0.3 ? 'Parti trop tôt sur la passe molle.' : 'Trop tard, le ballon est passé.') : 'Sorti dans le vide : la passe était trop tendue.';
  }
  const b = TF.balleM || { x: 0, z: 10, h: 1.4 };
  tfBas('');
  if (ok) { smVibrer(); await animer(450, t => { TF.balleM = { x: b.x + (TF.camX - b.x) * t, z: b.z + (TF.camZ + 0.7 - b.z) * t, h: b.h + (1.2 - b.h) * t }; }); }
  else { await animer(600, t => { TF.balleM = { x: b.x + (TF.camX + 0.4 - b.x) * t, z: b.z + (TF.camZ - 1.5 - b.z) * t, h: b.h }; }); TF.score[1]++; majScoreTF(); }
  TF.balleM = null;
  return finTempsFort(ok, titre, 'Les passes tendues sont trop rapides. Avant la passe molle vers ton côté, le demi-centre se tournait vers ton arrière.');
}

// ---------- Contre défensif (vue depuis ta défense) ----------
async function tfContre(o) {
  const alea = Math.random, bras = alea() < 0.5 ? -1 : 1; // côté de son bras armé, à l'écran
  await tfPreparer('contre', o, 'gb', `Tu es ${nomTF(o, 'en défense')}, sur ta ligne des 6 m. ${esc(o.advNom || 'Leur arrière')} prend son élan : saute au bon moment, du côté de son bras.`);
  TF.camX = 0; TF.camZ = 6.2;
  const tireur = { x: 0.3, z: 11.5, pose: 'course', maillot: MAILLOT_ADV, h: 0 };
  TF.acteurs = [tireur]; TF.mainsK = 0; TF.mainsCote = 0;
  TF.dessin = ctx => { sceneTF(ctx); mainsDefense(ctx, TF.mainsCote, TF.mainsK); };
  const tRel = 0.74;
  const r = await tfFenetre(3200, t => {
    if (t < 0.4) tireur.z = 11.5 - 2.2 * (t / 0.4);
    else { const k = Math.min(1, (t - 0.4) / 0.4); tireur.h = 0.75 * Math.sin(k * Math.PI); tireur.pose = t > 0.5 ? (bras > 0 ? 'arme' : 'armeG') : 'course'; }
    TF.balleM = t > tRel ? { x: tireur.x + bras * 0.4, z: tireur.z - (t - tRel) * 30, h: 2.4 } : null;
  }, `<p class="tf-q">Monte au contre !</p>${boutonsTF([['g', 'Bras gauche', ''], ['d', 'Bras droit', '']])}`);
  let ok = false, titre;
  if (!r) titre = 'Pas de saut : le tir passe.';
  else {
    const cote = r.id === 'g' ? -1 : 1, dansLeTemps = r.t >= 0.55 && r.t <= tRel;
    ok = dansLeTemps && cote === bras && Math.random() < chanceNote(0.82, TF.note);
    titre = ok ? 'Contré !' : r.t < 0.55 ? 'Trop tôt : il attend que tu retombes.' : r.t > tRel ? 'Trop tard : le ballon est parti.' : cote !== bras ? 'Mauvais côté : il tire de l’autre bras.' : 'Le ballon te frôle les doigts.';
    TF.mainsCote = cote;
  }
  tfBas('');
  const b = { x: tireur.x + bras * 0.4, z: tireur.z - 0.3, h: 2.4 };
  await animer(420, t => { TF.mainsK = TF.mainsCote ? Math.min(1, t * 2) : 0; TF.balleM = ok ? { x: b.x, z: b.z + (TF.camZ + 1 - b.z) * t, h: b.h - t * 0.3 } : { x: b.x + bras * t * 1.5, z: b.z + (TF.camZ + 0.5 - b.z) * t, h: b.h - t * 0.4 }; });
  if (ok) { smVibrer(); await animer(400, t => { TF.balleM = { x: b.x, z: TF.camZ + 1 + 3 * t, h: 2.1 - 1.8 * t }; }); }
  else { TF.score[1]++; majScoreTF(); }
  TF.balleM = null;
  return finTempsFort(ok, titre, `Il tirait du bras ${bras > 0 ? 'droit à l’écran' : 'gauche à l’écran'}. Le bon moment : quand son bras arme, juste avant qu’il lâche.`);
}

// ---------- Lancement ----------
const JEUX_TF = {
  contre_attaque: o => lancerContreAttaque(o && o.fin ? { score: o.score, adv: o.adv, minute: o.minute, relanceur: o.relanceur || 'Ton gardien', ailier: { nom: o.joueur.nom, note: o.joueur.note, cote: o.cote || -1 }, libelle: o.libelle, fin: o.fin } : undefined),
  sept_tireur: tfSeptTireur, suspension: tfSuspension, pivot: tfPivot, kungfu: tfKungfu,
  sept_gb: tfSeptGB, neuf_gb: tfNeufGB, duel_gb: tfDuelGB, interception: tfInterception, contre: tfContre
};
function lancerTempsFort(genre, o) { return (JEUX_TF[genre] || JEUX_TF.contre_attaque)(o || {}); }

// ---------- Les actions à regarder : les vrais moments forts du match, en vue télé ou de derrière ----------
// La caméra télé vise entre le tireur et le but, pour garder les deux dans le cadre
const viserMilieu = a => { const tx = a.x * 0.85, tz = a.z * 0.72; TF.yaw = Math.atan2(tx - TF.camX, TF.camZ - tz); };
async function regarderAction(type, o) {
  const alea = Math.random, tv = alea() < 0.5, c = alea() < 0.5 ? -1 : 1;
  const camp = type === 'arret' ? 'gb' : 'att';
  await tfPreparer(type === 'arret' ? 'sept_gb' : 'suspension', Object.assign({}, o, { fin: null }), camp, o.texte);
  TF.introAFaire = false; TF.titre = 'Le temps fort'; TF.rejouer = null; TF.aria = type === 'arret' ? 'Le temps fort, vu depuis les buts' : tv ? 'Le temps fort, vu comme à la télé' : 'Le temps fort, vu de derrière';
  const h = document.querySelector('.tf-tete .temps'); if (h) h.textContent = `${o.minute}’ · Le temps fort`;
  const gk = { gk: true, x: 0, z: 0.6, pose: 'garde', maillot: MAILLOT_GB_ADV, h: 0 };
  if (type === 'arret') {
    TF.camX = 0; TF.camZ = -0.6; TF.gants = { ...POS_GANTS.repos };
    const tireur = { x: c * 2.6, z: 8.2, pose: 'course', maillot: MAILLOT_ADV, h: 0 };
    TF.acteurs = [tireur]; TF.dessin = ctx => { sceneTF(ctx); cadreGB(ctx); gantsGB(ctx); };
    await animer(1100, t => { tireur.z = 8.2 - 1.4 * t; tireur.x = c * (2.6 - 0.8 * t); });
    tireur.pose = 'arme'; await animer(500, t => { tireur.h = 0.6 * Math.sin(t * Math.PI / 2); });
    const cle = smPioche(alea, ['hg', 'hd', 'bg', 'bd']);
    await tirVersGB({ x: tireur.x + 0.3, z: tireur.z - 0.3, h: 2.2 }, CIBLES_GB[cle], true, cle);
  } else {
    if (tv) { TF.camX = c * 8.5; TF.camZ = 11.5; } else { TF.camX = c * 4.6; TF.camZ = 15.5; TF.yaw = 0; }
    const tireur = { x: c * 2.6, z: 11, pose: 'course', maillot: MAILLOT_RIOZ, h: 0 };
    const d1 = { x: c * 1.8, z: 7, pose: 'bloc', maillot: MAILLOT_ADV, h: 0 }, d2 = { x: -c * 0.6, z: 6.8, pose: 'garde', maillot: MAILLOT_ADV, h: 0 };
    TF.acteurs = [tireur, d1, d2, gk]; TF.dessin = tv ? ctx => { viserMilieu(tireur); dessinerSalle(ctx); dessinerActeurs(ctx); } : sceneTF;
    await animer(1200, t => { tireur.z = 11 - 2.3 * t; tireur.x = c * (2.6 - 0.8 * t); if (!tv) TF.camZ = 15.5 - 1.5 * t; else { TF.camZ = 12.5 - 1.2 * t; } });
    tireur.pose = 'arme'; await animer(450, t => { tireur.h = 0.7 * Math.sin(t * Math.PI / 2); d1.h = 0.3 * t; });
    TF.score[0] = Math.max(0, TF.score[0] - 1); majScoreTF();
    await tirAuBut({ x: tireur.x, z: tireur.z - 0.4, h: 2.3 }, CIBLES_TF[smPioche(alea, ['hg', 'hd', 'bg', 'bd'])], true, 620);
  }
  return new Promise(res => {
    tfBas(`<div class="bandeau-tv"><span class="ralenti">RALENTI</span><p>${esc(o.legende)}</p></div><button class="btn principal" type="button" id="tf-reprendre">Reprendre le match</button>`);
    document.getElementById('tf-reprendre').onclick = () => { res(); if (o.fin) o.fin(); };
  });
}
