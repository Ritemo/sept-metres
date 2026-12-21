// Temps fort « Contre-attaque » en vue subjective : tu es l'ailier.
// 1. Attraper la relance au bon moment, à une main (plus vite, fenêtre plus courte) ou à deux mains.
// 2. Course vers le but, le défenseur revient.
// 3. Lire la sortie du gardien et choisir la finition (lob, roucoulette, tir fort), puis déclencher au sommet du saut.

let TFX = 1; // vitesse du temps (les robots de test mettent une valeur haute)
const TF = {};
const W = 360, H = 430, HORIZON = 132, FOCALE = 250, CAM_H = 1.75;

// ---------- Projection : x latéral (m, 0 au centre du but), z distance à la ligne de but (m), h hauteur (m) ----------
// La caméra court et tourne la tête vers le but (rotation autour de la verticale)
function proj(x, z, h) {
  const u = x - TF.camX, v = TF.vue === 'gb' ? z - TF.camZ : TF.camZ - z, c = Math.cos(TF.yaw || 0), sn = Math.sin(TF.yaw || 0);
  const ur = u * c - v * sn, vr = u * sn + v * c; if (vr < 0.4) return null;
  return { x: W / 2 + FOCALE * ur / vr, y: HORIZON + FOCALE * (CAM_H - h) / vr, s: FOCALE / vr };
}
const viserBut = () => { TF.yaw = Math.atan2(-TF.camX * 0.9, TF.camZ); };
function ligneSol(ctx, pts) {
  ctx.beginPath(); let debut = true;
  for (const [x, z] of pts) { const p = proj(x, z, 0); if (!p) { debut = true; continue; } if (debut) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); debut = false; }
}
function arcZone(r) { // zone en « D » : quarts de cercle autour des poteaux + segment droit
  const pts = [];
  for (let a = 0; a <= 90; a += 6) { const t = a * Math.PI / 180; pts.push([-1.5 - r * Math.cos(t), r * Math.sin(t)]); }
  for (let a = 90; a >= 0; a -= 6) { const t = a * Math.PI / 180; pts.push([1.5 + r * Math.cos(t), r * Math.sin(t)]); }
  return pts;
}

// ---------- Décor : salle, sol, lignes, but ----------
function dessinerSalle(ctx) {
  // gradins et murs de la salle
  ctx.fillStyle = '#1B2433'; ctx.fillRect(0, 0, W, HORIZON + 2);
  ctx.fillStyle = '#263247'; for (let i = 0; i < 5; i++) ctx.fillRect(0, 20 + i * 18, W, 9);
  ctx.fillStyle = 'rgba(255,255,255,0.08)'; for (let i = 0; i < 40; i++) ctx.fillRect((i * 37 + 11) % W, 18 + ((i * 53) % 90), 3, 3);
  // sol bleu et zone orange
  ctx.fillStyle = '#2D6BB5'; ctx.fillRect(0, HORIZON, W, H - HORIZON);
  const zone = arcZone(6), dedans = TF.vue === 'gb' && TF.camZ > 1; // en défense, la caméra est déjà sur la zone
  if (!dedans) { ligneSol(ctx, [[-10, 0], ...zone, [10, 0]]); ctx.closePath(); ctx.fillStyle = '#F07F2E'; ctx.fill(); }
  ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 2; ligneSol(ctx, zone); ctx.stroke();
  ctx.setLineDash([8, 7]); ligneSol(ctx, arcZone(9)); ctx.stroke(); ctx.setLineDash([]);
  ligneSol(ctx, [[-0.5, 7], [0.5, 7]]); ctx.lineWidth = 3; ctx.stroke();
  ctx.lineWidth = 2; ligneSol(ctx, [[-10, 0], [10, 0]]); ctx.stroke();
  ligneSol(ctx, [[-10, 0], [-10, 40]]); ctx.stroke(); ligneSol(ctx, [[10, 0], [10, 40]]); ctx.stroke();
  if (TF.vue !== 'gb') dessinerBut(ctx); // depuis tes buts, le cadre est dessiné à part
  else ligneSol(ctx, [[-10, 20], [10, 20]]), ctx.stroke(); // la ligne médiane au loin
}
function dessinerBut(ctx) {
  const g = proj(-1.5, 0, 0), d = proj(1.5, 0, 0), gh = proj(-1.5, 0, 2), dh = proj(1.5, 0, 2), fg = proj(-1.5, -0.9, 0), fd = proj(1.5, -0.9, 0), fh = proj(-1.5, -0.9, 1.6), fdh = proj(1.5, -0.9, 1.6);
  if (!g || !d) return;
  ctx.fillStyle = 'rgba(232,238,246,0.85)'; ctx.beginPath(); ctx.moveTo(gh.x, gh.y); ctx.lineTo(dh.x, dh.y); ctx.lineTo(d.x, d.y); ctx.lineTo(g.x, g.y); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(150,168,190,0.7)'; ctx.lineWidth = 1;
  for (let i = 1; i < 10; i++) { const x = g.x + (d.x - g.x) * i / 10; ctx.beginPath(); ctx.moveTo(x, gh.y); ctx.lineTo(x, g.y); ctx.stroke(); }
  for (let i = 1; i < 6; i++) { const y = gh.y + (g.y - gh.y) * i / 6; ctx.beginPath(); ctx.moveTo(g.x, y); ctx.lineTo(d.x, y); ctx.stroke(); }
  if (TF.filet) { ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.ellipse(TF.filet.x, TF.filet.y, 14 * g.s / 30, 10 * g.s / 30, 0, 0, 7); ctx.fill(); }
  const ep = Math.max(3, g.s * 0.08);
  const poteau = (a, b) => { const n = 8; for (let i = 0; i < n; i++) { ctx.strokeStyle = i % 2 ? '#FFFFFF' : '#D7262E'; ctx.lineWidth = ep; ctx.beginPath(); ctx.moveTo(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n); ctx.lineTo(a.x + (b.x - a.x) * (i + 1) / n, a.y + (b.y - a.y) * (i + 1) / n); ctx.stroke(); } };
  poteau(g, gh); poteau(d, dh); poteau(gh, dh);
}
// Un joueur vu de face (gardien ou défenseur) : jambes, maillot, bras selon la pose, tête
function silhouetteFace(ctx, x, z, pose, maillot, ouverture, haut) {
  const p = proj(x, z, haut || 0); if (!p) return;
  const s = p.s, cx = p.x, sol = p.y, k = ouverture || 0;
  if (haut) { const o = proj(x, z, 0); if (o) { ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(o.x, o.y, 0.35 * o.s, 0.08 * o.s, 0, 0, 7); ctx.fill(); } }
  const hanche = sol - 0.95 * s, epaule = sol - 1.5 * s, tete = sol - 1.78 * s;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#1B1A17'; ctx.lineWidth = 0.17 * s; // jambes
  const ecartJ = pose === 'etoile' ? 0.55 + k * 0.3 : 0.22;
  ctx.beginPath(); ctx.moveTo(cx - 0.1 * s, hanche); ctx.lineTo(cx - ecartJ * s, sol); ctx.moveTo(cx + 0.1 * s, hanche); ctx.lineTo(cx + ecartJ * s, sol); ctx.stroke();
  ctx.fillStyle = maillot; ctx.beginPath(); ctx.roundRect(cx - 0.25 * s, epaule - 0.05 * s, 0.5 * s, hanche - epaule + 0.12 * s, 0.08 * s); ctx.fill();
  ctx.strokeStyle = maillot; ctx.lineWidth = 0.13 * s; ctx.beginPath(); // bras
  const bras = { garde: [[-0.55, -0.35], [0.55, -0.35]], etoile: [[-0.95, -0.55 - k * 0.2], [0.95, -0.55 - k * 0.2]], sortie: [[-0.75, -0.15], [0.75, -0.15]], course: [[-0.35, 0.35], [0.35, 0.2]],
    arme: [[-0.45, 0.1], [0.42, -1.05]], armeG: [[-0.42, -1.05], [0.45, 0.1]], bloc: [[-0.32, -1.12], [0.32, -1.12]], passe: [[-0.7, -0.25], [0.7, -0.25]],
    lob: [[-0.4, 0.2], [0.3, -0.75]], roule: [[-0.4, 0.2], [0.55, 0.45]], bras: [[-0.35, -0.6], [0.35, -0.6]] }[pose] || [[-0.4, 0.3], [0.4, 0.3]];
  for (const [bx, by] of bras) { ctx.moveTo(cx + Math.sign(bx) * 0.22 * s, epaule + 0.05 * s); ctx.lineTo(cx + bx * s, epaule + by * s); }
  ctx.stroke();
  ctx.fillStyle = '#E0A882'; for (const [bx, by] of bras) { ctx.beginPath(); ctx.arc(cx + bx * s, epaule + by * s, 0.07 * s, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#3B2A1E'; ctx.beginPath(); ctx.arc(cx, tete, 0.13 * s, 0, 7); ctx.fill();
}
// Tes mains au premier plan (vue subjective) et le ballon
function dessinerMains(ctx, tenu) {
  const y = H - 30 + (TF.course ? Math.sin(TF.temps * 0.018) * 4 : 0);
  for (const sx of [-1, 1]) {
    ctx.fillStyle = '#FF7A1A'; ctx.beginPath(); ctx.ellipse(W / 2 + sx * 62, y + 26, 26, 34, sx * 0.4, 0, 7); ctx.fill(); // manches de Rioz
    ctx.fillStyle = '#E0A882'; ctx.beginPath(); ctx.ellipse(W / 2 + sx * (tenu ? 30 : 46), y - 6, 18, 22, sx * 0.5, 0, 7); ctx.fill();
  }
  if (tenu) dessinerBallon(ctx, W / 2, y - 22, 26);
}
function dessinerBallon(ctx, x, y, r) {
  ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.fillStyle = '#2D6BB5'; ctx.beginPath(); ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x + r * 0.55, y - r * 0.5, x, y); ctx.quadraticCurveTo(x - r * 0.55, y + r * 0.5, x, y + r); ctx.arc(x, y, r, Math.PI / 2, -Math.PI / 2, true); ctx.fill();
  ctx.strokeStyle = '#FF7A1A'; ctx.lineWidth = r * 0.3; ctx.beginPath(); ctx.moveTo(x - r * 0.9, y + r * 0.1); ctx.quadraticCurveTo(x - r * 0.4, y - r * 0.5, x, y); ctx.quadraticCurveTo(x + r * 0.4, y + r * 0.5, x + r * 0.9, y - r * 0.1); ctx.stroke();
  ctx.strokeStyle = '#14365F'; ctx.lineWidth = Math.max(1.5, r * 0.08); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke();
}

// ---------- Boucle d'animation ----------
function rendu() {
  const c = document.getElementById('tf-canvas'); if (!c) return;
  const ctx = c.getContext('2d');
  ctx.setTransform(c.width / W, 0, 0, c.height / H, 0, 0);
  if (TF.dessin) { TF.dessin(ctx); if (TF.flash) { ctx.fillStyle = `rgba(255,255,255,${TF.flash})`; ctx.fillRect(0, 0, W, H); } return; }
  viserBut();
  dessinerSalle(ctx);
  // gardien puis défenseur, du plus loin au plus près
  silhouetteFace(ctx, TF.gbX, TF.gbZ, TF.gbPose, '#F2C230', TF.gbOuv);
  if (TF.defZ != null) silhouetteFace(ctx, TF.defX, TF.defZ, 'course', '#14365F');
  if (TF.balle) { // ballon en vol (coordonnées écran)
    if (TF.anneau) { ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(W / 2, H - 52, TF.anneau, 0, 7); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(W / 2, H - 52, 30, 0, 7); ctx.stroke();
    dessinerBallon(ctx, TF.balle.x, TF.balle.y, TF.balle.r);
  }
  dessinerMains(ctx, TF.tenu);
  if (TF.flash) { ctx.fillStyle = `rgba(255,255,255,${TF.flash})`; ctx.fillRect(0, 0, W, H); }
}
async function animer(duree, maj) {
  if (TF.introAFaire) { TF.introAFaire = false; rendu(); await introTF(TF.genre); }
  return new Promise(res => {
    const t0 = performance.now(), d = duree / TFX, jeton = TF.jeton;
    const pas = now => {
      if (TF.jeton !== jeton) return; // un autre temps fort a pris la place : celui-ci s'arrête là
      if (!document.getElementById('tf-canvas')) return res();
      const t = Math.min(1, (now - t0) / d); TF.temps = now; maj(t); rendu();
      if (t < 1) requestAnimationFrame(pas); else res();
    };
    requestAnimationFrame(pas);
  });
}
const lisse = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

// ---------- Écran et boutons ----------
function tfEcran(contexte) {
  TF.jeton = (TF.jeton || 0) + 1; // un temps fort relancé coupe les animations du précédent
  app().innerHTML = `<header class="score"><span class="eq">RIOZ</span><span class="pts"><b class="dom">${TF.score[0]}</b><i>·</i>${TF.score[1]}</span><span class="eq ext">${TF.adv}</span>
    <span class="temps">${TF.minute}’ · ${TF.titre || 'Contre-attaque'}</span></header><div class="liseré"></div>
    <main class="ecran-m tf"><p class="tf-ctx" id="tf-ctx">${contexte}</p>
    <div class="tf-scene"><canvas id="tf-canvas" width="${W * 2}" height="${H * 2}" aria-label="${TF.aria || 'Vue subjective de l’ailier'}"></canvas><div class="tf-verdict" id="tf-verdict"></div></div>
    <div class="tf-bas" id="tf-bas"></div></main>`;
}
const tfBas = html => { document.getElementById('tf-bas').innerHTML = html; };
const tfCtx = html => { document.getElementById('tf-ctx').innerHTML = html; };
function verdict(txt, ton) { const v = document.getElementById('tf-verdict'); if (!v) return; v.textContent = txt; v.className = 'tf-verdict on ' + (ton || ''); setTimeout(() => { if (v) v.className = 'tf-verdict'; }, 900 / TFX); }

// ---------- Le temps fort ----------
// opts (depuis un match) : score, adv, minute, ailier { nom, note, cote }, relanceur, fin(reussi)
async function lancerContreAttaque(opts) {
  opts = opts && opts.fin ? opts : {};
  const alea = Math.random;
  const cote = opts.ailier ? opts.ailier.cote : alea() < 0.5 ? -1 : 1; // aile gauche ou droite
  Object.assign(TF, {
    dessin: null, titre: null, vue: null, aria: null, rejouer: null, yaw: 0, introAFaire: false,
    score: [19 + Math.floor(alea() * 6), 0], adv: smPioche(alea, ['LUR', 'CHE', 'MAI', 'DCE', 'VAL']), minute: 20 + Math.floor(alea() * 35),
    camX: cote * 8.5, camZ: 34, gbX: 0, gbZ: 0.4, gbPose: 'garde', gbOuv: 0, defZ: null, defX: 0, balle: null, anneau: 0, tenu: false, filet: null, flash: 0, course: false,
    note: 58 + Math.floor(alea() * 20), // l'ailier incarné (ses notes viendront de l'effectif réel)
    vitesseRelance: 0.8 + alea() * 0.45, // relance plus ou moins tendue
    gardien: smPioche(alea, [{ type: 'sortie', nom: 'sort vite et ouvre les bras', bon: 'lob' }, { type: 'ligne', nom: 'reste sur sa ligne', bon: 'fort' }, { type: 'etoile', nom: 'se jette en étoile', bon: 'roucoulette' }])
  });
  TF.score[1] = TF.score[0] + Math.floor(alea() * 3) - 1;
  TF.fin = opts.fin || null; TF.libelle = opts.libelle || 'Reprendre le match';
  if (opts.fin) Object.assign(TF, { score: opts.score.slice(), adv: opts.adv, minute: opts.minute, note: opts.ailier.note });
  const qui = opts.fin ? `Tu es ${esc(opts.ailier.nom)}, ailier ${cote < 0 ? 'gauche' : 'droit'}. ${esc(opts.relanceur)} relance` : `Ton gardien vient d’arrêter. Tu es l’ailier ${cote < 0 ? 'gauche' : 'droit'}`;
  tfEcran(`${qui} : file à l’aile, le ballon arrive dans ton dos.`);
  rendu();
  await introTF('contre_attaque');
  // ---- 1. La relance : attraper au bon moment ----
  TF.course = true;
  const duree = 1700 / TF.vitesseRelance, t0 = performance.now();
  TF.arrivee = t0 + duree / TFX; // instant idéal de la prise (lu aussi par les robots de test)
  let tape = null, mains = null;
  tfBas(`<p class="tf-q">Attrape la relance : touche quand le ballon entre dans le cercle</p>
    <div class="tf-deux"><button class="tf-btn" id="m1"><b>Une main</b><span>plus rapide, plus risqué</span></button><button class="tf-btn" id="m2"><b>Deux mains</b><span>plus sûr, plus lent</span></button></div>`);
  const appui = m => () => { if (tape == null) { tape = performance.now(); mains = m; } };
  document.getElementById('m1').onpointerdown = appui(1); document.getElementById('m2').onpointerdown = appui(2);
  await animer(duree, t => {
    TF.camZ = 34 - 8 * t; TF.camX = cote * (8.5 - 0.6 * t);
    const e = t * t; // le ballon arrive par-dessus l'épaule et grossit
    TF.balle = { x: W / 2 + cote * -1 * (W * 0.62) * (1 - e) , y: (H - 52) - Math.sin(t * Math.PI) * 120 - (1 - t) * 40, r: 6 + 22 * e };
    TF.anneau = 30 + 140 * (1 - t);
  });
  const arrivee = TF.arrivee;
  // appui un peu tardif : on laisse la marge de la prise à deux mains avant de juger
  const finMarge = performance.now() + 240 / TFX;
  while (tape == null && performance.now() < finMarge) await new Promise(r => requestAnimationFrame(r));
  if (tape == null) { tape = performance.now() + 9999; mains = 2; }
  const ecart = Math.abs(tape - arrivee) * TFX, fenetre = mains === 1 ? 130 : 240; // marge en ms (latence du toucher comprise)
  const qAttrape = Math.max(0, 1 - ecart / fenetre);
  TF.balle = null; TF.anneau = 0;
  if (qAttrape <= 0) {
    verdict('Échappé !', 'rate'); TF.tenu = false;
    await animer(500, () => { });
    return finTempsFort(false, `Le ballon t’échappe ${tape > arrivee ? 'trop tard' : 'trop tôt'} : la contre-attaque avorte.`, 'Vise le moment où le ballon remplit le cercle. À deux mains, la marge est deux fois plus grande.');
  }
  TF.tenu = true; smVibrer();
  verdict(qAttrape > 0.7 ? 'Parfait !' : 'Attrapé', qAttrape > 0.7 ? 'bon' : '');
  // ---- 2. La course : le défenseur revient, plus vite si tu as assuré à deux mains ----
  const avance = (mains === 1 ? 0.35 : 0) + qAttrape * 0.3; // 0 à 0,65 : ton avance sur le défenseur
  tfBas('<p class="tf-q">Fonce !</p>');
  tfCtx(`Leur gardien <b>${TF.gardien.nom}</b>.`);
  // Le défenseur revient côté intérieur, à hauteur d'épaule : peu d'avance, il te rattrape et entre dans ton champ ; beaucoup d'avance, il reste dans ton dos
  const rattrape = avance > 0.4 ? 0.6 : 3.2 + (0.4 - avance) * 1.5;
  await animer(1300, t => {
    TF.camZ = 26 - 17.5 * lisse(t); TF.camX = cote * (7.9 - 3.8 * t);
    const r = Math.hypot(TF.camX, TF.camZ), fx = -TF.camX / r, fz = -TF.camZ / r, nx = cote < 0 ? -fz : fz, nz = cote < 0 ? fx : -fx, devant = -1.5 + rattrape * t;
    TF.defX = TF.camX + fx * devant + nx * 2.1; TF.defZ = TF.camZ + fz * devant + nz * 2.1;
    if (TF.gardien.type === 'sortie') { TF.gbZ = 0.4 + 3.2 * t; TF.gbX = cote * 1.2 * t; TF.gbPose = 'sortie'; }
    if (TF.gardien.type === 'etoile') { TF.gbZ = 0.4 + 1.2 * t; TF.gbX = cote * 0.8 * t; TF.gbPose = t > 0.55 ? 'etoile' : 'garde'; TF.gbOuv = Math.max(0, t - 0.55) * 2; }
    if (TF.gardien.type === 'ligne') { TF.gbX = cote * 1.0 * t; TF.gbPose = 'garde'; }
  });
  TF.course = false;
  // ---- 3. La finition : lire le gardien, choisir le geste, déclencher au sommet du saut ----
  const geste = await new Promise(res => {
    let fait = false; const fin = g => { if (!fait) { fait = true; res(g); } };
    tfBas(`<p class="tf-q">Ta finition ?</p><div class="tf-temps"><i id="tf-barre"></i></div>
      <div class="tf-trois"><button class="tf-btn" data-g="lob"><b>Lob</b><span>par-dessus</span></button><button class="tf-btn" data-g="roucoulette"><b>Roucoulette</b><span>en rebond tourné</span></button><button class="tf-btn" data-g="fort"><b>Tir fort</b><span>au ras du poteau</span></button></div>`);
    document.querySelectorAll('[data-g]').forEach(b => b.onclick = () => fin(b.dataset.g));
    const barre = document.getElementById('tf-barre'), delai = 3600 / TFX;
    barre.style.transition = `transform ${delai}ms linear`; requestAnimationFrame(() => requestAnimationFrame(() => { barre.style.transform = 'scaleX(0)'; }));
    setTimeout(() => fin(null), delai);
  });
  if (!geste) return tirer(null, 0, 'Trop tard : le défenseur te rattrape et te gêne au tir.');
  // jauge de saut : une aiguille monte et descend, déclencher dans la zone verte (plus large si tu as de l'avance et un bon ailier)
  const largeur = 0.12 + avance * 0.12 + (TF.note - 55) / 300;
  const qTir = await new Promise(res => {
    tfBas(`<p class="tf-q">Déclenche au sommet du saut !</p><div class="tf-saut" id="tf-saut"><span class="vert" style="left:${(50 - largeur * 50).toFixed(1)}%;width:${(largeur * 100).toFixed(1)}%"></span><i id="tf-aig"></i></div>
      <button class="btn principal" id="tf-go">Déclencher</button>`);
    const t0s = performance.now(), periode = 1100 / TFX; let fini = false;
    const aig = document.getElementById('tf-aig');
    const pos = () => { const u = ((performance.now() - t0s) % periode) / periode; return u < 0.5 ? u * 2 : 2 - u * 2; };
    const boucle = () => { if (fini || !aig.isConnected) return; aig.style.left = (pos() * 100).toFixed(1) + '%'; requestAnimationFrame(boucle); };
    boucle();
    const go = () => { if (fini) return; fini = true; const p = pos(), d = Math.abs(p - 0.5); res(d <= largeur / 2 ? 1 - d / (largeur / 2) * 0.4 : Math.max(0, 0.5 - (d - largeur / 2) * 2)); };
    document.getElementById('tf-go').onclick = go;
    setTimeout(() => { if (!fini) { fini = true; res(0.1); } }, 4500 / TFX);
  });
  return tirer(geste, qTir);
}

async function tirer(geste, qTir, raisonEchec) {
  const bonGeste = geste === TF.gardien.bon;
  const base = !geste ? 0.15 : bonGeste ? 0.62 : 0.24;
  const p = Math.min(0.95, base + qTir * 0.28 + (TF.note - 65) / 250);
  const but = Math.random() < p;
  tfBas('');
  // le ballon part vers le but ; le gardien réagit
  const g = TF.gbX, cible = { x: geste === 'lob' ? g + 0.2 : TF.camX > 0 ? 1.1 : -1.1, z: 0.05, h: geste === 'lob' ? 1.7 : geste === 'roucoulette' ? 0.5 : 0.35 };
  if (!but) { cible.x = g + (geste === 'fort' ? 0.4 : 0); cible.h = geste === 'lob' ? 2.2 : 0.8; }
  TF.tenu = false;
  const depart = { x: W / 2, y: H - 52 };
  await animer(620, t => {
    const z = (TF.camZ - 0.9) * (1 - t) + cible.z * t, x = TF.camX * (1 - t) + cible.x * t;
    const h = 1.1 * (1 - t) + cible.h * t + (geste === 'lob' ? Math.sin(t * Math.PI) * 1.6 : geste === 'roucoulette' ? Math.abs(Math.sin(t * Math.PI * 1.6)) * 0.6 : 0);
    const pr = proj(x, z, h);
    TF.balle = pr ? { x: t < 0.08 ? depart.x : pr.x, y: t < 0.08 ? depart.y : pr.y, r: Math.max(3, 0.11 * pr.s) } : null;
    if (TF.gardien.type === 'ligne' && !but) TF.gbX = g + (cible.x - g) * t;
    if (t > 0.55 && TF.gardien.type !== 'etoile') { TF.gbPose = but ? 'garde' : 'etoile'; TF.gbOuv = t; }
  });
  TF.balle = null;
  if (but) { const pf = proj(cible.x, 0, cible.h); TF.filet = pf; TF.score[0]++; document.querySelector('.pts').innerHTML = `<b class="dom">${TF.score[0]}</b><i>·</i>${TF.score[1]}`; smVibrer(); son('filet'); son('but'); }
  await animer(450, t => { TF.flash = but ? 0.25 * (1 - t) : 0; });
  TF.filet = null;
  const lecture = { lob: 'Il sortait vite en ouvrant les bras : le lob passait par-dessus.', fort: 'Il restait sur sa ligne : il fallait frapper fort et près du poteau.', roucoulette: 'Il se jetait en étoile : la roucoulette le contournait.' }[TF.gardien.bon];
  return finTempsFort(but, raisonEchec || (but ? (bonGeste ? 'But ! Bonne lecture du gardien.' : 'But quand même : la finition a suffi.') : (bonGeste ? 'Arrêté : bon choix, mais le geste manquait de précision.' : 'Arrêté : il t’attendait sur ce geste.')), lecture);
}

function finTempsFort(reussi, titre, explication) {
  tfBas(`<p class="tf-res ${reussi ? 'bon' : 'rate'}">${esc(titre)}<small>${esc(explication)}</small></p>
    <div class="tf-deux"><button class="btn principal" id="tf-re">Rejouer</button><button class="btn second" id="tf-acc">Accueil</button></div>`);
  if (TF.fin) {
    document.querySelector('.tf-bas .tf-deux').outerHTML = `<button class="btn principal" id="tf-reprendre">${esc(TF.libelle)}</button>`;
    const f = TF.fin; TF.fin = null;
    document.getElementById('tf-reprendre').onclick = () => f(reussi);
    return;
  }
  document.getElementById('tf-re').onclick = TF.rejouer || lancerContreAttaque;
  document.getElementById('tf-acc').onclick = afficherAccueil;
}
