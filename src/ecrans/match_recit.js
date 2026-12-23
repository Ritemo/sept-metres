// Le match en récit : avant-match, match en direct (tableau d'affichage, dynamique, fil écrit, banc),
// situations de décision, temps forts, mi-temps, et la gazette du lendemain.

const ICONES = { staff: '✎', but: '●', arret: '■', excl: '▲', tm: '◆', chg: '⇄', decision: '★', rate: '○', perte: '·', mt: '◆', fin: '◆' };
const M = { d: null, vitesse: 1, boucle: false, pause: false, arret: false, tutoPause: false, vus: 0, onglet: 'fil' };
const dormir = ms => new Promise(r => setTimeout(r, ms));
const nomCourt = (d, i) => i === 0 ? 'RIOZ' : d.ext.court;

// ---------- Avant-match ----------
function afficherAvantMatch() {
  const q = new URLSearchParams(location.search), graine = +q.get('graine') || (Date.now() % 1e9);
  const alea = smAlea(graine), club = smPioche(alea, POULE_HON.clubs.filter(c => c.id !== 'rioz')), a = { nom: club.ville, court: club.court };
  const ext = equipeClub(club.id), d = M.d = nouveauDirect(equipeRiozMatch(chargerPartie() || nouvellePartie(graine)), ext, graine); // match amical : le vrai groupe de Rioz contre un club de la poule
  for (const j of d.dom.joueurs) j.energie = 100;
  M.vitesse = 1; M.pause = false; M.arret = false; M.vus = 0; M.onglet = 'fil'; M.fin = null;
  const lect = lectureAdverse(d), danger = champ(ext).slice().sort((x, y) => y.att - x.att)[0];
  const fr = forces(d.dom), fe = forces(ext), barre = v => `<i style="width:${Math.round(Math.min(100, v))}%"></i>`;
  app().innerHTML = `
    <header class="bandeau"><span class="club">PAYS RIOLAIS HB</span><span class="saison">${(() => { const q = chargerPartie(); return q ? nomDivision(q) : 'Honneur'; })()} · Samedi 20 h 30</span></header>
    <div class="liseré"></div>
    <main class="ecran-m am">
      <div class="am-affiche"><div><b>RIOZ</b><span>à domicile</span></div><em>contre</em><div><b>${esc(a.court)}</b><span>${esc(a.nom)}</span></div></div>
      <div class="am-forces">
        <span>Attaque</span><div class="jauge">${barre(fr.att)}</div><div class="jauge adv">${barre(fe.att)}</div>
        <span>Défense</span><div class="jauge">${barre(fr.def)}</div><div class="jauge adv">${barre(fe.def)}</div>
      </div>
      <section class="carte-staff"><h3>Le rapport du staff</h3>
        <p>Ils concluent surtout par <b>${esc(lect.attaque)}</b>. Leur défense ${esc(lect.defense)} laisse <b>${esc(lect.faible)}</b>.</p>
        <p>Leur danger : <b>${esc(danger.nom)}</b>, n°${danger.num}, ${esc(POSTES[danger.poste].toLowerCase())}.</p></section>
      <h3>Défense de départ</h3>
      <div class="seg" id="am-def">${['6-0', '5-1', '3-2-1', '4-2'].map(s => `<button type="button" data-s="${s}" class="${s === '6-0' ? 'on' : ''}">${s}</button>`).join('')}</div>
      <h3>Consigne d’attaque</h3>
      <div class="seg" id="am-cons">${['equilibre', 'vite', 'placee'].map(c => `<button type="button" data-c="${c}" class="${c === 'equilibre' ? 'on' : ''}">${esc(CONSIGNES[c].nom)}</button>`).join('')}</div>
    </main>
    <div class="actions"><button class="btn principal" type="button" id="coup-envoi">Coup d’envoi</button><button class="btn lien" type="button" id="am-retour">Retour</button></div>`;
  const seg = (id, attr, f) => document.querySelectorAll(`#${id} button`).forEach(b => b.onclick = () => { document.querySelectorAll(`#${id} button`).forEach(x => x.classList.toggle('on', x === b)); f(b.dataset[attr]); });
  seg('am-def', 's', s => { d.choix[0].systeme = s; });
  seg('am-cons', 'c', c => { d.consigne = c; });
  document.getElementById('am-retour').onclick = afficherAccueil;
  document.getElementById('coup-envoi').onclick = () => { d.fil.push(ligne(d, 'tm', 'neutre', `Coup d’envoi. Touche le fil pour mettre en pause.`)); rendreMatch(); boucleMatch(); };
}

// ---------- Écran du match ----------
function rendreMatch() {
  const d = M.d;
  app().innerHTML = `
    <header class="led-zone">
      <div class="led"><div class="led-eq"><span>${d.dom.id ? blason('rioz', 22) : ''}RIOZ</span><b id="sc0">${d.score[0]}</b></div>
        <div class="led-mil"><b id="chrono">${mmss(d.t)}</b><span id="led-info"></span></div>
        <div class="led-eq"><span>${d.ext.id ? blason(d.ext.id, 22) : ''}${esc(d.ext.court)}</span><b id="sc1">${d.score[1]}</b></div></div>
      <div class="dyn" aria-label="Dynamique du match"><span class="dyn-eq" id="dyn-rioz">RIOZ</span><div class="dyn-barre"><i id="dyn"></i></div><span class="dyn-eq" id="dyn-adv">${esc(d.ext.court)}</span></div>
      ${terrainHtml()}
      <div class="commandes"><div class="onglets" role="tablist"><button type="button" data-o="fil">Fil du match</button><button type="button" data-o="joueurs">Joueurs</button></div>
        <button type="button" class="vit" id="pause" aria-label="Pause"></button><button type="button" class="vit" id="vit"></button>${boutonSon('vit')}</div>
    </header>
    <main class="fil-zone" id="fil-zone"><div id="alerte"></div><p class="en-pause" id="en-pause">Match en pause · touche pour reprendre</p><ol class="fil" id="fil"></ol><div id="tableau-j" hidden></div></main>
    <nav class="banc" id="banc"></nav>`;
  document.getElementById('fil-zone').onclick = e => { if (!e.target.closest('button') && M.onglet === 'fil') basculerPause(); };
  document.getElementById('vit').onclick = basculerVitesse;
  document.getElementById('pause').onclick = basculerPause;
  document.querySelectorAll('.onglets button').forEach(b => b.onclick = () => { M.onglet = b.dataset.o; majOnglet(); });
  M.vus = 0; majFil(); majTableau(); majBanc(); majOnglet(); initTerrain();
  if (d.attente) montrerAttente();
  if (typeof guider === 'function' && typeof P !== 'undefined' && P && M.fin) guider('match');
}
function basculerVitesse() { M.vitesse = M.vitesse === 1 ? 2 : M.vitesse === 2 ? 4 : 1; majTableau(); }
function basculerPause() { M.arret = !M.arret; if (!M.arret) { const z = document.getElementById('alerte'); if (z && z.querySelector('.carte-conseil')) z.innerHTML = ''; } majTableau(); }
function majOnglet() {
  document.querySelectorAll('.onglets button').forEach(b => { b.classList.toggle('on', b.dataset.o === M.onglet); b.setAttribute('aria-selected', b.dataset.o === M.onglet); });
  const fil = document.getElementById('fil'), tj = document.getElementById('tableau-j'); if (!fil) return;
  fil.hidden = M.onglet !== 'fil'; tj.hidden = M.onglet !== 'joueurs';
  if (M.onglet === 'joueurs') majJoueurs();
}
// Tableau des joueurs : qui est sur le terrain, ses buts, ses arrêts, ses exclusions, son énergie, son profil
function majJoueurs() {
  const d = M.d, tj = document.getElementById('tableau-j'); if (!tj || tj.hidden) return;
  const st = j => d.stats[j.id] || { buts: 0, tirs: 0, arrets: 0 };
  const ordre = Object.keys(POSTES), rioz = d.dom.joueurs.slice().sort((a, b) => (b.titulaire - a.titulaire) || ordre.indexOf(a.poste) - ordre.indexOf(b.poste));
  const lignesJ = rioz.map(j => {
    const s = st(j), e = Math.round(j.energie), ex = d.exclusions[j.id] || 0;
    const chiffre = j.poste === 'GB' ? `${s.arrets} arr.` : `${s.buts}/${s.tirs}`;
    return `<div class="tj${j.titulaire ? ' terrain' : ''}"><b class="num">${j.num}</b><span class="qui"><strong>${esc(j.nom)}</strong><small>${j.poste} · ${j.poste === 'GB' ? `note ${j.def}` : `${profilJ(j)} · ATT ${j.att} DEF ${j.def}`}</small></span>
      <span class="chiffre">${chiffre}${ex ? `<small class="rouge">${ex * 2}’</small>` : ''}</span>${j.poste === 'GB' ? '<span></span>' : `<i class="energie"><i style="width:${e}%" class="${e < 55 ? 'bas' : ''}"></i></i>`}</div>`;
  }).join('');
  const leurs = d.ext.joueurs.filter(j => st(j).buts).sort((a, b) => st(b).buts - st(a).buts).slice(0, 4)
    .map(j => `<div class="tj adv"><b class="num">${j.num}</b><span class="qui"><strong>${esc(j.nom)}</strong><small>${j.poste}${d.exclusions[j.id] ? ` · ${d.exclusions[j.id] * 2}’` : ''}</small></span><span class="chiffre">${st(j).buts}/${st(j).tirs}</span><span></span></div>`).join('');
  tj.innerHTML = `<p class="tj-titre">RIOZ <small>sur le terrain en premier · buts/tirs · énergie</small></p>${lignesJ}<p class="tj-titre">${esc(d.ext.nom.toUpperCase())} <small>leurs buteurs</small></p>${leurs || '<p class="notes">Pas encore de but.</p>'}`;
}
function majTableau() {
  const d = M.d, el = id => document.getElementById(id); if (!el('sc0')) return;
  [0, 1].forEach(i => { const e = el('sc' + i), v = String(d.score[i]); if (e.textContent !== v) { e.textContent = v; e.classList.remove('flash'); void e.offsetWidth; e.classList.add('flash'); e.closest('.led-eq').classList.toggle('rioz-marque', i === 0); } });
  const ex = [0, 1].map(i => d.excl[i].filter(f => f > d.t).sort((a, b) => a - b)[0]);
  el('led-info').textContent = ex[0] ? `RIOZ À ${6 - nbExclus(d, 0)} · ${mmss(ex[0] - d.t).slice(1)}` : ex[1] ? `${d.ext.court} À ${6 - nbExclus(d, 1)} · ${mmss(ex[1] - d.t).slice(1)}` : d.fini ? 'TERMINÉ' : d.attente && d.attente.type === 'mitemps' ? 'MI-TEMPS' : d.barrage && d.barrage.aller ? `CUMUL ${d.barrage.aller[0] + d.score[0]}-${d.barrage.aller[1] + d.score[1]}` : d.t < MI_TEMPS ? '1re MI-TEMPS' : '2e MI-TEMPS';
  el('led-info').className = ex[0] ? 'alerte' : ex[1] ? 'avantage' : '';
  const v = Math.round(d.dyn), b = el('dyn');
  b.style.left = v >= 0 ? (50 - v / 2) + '%' : '50%'; b.style.width = Math.abs(v) / 2 + '%'; b.className = v >= 0 ? 'pour' : 'contre'; // Rioz est à gauche du tableau : sa dynamique part vers la gauche
  b.parentNode.parentNode.setAttribute('aria-label', 'Dynamique : ' + (Math.abs(v) < 12 ? 'équilibre' : v > 0 ? 'Rioz' : d.ext.nom));
  el('dyn-rioz').classList.toggle('fort', v >= 12); el('dyn-adv').classList.toggle('fort', v <= -12);
  el('vit').textContent = '×' + M.vitesse;
  el('pause').textContent = M.arret ? '▶' : '❚❚'; el('pause').setAttribute('aria-label', M.arret ? 'Reprendre' : 'Pause');
  el('en-pause').classList.toggle('on', M.arret);
}
function majFil() {
  const d = M.d, ol = document.getElementById('fil'); if (!ol) return;
  const neufs = d.fil.slice(M.vus);
  if (M.vus) { // le son de l'action la plus marquante du lot
    const a = n => neufs.some(n);
    if (a(l => l.ic === 'but' && l.eq === 0)) son('but'); else if (a(l => l.ic === 'but' && l.eq === 1)) son('butContre');
    else if (a(l => l.ic === 'arret' && l.ton === 'pour')) son('arret'); else if (a(l => l.ic === 'excl')) son('sifflet');
  }
  for (const l of neufs) {
    const camp = l.eq === 0 ? 'rioz' : l.eq === 1 ? 'adv' : 'match';
    const li = document.createElement('li'); li.className = `ev ${camp} ${l.ton}${l.fort ? ' fort' : ''}${M.vus ? ' neuf' : ''} ic-${l.ic}`;
    const sc = l.sc || d.score, marque = l.ic === 'but' ? l.eq : -1;
    const equipe = l.eq === 0 ? '<b class="eqt">RIOZ</b>' : l.eq === 1 ? `<b class="eqt">${esc(d.ext.court)}</b>` : '';
    li.innerHTML = `<span class="min">${l.min}’</span><span class="ic" aria-hidden="true">${ICONES[l.ic] || '·'}</span><span class="txt">${equipe}${esc(l.txt)}</span>
      <span class="sc"><i class="${marque === 0 ? 'vient' : ''}">${sc[0]}</i>-<i class="${marque === 1 ? 'vient' : ''}">${sc[1]}</i></span>`;
    ol.prepend(li);
  }
  M.vus = d.fil.length;
  while (ol.children.length > 40) ol.lastChild.remove();
  // le point du staff arrête le match : à toi de t'adapter, puis tu relances
  const st = neufs.filter(l => l.ic === 'staff');
  if (st.length && !d.attente && M.vus > neufs.length) { M.arret = true; carteConseil(st, st.find(l => l.conseil)); majTableau(); }
  majJoueurs();
}
function majBanc() {
  const d = M.d, nav = document.getElementById('banc'); if (!nav) return;
  const fatigue = champ(d.dom).slice().sort((a, b) => a.energie - b.energie)[0], e = Math.round(fatigue.energie);
  nav.innerHTML = `
    <button type="button" class="b-tm" id="b-tm" ${tmPossible(d) ? '' : 'disabled'}>TEMPS MORT<span>${d.tm[0]} restant${d.tm[0] > 1 ? 's' : ''}</span></button>
    <button type="button" id="b-chg">CHANGER<span class="${e < 55 ? 'rouge' : ''}">${esc(fatigue.nom)} ${e} %</span></button>
    <button type="button" id="b-def">DÉFENSE<span>${esc(SYSTEMES[d.choix[0].systeme].nom)}</span></button>
    <button type="button" id="b-cons">CONSIGNE<span>${esc(CONSIGNES[d.consigne].nom)}</span></button>`;
  document.getElementById('b-tm').onclick = ficheTempsMort;
  document.getElementById('b-chg').onclick = ficheChanger;
  document.getElementById('b-def').onclick = ficheDefense;
  document.getElementById('b-cons').onclick = ficheConsigne;
}

// Un conseil du staff : non bloquant, avec un accès direct à la bonne fiche
function carteConseil(lignes, conseil) {
  const z = document.getElementById('alerte'); if (!z) return;
  const c = conseil ? conseil.conseil : null;
  z.innerHTML = `<div class="carte-conseil" id="carte-staff"><p><small>LE STAFF · MATCH EN PAUSE</small>${lignes.map(l => esc(l.txt)).join('<br>')}</p>
    <div><button type="button" class="chip ${c === 'defense' ? '' : 'clair'}" id="cc-def">Défense</button><button type="button" class="chip ${c === 'consigne' ? '' : 'clair'}" id="cc-cons">Consigne</button><button type="button" class="chip clair" id="cc-chg">Changer</button><button type="button" class="chip vert-plein" id="cc-reprendre">Reprendre ▶</button></div></div>`;
  document.getElementById('cc-def').onclick = ficheDefense;
  document.getElementById('cc-cons').onclick = ficheConsigne;
  document.getElementById('cc-chg').onclick = ficheChanger;
  document.getElementById('cc-reprendre').onclick = () => { z.innerHTML = ''; M.arret = false; majTableau(); };
  if (M.fin) guider('staff', false);
}

// ---------- Les moments forts à regarder : 0 à 2 par match, seulement quand ça compte ----------
const fin_ = t => /[.!?]$/.test(t.trim()) ? t.trim() : t.trim() + '.';
function momentFort(d, lignes) {
  if ((d.animations || 0) >= 2 || d.attente) return null;
  const serre = Math.abs(d.score[0] - d.score[1]) <= 2, fin = d.t >= 3300;
  for (const l of lignes) {
    if (l.ic === 'but' && l.eq === 0 && fin && serre) return { type: 'but', l, legende: `${fin_(l.txt)} Le but qui peut tout changer.` };
    if (l.ic === 'but' && l.eq === 0 && nbExclus(d, 0) > 0 && !d.vuInfer) { d.vuInfer = true; return { type: 'but', l, legende: `${fin_(l.txt)} Et en infériorité numérique !` }; }
    if (l.ic === 'but' && l.eq === 0 && d.serie === 3 && !d.vuSerie) { d.vuSerie = true; return { type: 'but', l, legende: `${fin_(l.txt)} Troisième but de suite, la salle se lève.` }; }
    if (l.ic === 'arret' && l.ton === 'pour' && fin && serre) return { type: 'arret', l, legende: `${fin_(l.txt)} Un arrêt qui vaut un but.` };
  }
  return null;
}
function montrerMomentFort(d, f) {
  d.animations = (d.animations || 0) + 1; M.anim = true;
  return regarderAction(f.type, { score: d.score.slice(), adv: d.ext.court, minute: Math.floor(d.t / 60) + 1, texte: 'Le moment fort du match, au ralenti.', legende: f.legende,
    fin: () => { M.anim = false; rendreMatch(); } });
}
// La présentation des équipes avant le coup d'envoi
function presentationEquipes(d, suite) {
  const ORD = ['GB', 'AG', 'ARG', 'DC', 'ARD', 'AD', 'PIV'];
  const ligneEq = eq => eq.joueurs.filter(j => j.titulaire).sort((a, b) => ORD.indexOf(a.poste) - ORD.indexOf(b.poste)).map((j, k) => `<li style="--k:${k}">${avatarJoueur({ prenom: j.prenom, nom: j.nom, num: j.num, gb: j.poste === 'GB', age: j.age }, 30)}<span>${esc(j.nom)}</span><em>${j.poste}</em></li>`).join('');
  const tags = [d.derby ? '<span class="tag-histoire derby">DERBY</span>' : '', d.revanche ? '<span class="tag-histoire revanche">REVANCHE</span>' : '', d.causerie ? `<span class="tag-histoire causerie">${esc(CAUSERIES[d.causerie].nom.toUpperCase())}</span>` : ''].join(' ');
  app().innerHTML = `<header class="bandeau"><span class="club">PRÉSENTATION DES ÉQUIPES</span>${boutonSon('bandeau-son')}</header><div class="liseré"></div>
    <main class="ecran-m presentation">
      <div class="affiche"><div class="aff-eq">${blason('rioz', 64)}<b>RIOZ</b></div><span class="aff-vs">VS</span><div class="aff-eq">${d.ext.id ? blason(d.ext.id, 64) : `<span class="aff-mono">${esc(d.ext.court.slice(0, 2))}</span>`}<b>${esc(d.ext.court)}</b></div>${tags.trim() ? `<p class="aff-tags">${tags}</p>` : ''}<p class="aff-salle">${d.domicile && typeof P !== 'undefined' && P ? esc(nomSalle(P)) : d.domicile === false ? 'À l’extérieur' : ''}</p></div>
      <div class="pres-eqs"><ul class="dom">${ligneEq(d.dom)}</ul><ul class="ext">${ligneEq(d.ext)}</ul></div>
      <p class="aide-compo">Les sept de départ. La salle est debout, l’arbitre siffle bientôt.</p></main>
    <div class="actions"><button class="btn principal" type="button" id="presentation-go">Coup d’envoi</button></div>`;
  son('foule');
  document.getElementById('presentation-go').onclick = suite;
}

// ---------- Boucle du direct ----------
async function boucleMatch() {
  if (M.boucle) return; M.boucle = true;
  const d = M.d;
  if (d.t === 0) son('sifflet'); ambianceSalle(true);
  while (!d.fini) {
    if (M.pause || M.arret || M.tutoPause || M.anim || d.attente) { await dormir(80); continue; }
    const t0 = d.t, lignes = avancerDirect(d);
    d.fil.push(...lignes); majFil(); majTableau(); majBanc();
    const fort = momentFort(d, lignes); if (fort) { await montrerMomentFort(d, fort); continue; }
    const delai = (lignes.some(l => l.conseil) ? 2600 : lignes.some(l => l.fort) ? 1600 : lignes.length ? 1000 : 260) / (M.vitesse * TFX);
    majTerrain(delai);
    await animerChrono(t0, d.t, delai);
    if (d.attente) montrerAttente();
  }
  M.boucle = false; ambianceSalle(false); son('sirene');
  await dormir(1200 / TFX);
  if (M.d === d) (M.fin || afficherGazette)(d);
}
function animerChrono(t0, t1, delai) {
  return new Promise(res => {
    const debut = performance.now(), el = document.getElementById('chrono');
    const pas = now => {
      const u = Math.min(1, (now - debut) / delai), c = document.getElementById('chrono');
      if (c) c.textContent = mmss(t0 + (t1 - t0) * Math.min(1, u * 1.4));
      if (u < 1 && !M.pause && !M.arret) requestAnimationFrame(pas); else { if (c) c.textContent = mmss(t1); res(); }
    };
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) { if (el) el.textContent = mmss(t1); return setTimeout(res, delai); }
    requestAnimationFrame(pas);
  });
}
function ajouterLigne(l) { if (l) { M.d.fil.push(l); majFil(); majTableau(); majBanc(); } }

// ---------- Attentes : temps fort, situation, mi-temps ----------
function montrerAttente() {
  const d = M.d, a = d.attente; if (!a || !document.getElementById('fil')) return;
  if (a.type === 'tf') return alerteTempsFort(a);
  if (a.type === 'situation') return ecranSituation(a);
  if (a.type === 'mitemps') return ecranMiTemps();
}
const ICONE_TF = {
  att: '<path d="M5 12h12M13 6l6 6-6 6"/>',
  gb: '<rect x="3" y="6" width="18" height="12" rx="1"/><circle cx="12" cy="12" r="2.5"/>',
  def: '<path d="M7 20V10M12 20V6M17 20V10"/><path d="M5 10h4M10 6h4M15 10h4"/>'
};
function alerteTempsFort(a) {
  const d = M.d, genre = GENRES_TF[a.genre] ? a.genre : 'contre_attaque', g = GENRES_TF[genre];
  document.getElementById('alerte').innerHTML = `
    <div class="alerte-tf ${g.camp}"><svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">${ICONE_TF[g.camp]}</svg>
      <div class="at-txt"><small>TEMPS FORT</small><b>${esc(g.titre)}</b><span>${esc(a.contexte)}</span></div>
      <button type="button" id="tf-jouer">JOUER</button></div>
    <button type="button" class="btn lien petit" id="tf-passer">Laisser filer, sans jouer</button>`;
  smVibrer();
  document.getElementById('tf-passer').onclick = () => { document.getElementById('alerte').innerHTML = ''; ajouterLigne(resoudreTF(d, Math.random() < chanceTF(d))); };
  document.getElementById('tf-jouer').onclick = () => {
    const j = d.parId[a.joueur || a.ailier], adv = a.adv ? d.parId[a.adv] : null;
    const note = g.camp === 'gb' ? Math.max(j.def || 0, j.att || 0) : g.camp === 'def' ? (j.def || j.att) : j.att;
    lancerTempsFort(genre, {
      score: d.score, adv: d.ext.court, minute: Math.floor(d.t / 60) + 1,
      joueur: { nom: j.nom, note }, advNom: adv ? nomJ(d, adv) : '', passeur: a.passeur ? d.parId[a.passeur].nom : '',
      relanceur: a.vol ? 'Le ballon est volé, on' : (d.parId[a.relanceur] || j).nom, cote: j.poste === 'AG' ? -1 : 1,
      fin: reussi => { const l = resoudreTF(d, reussi); if (l) d.fil.push(l); rendreMatch(); }
    });
  };
}
function ecranSituation(a) {
  const d = M.d, s = SITUATIONS.find(x => x.id === a.id), c = a.ctx;
  const voile = document.createElement('div'); voile.className = 'sit'; voile.id = 'sit';
  voile.innerHTML = `
    <p class="sit-haut">${Math.floor(d.t / 60) + 1}’ · RIOZ ${d.score[0]} · ${d.score[1]} ${esc(d.ext.court)}</p>
    <div class="sit-tete"><b class="sit-badge">${esc(tx(s.badge, d, c))}</b><h2>${esc(tx(s.titre, d, c))}</h2></div>
    <p class="sit-texte">${esc(tx(s.texte, d, c))}</p>
    <div class="sit-opts">${s.options.map((o, i) => {
      const ok = !o.possible || o.possible(d);
      return `<button type="button" class="sit-opt" data-i="${i}" ${ok ? '' : 'disabled'}><b>${esc(o.titre)}</b><span>${esc(tx(o.desc, d, c))}</span>
        <span class="puces">${tx(o.gains, d, c).map(g => `<i class="gain">${esc(g)}</i>`).join('')}${tx(o.couts, d, c).map(g => `<i class="cout">${esc(g)}</i>`).join('')}${ok ? '' : '<i class="cout">plus de temps mort</i>'}</span></button>`;
    }).join('')}</div>`;
  app().appendChild(voile);
  voile.querySelectorAll('.sit-opt').forEach(b => b.onclick = () => { const l = choisirSituation(d, +b.dataset.i); if (!l) return; voile.remove(); ajouterLigne(l); });
  if (M.fin) guider('situation', false);
}
function ecranMiTemps() {
  son('sifflet', true);
  const d = M.d, moi = d.dom.joueurs.find(j => j.moi), s = d.stats[moi.id] || { arrets: 0 }, enc = d.encaisses[moi.id] || 0;
  const tirs = j => d.dom.joueurs.reduce((n, x) => n + ((d.stats[x.id] || {})[j] || 0), 0), b = meilleurButeur(d, 0), lect = lectureAdverse(d);
  const voile = document.createElement('div'); voile.className = 'voile'; voile.id = 'mi-temps';
  voile.innerHTML = `<div class="fiche mt">
    <p class="mt-titre">MI-TEMPS</p><p class="mt-score"><b>${d.score[0]}</b><i>·</i>${d.score[1]}</p>
    <ul><li>Tirs réussis de Rioz<em>${tirs('buts')} sur ${tirs('tirs')}</em></li>
      <li>Arrêts de ${esc(moi.nom)}<em>${s.arrets} (${s.arrets + enc ? Math.round(s.arrets / (s.arrets + enc) * 100) : 0} %)</em></li>
      ${b && d.stats[b.id].buts ? `<li>Meilleur buteur<em>${esc(b.nom)}, ${d.stats[b.id].buts}</em></li>` : ''}</ul>
    <p class="notes">Le staff : leur défense joue en ${esc(lect.defense)}.${d.indices ? ` L’analyste : ${esc(rapportAnalyste(d))}` : ''} Pense à faire souffler les plus fatigués.</p>
    <button class="btn principal" type="button" id="reprendre">Reprendre</button></div>`;
  app().appendChild(voile);
  document.getElementById('reprendre').onclick = () => { reprendre(d); voile.remove(); ajouterLigne(ligne(d, 'mt', 'neutre', 'Reprise de la deuxième mi-temps')); };
  if (M.fin) guider('mitemps', false);
}

// ---------- Fiches du banc ----------
const repere = (v, bon, mauvais) => !M.d || !M.d.pastilles ? '' : v > 0 ? `<i class="puce gain">${bon}</i>` : v < 0 ? `<i class="puce cout">${mauvais}</i>` : '';
function fiche(html, apresFermeture) {
  if (M.d.fini || document.getElementById('sit') || document.getElementById('mi-temps')) return null; // une décision ou la mi-temps passe avant le banc
  M.pause = true;
  const voile = document.createElement('div'); voile.className = 'voile'; voile.id = 'fiche-banc';
  voile.innerHTML = `<div class="fiche">${html}<button class="btn second" type="button" id="fermer">Fermer</button></div>`;
  app().appendChild(voile);
  const fermer = () => { voile.remove(); M.pause = false; majBanc(); if (apresFermeture) apresFermeture(); };
  voile.onclick = e => { if (e.target === voile) fermer(); };
  document.getElementById('fermer').onclick = fermer;
  return { voile, fermer };
}
function ficheTempsMort() {
  const d = M.d;
  const f = fiche(`<h3>Temps mort : que dis-tu aux gars ?</h3><div class="choix-liste">${Object.entries(MESSAGES_TM).map(([k, v]) => `<button type="button" class="opt" data-k="${k}"><b>${esc(v.nom)}</b><span>${esc(v.aide)}</span></button>`).join('')}</div>`);
  if (!f) return;
  f.voile.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const l = tempsMort(d, b.dataset.k); f.fermer(); ajouterLigne(l); });
}
// Les changements : on touche un joueur sur le terrain, puis son remplaçant ; la fiche reste ouverte pour enchaîner
function ficheChanger() {
  const d = M.d; let choisi = null, fait = [];
  const f = fiche(`<h3>Changements</h3><p class="notes">Touche un joueur sur le terrain, puis celui qui entre. Enchaîne autant de changements que tu veux.</p><div id="chg-corps"></div>`);
  if (!f) return;
  f.voile.querySelector('#fermer').textContent = 'Terminé';
  const barre = j => { const e = Math.round(j.energie); return `<i class="energie"><i style="width:${e}%" class="${e < 55 ? 'bas' : ''}"></i></i>`; };
  const pct = j => { const e = Math.round(j.energie); return `<em class="${e < 55 ? 'rouge' : ''}">${e} %</em>`; };
  const rendre = () => {
    const ordre = Object.keys(POSTES), terrain = champ(d.dom).slice().sort((x, y) => ordre.indexOf(x.poste) - ordre.indexOf(y.poste));
    const banc = choisi ? d.dom.joueurs.filter(j => !j.titulaire && j.poste !== 'GB' && (j.postes || [j.poste])[0] !== 'GB') : [];
    const ligneBanc = j => {
      const pen = penalitePoste(j, choisi.poste);
      return `<button type="button" class="chg banc-j" data-e="${j.id}" ${pen === null ? 'disabled' : ''}><b>${(j.postes || [j.poste])[0]}</b>
        <span class="chg-nom">${esc(j.nom)} <small>ATT ${j.att + (j.pen || 0) - (pen || 0)} DEF ${j.def + (j.pen || 0) - (pen || 0)}${pen ? ` · <span class="pen">hors poste −${pen}</span>` : ' · à son poste'}</small>${barre(j)}</span>${pct(j)}</button>`;
    };
    document.getElementById('chg-corps').innerHTML = `
      ${fait.length ? `<p class="chg-fait">${fait.map(esc).join('<br>')}</p>` : ''}
      <p class="tj-titre">SUR LE TERRAIN</p><div class="chg-liste">${terrain.map(j => `<button type="button" class="chg terrain-j${choisi === j ? ' on' : ''}" data-s="${j.id}"><b>${j.poste}</b>
        <span class="chg-nom">${esc(j.nom)} <small>${profilJ(j)} · ATT ${j.att} DEF ${j.def}</small>${barre(j)}</span>${pct(j)}</button>`).join('')}</div>
      ${choisi ? `<p class="tj-titre">QUI ENTRE AU POSTE ${choisi.poste} ?</p><div class="chg-liste">${banc.sort((x, y) => (penalitePoste(x, choisi.poste) ?? 99) - (penalitePoste(y, choisi.poste) ?? 99)).map(ligneBanc).join('') || '<p class="notes">Personne sur le banc.</p>'}</div>` : ''}`;
    f.voile.querySelectorAll('.terrain-j').forEach(bt => bt.onclick = () => { choisi = choisi && choisi.id === bt.dataset.s ? null : d.parId[bt.dataset.s]; rendre(); if (choisi) f.voile.querySelector('.banc-j')?.scrollIntoView({ block: 'nearest' }); });
    f.voile.querySelectorAll('.banc-j').forEach(bt => bt.onclick = () => {
      const l = changer(d, choisi.id, bt.dataset.e); if (!l) return;
      ajouterLigne(l); fait.push(l.txt); choisi = null; rendre();
    });
  };
  rendre();
}
function ficheDefense() {
  const d = M.d, lect = lectureAdverse(d);
  const f = fiche(`<h3>Défense</h3><p class="notes">Le staff : ils concluent surtout par <b>${esc(lect.attaque)}</b>.</p><div class="choix-liste">${Object.entries(SYSTEMES).map(([k, s]) =>
    `<button type="button" class="opt ${d.choix[0].systeme === k ? 'on' : ''}" data-k="${k}"><b>${esc(s.nom)}</b><span>Ferme ${esc(s.fort.map(z => LECTURE_ZONE[z]).join(', ') || 'les enchaînements')} · laisse ${esc(s.faible.map(z => LECTURE_ZONE[z]).join(', '))}${repere(faceA(k, lect.zone), 'ferme leur jeu', 'les laisse faire')}</span></button>`).join('')}</div>`);
  if (!f) return;
  f.voile.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const l = choisirDefense(d, b.dataset.k); f.fermer(); ajouterLigne(l); });
  if (M.fin) guider('fiche-defense', false);
}
function ficheConsigne() {
  const d = M.d, lect = lectureAdverse(d);
  const f = fiche(`<h3>Consigne d’attaque</h3><p class="notes">Le staff : leur défense joue en ${esc(lect.defense)}.${d.indices ? ` L’analyste : ${esc(rapportAnalyste(d))}` : ''}</p><div class="choix-liste">${Object.entries(CONSIGNES).map(([k, c]) =>
    `<button type="button" class="opt ${d.consigne === k ? 'on' : ''}" data-k="${k}"><b>${esc(c.nom)}</b><span>${esc(c.aide)}${c.plan ? repere(-faceA(d.choix[1].systeme, zonePlan(c.plan)), 'leur point faible', 'dans leur point fort') : ''}</span></button>`).join('')}</div>`);
  if (!f) return;
  f.voile.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const l = choisirConsigne(d, b.dataset.k); f.fermer(); ajouterLigne(l); });
}

// ---------- La gazette du lendemain ----------
function afficherGazette() {
  const d = M.d, g = gazette(d), moi = d.dom.joueurs.find(j => j.moi), s = d.stats[moi.id] || { arrets: 0 };
  const tfOk = d.tfResultats.filter(Boolean).length;
  const details = [`${s.arrets} arrêt${s.arrets > 1 ? 's' : ''}`, d.tfResultats.length ? `${tfOk} temps fort réussi${tfOk > 1 ? 's' : ''} sur ${d.tfResultats.length}` : null, d.journal.length ? `${d.journal.length} décision${d.journal.length > 1 ? 's' : ''} de coach` : null].filter(Boolean).join(' · ');
  app().innerHTML = `
    <header class="gz-tete"><span>LA GAZETTE DU VAL DE L’OGNON</span><span>DIMANCHE</span></header>
    <main class="gazette">
      <h1>${esc(g.titre)}</h1><p class="chapeau">${esc(g.chapeau)}</p>
      <section class="gz-notes"><h2>NOTES DU MATCH</h2>${g.notes.map(n => `
        <div class="gz-note${n.j.moi ? ' moi' : ''}"><b class="num">${n.j.num}</b><span class="qui"><strong>${esc(n.j.nom)}</strong> <em>${n.j.poste}</em><small>${esc(n.ligne)}</small></span><b class="val">${n.note.toFixed(1).replace('.', ',')}</b></div>`).join('')}</section>
      <section class="gz-xp"><div><small>MON GARDIEN</small><b>+${d.xp} XP</b></div><p>${esc(details)}</p></section>
    </main>
    <div class="actions"><div class="tf-deux"><button class="btn principal" type="button" id="gz-re">Rejouer</button><button class="btn second" type="button" id="gz-acc">Accueil</button></div></div>`;
  document.getElementById('gz-re').onclick = afficherAvantMatch;
  document.getElementById('gz-acc').onclick = afficherAccueil;
}
