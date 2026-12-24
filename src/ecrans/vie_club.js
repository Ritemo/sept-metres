// L'affichage de la vie du club : messages de la semaine, journal, causerie, histoire de l'adversaire,
// presse et défis, mercato, jeunes, fiche joueur vivante (âge, moral, carrière, avatar), trophées, événements, rétrospective.

// ---------- Avatars dessinés (cartes joueurs) ----------
const PEAUX = ['#F1C9A5', '#E0AC86', '#C68A62', '#9C6644', '#6F4A33'], CHEVEUX = ['#2B1D14', '#4A3222', '#7A5230', '#C89B5A', '#1A1A1A', '#8C8C8C'];
function avatarJoueur(j, taille) {
  const h = s => Math.abs(bruitNom((j.prenom || '') + (j.nom || '') + s, 50));
  const peau = PEAUX[h('p') % PEAUX.length], chev = j.age >= 34 ? '#9A9A9A' : CHEVEUX[h('c') % CHEVEUX.length], style = h('s') % 4, barbe = h('b') % 3 === 0;
  const maillot = j.gb ? '#2FA35E' : '#FF7A1A', t = taille || 56;
  const coupe = [
    `<path d="M16 25 Q16 11 28 11 Q40 11 40 25 Q37 17 28 17 Q19 17 16 25Z" fill="${chev}"/>`,
    `<path d="M15 27 Q14 9 28 10 Q43 9 41 27 L38 20 Q28 14 18 20Z" fill="${chev}"/>`,
    `<path d="M17 22 Q20 12 28 12 Q36 12 39 22Z" fill="${chev}"/>`,
    `<circle cx="28" cy="15" r="9" fill="${chev}"/><path d="M17 24 Q18 13 28 13 Q38 13 39 24Z" fill="${chev}"/>`
  ][style];
  return `<svg class="avatar" viewBox="0 0 56 56" width="${t}" height="${t}" aria-hidden="true"><rect width="56" height="56" rx="14" fill="#1B2433"/>
    <path d="M8 56 Q9 41 28 40 Q47 41 48 56Z" fill="${maillot}"/><text x="28" y="53" text-anchor="middle" font-size="11" font-weight="700" fill="#fff" font-family="Oswald, sans-serif">${j.num || ''}</text>
    <rect x="24" y="33" width="8" height="8" fill="${peau}"/><ellipse cx="28" cy="25" rx="11" ry="12.5" fill="${peau}"/>${coupe}
    ${barbe ? `<path d="M18 28 Q19 38 28 38 Q37 38 38 28 Q34 34 28 34 Q22 34 18 28Z" fill="${chev}" opacity="0.85"/>` : ''}
    <circle cx="24" cy="25" r="1.3" fill="#1B2433"/><circle cx="32" cy="25" r="1.3" fill="#1B2433"/><path d="M25 31 Q28 33 31 31" stroke="#1B2433" stroke-width="1.2" fill="none" stroke-linecap="round"/></svg>`;
}
const puceMoral = j => `<i class="puce moral m-${(j.moral ?? 60) >= 78 ? 'top' : (j.moral ?? 60) >= 60 ? 'ok' : (j.moral ?? 60) >= 45 ? 'moyen' : 'bas'}">${humeur(j.moral ?? 60)}</i>`;
const puceBlesse = j => j.blesse > 0 ? `<i class="puce blesse">blessé ${j.blesse} sem.</i>` : '';

// ---------- La semaine : messages, journal, mercato ----------
function cartesVie() {
  initVie(P);
  const nonLus = P.messages.filter(m => m.reponse == null).length, journal = (P.journal || []).filter(x => x.s === P.saison).slice(-3).reverse();
  const blesses = P.joueurs.filter(j => j.blesse > 0), f = fenetreMercato(P), neufs = (P.nouveauxTrophees || []);
  return `${decisionsHeritageHtml()}${mercatoRegionalHtml()}${neufs.length ? `<section class="carte trophee-neuf"><p class="surtitre">TROPHÉE DÉBLOQUÉ</p>${neufs.map(id => `<p class="texte"><b>${esc(TROPHEES[id].nom)}</b> · ${esc(TROPHEES[id].texte)}</p>`).join('')}</section>` : ''}
    ${P.messages.length ? `<button type="button" class="carte messages-carte${nonLus ? ' a-lire' : ''}" id="vers-messages"><span class="surtitre">${nonLus ? `${nonLus} MESSAGE${nonLus > 1 ? 'S' : ''} À TRAITER` : 'MESSAGES TRAITÉS'}</span><span class="texte">${esc(P.messages.map(m => m.titre).join(' · '))}</span>${nonLus ? '<small>Sans réponse, le choix par défaut s’applique lundi prochain.</small>' : ''}</button>` : ''}
    ${blesses.length ? `<section class="carte"><p class="surtitre rouge">INFIRMERIE</p><p class="texte">${blesses.map(j => `<b>${esc(j.prenom.charAt(0) + '. ' + j.nom)}</b> (${esc(j.blessure || 'blessé')}, ${pluriel(j.blesse, 'semaine')})`).join(' · ')}</p></section>` : ''}
    ${f && ouvert('effectif') ? `<button type="button" class="carte mercato-carte" id="vers-mercato"><span class="surtitre">MERCATO ${f === 'ete' ? 'D’ÉTÉ' : 'DE NOËL'} OUVERT</span><span class="texte">${3 - (P.mercato.approches || 0)} approche${3 - (P.mercato.approches || 0) > 1 ? 's' : ''} possible${3 - (P.mercato.approches || 0) > 1 ? 's' : ''}, ${P.joueurs.length} joueurs sur 16.</span></button>` : ''}
    ${journal.length ? `<section class="carte journal"><p class="surtitre">AU CLUB</p>${journal.map(x => `<p class="texte">${esc(x.txt)}</p>`).join('')}</section>` : ''}`;
}
function lierCartesVie() {
  lierDecisionsHeritage();
  const m = document.getElementById('vers-messages'); if (m) m.onclick = ficheMessages;
  const me = document.getElementById('vers-mercato'); if (me) me.onclick = () => ecranEffectif('mercato');
  if ((P.nouveauxTrophees || []).length) { setTimeout(() => { son('fete'); }, 300); P.nouveauxTrophees = []; sauver(); }
}
function ficheMessages() {
  const voile = document.createElement('div'); voile.className = 'voile';
  const rendre = () => {
    voile.innerHTML = `<div class="fiche fiche-messages"><h3>Les messages de la semaine</h3>${P.messages.map((m, i) => `<section class="message${m.reponse != null ? ' traite' : ''}">
      <p class="surtitre">${esc(m.titre.toUpperCase())}</p><p class="texte">${esc(m.texte)}</p>
      ${m.reponse != null ? `<p class="reponse"><b>Ton choix :</b> ${esc(m.choix[m.reponse])}<br>${esc(m.suite || '')}</p>` : `<div class="choix-msg">${m.choix.map((c, k) => `<button type="button" class="opt" data-m="${i}" data-k="${k}">${esc(c)}</button>`).join('')}</div>`}</section>`).join('')}
      <button class="btn second" type="button" id="fermer">Fermer</button></div>`;
    voile.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { repondreMessage(P, +b.dataset.m, +b.dataset.k); sauver(); rendre(); });
    voile.querySelector('#fermer').onclick = () => { voile.remove(); ecranSemaine(); };
  };
  rendre(); app().appendChild(voile);
  voile.onclick = ev => { if (ev.target === voile) { voile.remove(); ecranSemaine(); } };
}

// ---------- Avant-match : l'histoire de l'adversaire et la causerie ----------
// Ce que l'intersaison a changé chez l'adversaire
function etatAdversaireHtml(id) {
  const st = etatMonde(id); if (!st) return '';
  const arr = st.arrivees.slice(-3).map(j => `<b>${esc(nomComplet(j))}</b>`), dep = st.departs.length;
  const forme = st.humeur === 'ambition' ? 'Club ambitieux cette saison.' : st.humeur === 'reconstruction' ? 'Club en reconstruction cette saison.' : st.delta >= 4 ? 'Plus fort que l’an dernier.' : st.delta <= -4 ? 'Moins fort que l’an dernier.' : '';
  const l = [forme, arr.length ? `Recrues : ${arr.join(', ')}.` : '', dep ? `${dep} départ${dep > 1 ? 's' : ''} depuis la vraie saison.` : ''].filter(Boolean);
  return l.length ? `<p class="texte">${l.join(' ')}</p>` : '';
}
function mercatoRegionalHtml() {
  if (!P.monde || P.monde.saison !== P.saison || P.journee > 0) return '';
  const l = journalMonde(P, 6); if (!l.length) return '';
  return `<section class="carte"><p class="surtitre">MERCATO RÉGIONAL · L’ÉTÉ DES AUTRES</p><ul class="journal-monde">${l.map(n => `<li class="jm-${n.type}">${n.id ? blason(n.id, 20) : ''}<span>${esc(n.txt)}</span></li>`).join('')}</ul></section>`;
}
function histoireAdversaire(mj) {
  if (mj.amical) return '';
  const bt = buteursAdverses(mj.adv), h = confrontations(P, mj.adv), tags = [];
  if (estDerby(mj.adv)) tags.push('<span class="tag-histoire derby">DERBY</span>');
  if (estRevanche(P, mj.adv)) tags.push('<span class="tag-histoire revanche">REVANCHE</span>');
  return `<section class="carte"><p class="surtitre">LEUR HISTOIRE ${tags.join(' ')}</p>
    ${bt.length ? `<p class="texte">Leurs buteurs cette saison (vrais chiffres) : ${bt.map(b => `<b>${esc(b.nom)}</b> ${b.buts} buts${b.m ? ` en ${b.m} matchs` : ''}`).join(', ')}.</p>` : ''}
    ${etatAdversaireHtml(mj.adv)}
    <p class="texte">${h.length ? 'Vos derniers matchs : ' + h.map(x => `${x.pour}-${x.contre}${x.dom ? ' à Rioz' : ' chez eux'} (saison ${x.s})`).join(', ') + '.' : 'Première confrontation.'}</p></section>`;
}
function causerieHtml(mj) {
  if (mj.amical) return '';
  return `<h3>La causerie</h3><div class="choix-liste causeries">${Object.entries(CAUSERIES).map(([k, c]) => `<button type="button" class="opt${P.causerie === k ? ' on' : ''}" data-cau="${k}"><b>${esc(c.nom)}</b><span>« ${esc(c.texte)} » ${esc(c.effet)}</span></button>`).join('')}</div>`;
}
function lierCauserie() { document.querySelectorAll('[data-cau]').forEach(b => b.onclick = () => { P.causerie = P.causerie === b.dataset.cau ? null : b.dataset.cau; sauver(); ecranPrepa(); }); }

// ---------- Après-match : presse, défi, trophées ----------
function bilanVieHtml(m) {
  const pr = P.presse, df = m.defi;
  return `${df ? `<section class="gz-notes"><h2>MON DÉFI DE GARDIEN</h2><p class="texte">${esc(df.nom)} : <b class="${df.ok ? 'vert' : 'rouge'}">${df.ok ? 'réussi, +60 XP' : 'raté'}</b>.</p></section>` : ''}
    ${pr ? `<section class="gz-notes presse"><h2>LA QUESTION DE LA PRESSE</h2><p class="texte">${esc(pr.q)}</p>${pr.fait ? `<p class="texte">Ta réponse : « ${esc(pr.r[pr.choix])} »</p>` : `<div class="choix-msg">${pr.r.map((r, k) => `<button type="button" class="opt" data-pr="${k}">${esc(r)}</button>`).join('')}</div>`}</section>` : ''}`;
}
function lierBilanVie() { document.querySelectorAll('[data-pr]').forEach(b => b.onclick = () => { repondrePresse(P, +b.dataset.pr); sauver(); ecranBilan(); }); }

// ---------- Effectif : jeunes et mercato ----------
function jeunesHtml() {
  const l = P.jeunes || [];
  return `<p class="aide-compo">L’école de hand forme des jeunes. Plus elle est développée, plus il y en a, et parfois une pépite. Lance-les en équipe première quand ils sont prêts (16 joueurs au maximum).</p>
    ${l.length ? l.map(y => `<div class="eff jeune">${avatarJoueur(Object.assign({ num: '' }, y), 40)}<span class="qui"><strong>${esc(y.prenom + ' ' + y.nom)} ${y.pepite ? '<i class="puce pepite">pépite</i>' : ''}</strong><small>${y.age} ans · ${y.poste} · ${y.gb ? `GB ${y.def}` : `ATT ${y.att} · DEF ${y.def}`} · potentiel ${y.pot}</small></span><button type="button" class="chip" data-lancer="${y.id}" ${P.joueurs.length >= 16 ? 'disabled' : ''}>Lancer</button></div>`).join('') : '<p class="texte">Pas encore de jeune prêt. Ils sortent en fin de saison.</p>'}`;
}
function mercatoHtml() {
  const f = fenetreMercato(P);
  if (!f) return `<p class="texte">Le mercato est fermé. Il ouvre pendant la présaison et à la trêve de Noël (journées 11 et 12).</p>`;
  const c = ciblesMercato(P), att = attraitClub(P), reste = 3 - (P.mercato.approches || 0);
  return `<p class="texte">Attrait de Rioz : <b>${att}</b> (division, réputation, salle, staff, résultats, ambiance). ${reste > 0 ? `${pluriel(reste, 'approche')} possible${reste > 1 ? 's' : ''}.` : 'Plus d’approche possible pour ce mercato.'} ${P.joueurs.length}/16 joueurs.</p>
    ${divisionDe(P) === 'pn' || divisionDe(P) === 'n3' ? '<p class="aide-compo">En Prénationale et en Nationale 3, chaque recrue coûte 25 € de défraiement par semaine.</p>' : ''}
    ${c.map(x => {
      const ch = Math.round(chanceRecrue(P, x, 'aucune') * 100), cl = clubDonnees(x.club);
      return `<div class="eff cible">${avatarJoueur(Object.assign({ num: '' }, x), 40)}<span class="qui"><strong>${esc(x.prenom + ' ' + x.nom)}</strong><small>${esc(cl.court)} (${NOMS_DIV[x.div]}) · ${x.gb ? `gardien ${x.def}` : `ATT ${x.att} · DEF ${x.def}`}${x.buts != null && !x.gb ? ` · ${x.buts} buts réels` : ''}</small><small>${x.reponse ? (x.reponse === 'oui' ? '<b class="vert">a signé</b>' : '<b class="rouge">a refusé</b>') : `Intérêt : ${ch < 25 ? 'faible' : ch < 55 ? 'moyen' : 'fort'}`}</small></span>
        ${x.reponse || reste <= 0 || P.joueurs.length >= 16 ? '' : `<button type="button" class="chip" data-cible="${esc(x.cle)}">Approcher</button>`}</div>`;
    }).join('')}`;
}
function ficheApproche(cle) {
  const x = P.mercato.cibles.find(c => c.cle === cle), voile = document.createElement('div'); voile.className = 'voile';
  const pc = k => Math.round(chanceRecrue(P, x, k) * 100);
  voile.innerHTML = `<div class="fiche"><h3>Approcher ${esc(x.prenom + ' ' + x.nom)}</h3><p class="texte">Que lui promets-tu ? Une promesse aide à le convaincre, mais il faudra la tenir : un joueur trahi perd le moral.</p>
    <div class="choix-msg"><button type="button" class="opt" data-pro="titulaire"><b>Une place de titulaire</b><span>Chances ${pc('titulaire') < 30 ? 'faibles' : pc('titulaire') < 60 ? 'moyennes' : 'bonnes'}</span></button>
    <button type="button" class="opt" data-pro="rotation"><b>Du temps de jeu</b><span>Chances ${pc('rotation') < 30 ? 'faibles' : pc('rotation') < 60 ? 'moyennes' : 'bonnes'}</span></button>
    <button type="button" class="opt" data-pro="aucune"><b>Rien de précis</b><span>Chances ${pc('aucune') < 30 ? 'faibles' : pc('aucune') < 60 ? 'moyennes' : 'bonnes'}</span></button></div>
    <p class="texte" id="rep-approche"></p><button class="btn second" type="button" id="fermer">Fermer</button></div>`;
  app().appendChild(voile);
  voile.querySelectorAll('[data-pro]').forEach(b => b.onclick = () => {
    const r = approcher(P, cle, b.dataset.pro); sauver();
    voile.querySelector('.choix-msg').remove(); voile.querySelector('#rep-approche').innerHTML = r ? `<b class="${r.ok ? 'vert' : 'rouge'}">${esc(r.texte)}</b>` : 'Impossible pour l’instant.';
    if (r && r.ok) son('fete');
  });
  voile.querySelector('#fermer').onclick = () => { voile.remove(); ecranEffectif('mercato'); };
}

// ---------- Fiche joueur : carrière et vie ----------
function vieJoueurHtml(j) {
  const duo = duosRodes(P).find(d => d.a === j || d.b === j), car = (j.carriere || []).slice(-5).reverse(), pr = P.promesses[j.id];
  return `<div class="vie-joueur">${avatarJoueur(j, 64)}<div><p class="texte">${j.age} ans · contrat ${j.contrat ? pluriel(j.contrat, 'saison') : 'à renouveler'} · ${esc(AMBITIONS[j.ambition || 'temps'].nom)}</p><p class="texte">${puceMoral(j)} ${puceBlesse(j)}${pr ? ' <i class="puce promesse">promesse en cours</i>' : ''}${P.capitaine === j.id ? ' <i class="puce capitaine">capitaine</i>' : ''}</p>
    ${duo ? `<p class="texte">Duo rodé avec <b>${esc((duo.a === j ? duo.b : duo.a).nom)}</b> (+2 quand ils jouent ensemble).</p>` : ''}</div></div>
    ${car.length ? `<h4>Carrière</h4><table class="carriere"><tr><th>Saison</th><th>Club</th><th>Div.</th><th>M</th><th>${j.gb ? 'Arr.' : 'Buts'}</th><th>Note</th></tr>${car.map(c => `<tr><td>${c.saison}</td><td>${esc(c.club)}</td><td>${esc((NOMS_DIV[c.div] || '').slice(0, 4))}</td><td>${c.m}</td><td>${j.gb ? c.arrets : c.buts}</td><td>${c.note == null ? '-' : virgule(c.note)}</td></tr>`).join('')}</table>` : ''}`;
}

// ---------- Moi : trophées, défis, raccrocher ----------
function moiVieHtml() {
  const t = Object.keys(TROPHEES), eus = t.filter(k => P.trophees[k]).length, moiJ = P.joueurs.find(j => j.moi);
  return `<h3>Mes défis de gardien</h3><p class="texte">${P.defis.reussis} défi${P.defis.reussis > 1 ? 's' : ''} réussi${P.defis.reussis > 1 ? 's' : ''}. Prochain défi : <b>${esc(defiDuMatch(P).nom)}</b>.</p>
    <h3>Trophées · ${eus}/${t.length}</h3><div class="trophees">${t.map(k => `<div class="trophee${P.trophees[k] ? ' eu' : ''}"><b>${P.trophees[k] ? '★' : '☆'} ${esc(TROPHEES[k].nom)}</b><span>${esc(TROPHEES[k].texte)}</span></div>`).join('')}</div>
    <h3>Ma carrière</h3>${P.moi.retraite ? `<p class="texte">Tu as raccroché les gants en saison ${P.moi.retraite.saison}. Tu entraînes à plein temps : le staff te fait son point à chaque fois, et ta présence au bord du terrain pousse l’équipe.</p>`
      : `<p class="texte">Quand tu es dans le but, tu suis moins le banc : sans adjoint, une partie des points du staff passe à la trappe. ${P.saison >= 2 ? 'Tu peux aussi raccrocher les gants pour n’être plus qu’entraîneur (il faut un autre gardien dans l’effectif).' : 'Tu pourras raccrocher les gants à partir de ta deuxième saison.'}</p>
      ${P.saison >= 2 ? `<button type="button" class="btn lien" id="raccrocher" ${P.joueurs.some(j => j.gb && !j.moi) ? '' : 'disabled'}>Raccrocher les gants</button>` : ''}`}`;
}
function lierMoiVie() {
  const r = document.getElementById('raccrocher');
  if (r) r.onclick = () => { if (r.dataset.ok) { raccrocher(P); sauver(); ecranMoi(); } else { r.dataset.ok = '1'; r.textContent = 'Confirmer : raccrocher pour de bon'; } };
}

// ---------- Club : bénévoles et événements ----------
function vieClubHtml() {
  const c = P.club, b = c.benevoles, attente = Math.max(0, c.prochainEvenement - P.journee);
  return `${projetHtml()}${murHtml()}<section class="carte"><p class="surtitre">LES BÉNÉVOLES</p><p class="texte"><b>${b.n}</b> bénévoles, moral ${b.moral >= 70 ? 'au beau fixe' : b.moral >= 50 ? 'correct' : 'en berne'} (${Math.round(b.moral)}). Plus ils sont nombreux et motivés, plus les événements rapportent.</p>
      <button type="button" class="chip" id="repas" ${c.budget < 120 ? 'disabled' : ''}>Repas des bénévoles (120 €)</button></section>
    ${c.dernierEvenement ? `<section class="carte"><p class="surtitre">DERNIER ÉVÉNEMENT</p><p class="texte"><b>${esc(c.dernierEvenement.nom)}</b> : ${c.dernierEvenement.monde} personnes, ${c.dernierEvenement.net >= 0 ? '+' : '−'}${euros(Math.abs(c.dernierEvenement.net))} pour le club.</p><button type="button" class="chip" id="revoir-ev">Revoir le bilan</button></section>` : ''}
    <h3>Organiser un événement</h3><p class="aide-compo">${attente ? `Prochain événement possible dans ${pluriel(attente, 'semaine')}.` : 'Un événement toutes les 4 semaines au plus.'}</p>
    ${Object.entries(EVENEMENTS_CLUB).map(([k, e]) => `<button type="button" class="opt evenement" data-ev="${k}" ${attente || c.budget < e.cout ? 'disabled' : ''}><b>${esc(e.nom)} · ${euros(e.cout)}</b><span>${esc(e.texte)} Recette de ${euros(e.recette[0])} à ${euros(e.recette[1])} selon les bénévoles.</span></button>`).join('')}
    <p class="aide-compo">Les derbys contre les clubs voisins attirent 40 % de monde en plus.</p>`;
}
function lierVieClub() {
  const r = document.getElementById('repas'); if (r) r.onclick = () => { const x = remercierBenevoles(P); if (!x) return; sauver(); ecranSoiree(x); };
  document.querySelectorAll('[data-ev]').forEach(b => b.onclick = () => ecranPrepEvenement(b.dataset.ev));
  const rv = document.getElementById('revoir-ev'); if (rv) rv.onclick = () => { coquille('club', `<section class="carte ev-bilan"><h2>${esc(P.club.dernierEvenement.nom)}</h2>${bilanSoireeHtml(P.club.dernierEvenement)}<ul class="ev-fil">${P.club.dernierEvenement.anecdotes.map(a => `<li>${esc(a)}</li>`).join('')}</ul></section>`, `<button class="btn principal" type="button" id="ev-retour">Retour au club</button>`); document.getElementById('ev-retour').onclick = () => ecranClub('vie'); };
}

// ---------- Fin de saison : la rétrospective ----------
function retrospectiveHtml() {
  const champ = P.joueurs.filter(j => !j.gb && j.saison), buteur = champ.slice().sort((a, b) => b.saison.buts - a.saison.buts)[0];
  const moyenne = j => j.saison.notes.length ? j.saison.notes.reduce((a, b) => a + b, 0) / j.saison.notes.length : 0;
  const meilleur = P.joueurs.filter(j => j.saison && j.saison.notes.length >= 5).sort((a, b) => moyenne(b) - moyenne(a))[0];
  const rioz = P.resultats.filter(r => r.dom === 'rioz' || r.ext === 'rioz').map(r => r.dom === 'rioz' ? { pour: r.sd, contre: r.se, adv: r.ext } : { pour: r.se, contre: r.sd, adv: r.dom });
  const top = rioz.slice().sort((a, b) => (b.pour - b.contre) - (a.pour - a.contre))[0];
  const trophees = Object.keys(P.trophees).filter(k => P.trophees[k].s === P.saison);
  return `<section class="carte retro"><p class="surtitre">LA SAISON EN RÉSUMÉ</p>
    ${buteur ? `<p class="texte">Meilleur buteur : <b>${esc(buteur.prenom + ' ' + buteur.nom)}</b>, ${buteur.saison.buts} buts.</p>` : ''}
    ${meilleur ? `<p class="texte">Meilleure note moyenne : <b>${esc(meilleur.prenom + ' ' + meilleur.nom)}</b>, ${virgule(moyenne(meilleur))}.</p>` : ''}
    ${top ? `<p class="texte">Plus belle victoire : <b>${top.pour}-${top.contre}</b> contre ${esc(clubPoule(top.adv).ville)}.</p>` : ''}
    <p class="texte">Défis de gardien réussis : ${P.defis.liste.filter(d => d.s === P.saison && d.ok).length}. ${trophees.length ? `Trophées de la saison : ${trophees.map(k => esc(TROPHEES[k].nom)).join(', ')}.` : ''}</p>
    <p class="aide-compo">À l’intersaison : tout le monde prend un an, les contrats se renouvellent ou non, et l’école de hand sort de nouveaux jeunes.</p></section>`;
}

// ---------- Entraînement : le plan des 4 semaines et le système travaillé ----------
function planHtml() {
  const pl = P.plan, d = PLANS[pl.theme], echu = planEchu(P);
  return `<section class="carte plan"><p class="surtitre">PLAN DE 4 SEMAINES · ${esc(d.nom.toUpperCase())}${echu ? ' · À RENOUVELER' : ` · JUSQU’À LA J${pl.jusqua}`}</p>
    <p class="aide-compo">Les séances du plan donnent 15 % d’XP en plus. ${echu ? 'Choisis le prochain thème :' : ''}</p>
    ${echu ? `<div class="seg">${Object.entries(PLANS).map(([k, x]) => `<button type="button" data-plan="${k}" class="${k === pl.theme ? 'on' : ''}">${esc(x.nom.replace(/^L[ea’] ?/, ''))}</button>`).join('')}</div>` : ''}</section>
    <section class="carte"><p class="surtitre">SYSTÈMES D’ATTAQUE INSTALLÉS</p>${Object.entries(SYSTEMES_ATT).map(([k, n]) => `<div class="attr"><span>${esc(n)}</span><i class="jauge-attr"><i style="width:${P.systemes[k]}%"></i></i><b>${P.systemes[k]}</b><button type="button" class="chip sys${(P.systemeTravaille || 'placee') === k ? ' on' : ''}" data-sys="${k}" aria-label="${(P.systemeTravaille || 'placee') === k ? 'Système travaillé' : 'Travailler ce système'}">${(P.systemeTravaille || 'placee') === k ? '✓' : '+'}</button></div>`).join('')}
    <p class="aide-compo">La séance Tactique installe le système choisi. Plus il est maîtrisé, plus la consigne correspondante marche en match.</p></section>`;
}
function lierPlan() {
  document.querySelectorAll('[data-plan]').forEach(b => b.onclick = () => { choisirPlan(P, b.dataset.plan); sauver(); ecranSeances(); });
  document.querySelectorAll('[data-sys]').forEach(b => b.onclick = () => { P.systemeTravaille = b.dataset.sys; sauver(); ecranSeances(); });
}

// ---------- L'héritage : le projet du président, le mur du club, les décisions qui marquent ----------
function projetHtml() {
  const h = initHeritage(P), pr = h.projet; if (!pr) return '';
  const fait = pr.objectifs.filter(o => o.fait).length, reste = pr.fin - P.saison + 1;
  return `<section class="carte projet"><p class="surtitre">LE PROJET DU PRÉSIDENT · SAISONS ${pr.debut} À ${pr.fin}</p>
    <ul class="objectifs">${pr.objectifs.map(o => `<li class="${o.fait ? 'fait' : ''}"><i>${o.fait ? '✓' : ''}</i><span>${esc(OBJECTIFS_PROJET[o.id].txt(o.v))}${o.fait ? ` <small>saison ${o.fait}</small>` : ''}</span></li>`).join('')}</ul>
    <p class="aide-compo">${fait} sur 3 · ${reste > 1 ? `encore ${reste} saisons` : 'dernière saison du projet'}. Deux objectifs atteints : prime de 2 000 € et la confiance du bureau.</p></section>`;
}
function murHtml() {
  const h = initHeritage(P), r = h.records, pal = P.palmares || [];
  const lignesPal = pal.slice().reverse().map(x => `<li><b>Saison ${x.saison}</b><span>${esc(NOMS_DIV[x.div])} · ${x.rang}${x.rang === 1 ? 'er' : 'e'}${/monte/.test(x.issue) ? ' · montée' : /descend/.test(x.issue) ? ' · descente' : ''}${x.coupe ? ' · Coupe' : ''}</span></li>`).join('');
  const rec = [r.buteur ? `Meilleur buteur sur une saison : <b>${esc(r.buteur.nom)}</b>, ${r.buteur.buts} buts (saison ${r.buteur.saison})` : '', r.arrets ? `Ton record d’arrêts : <b>${r.arrets.n}</b> (saison ${r.arrets.saison})` : '', r.points ? `Record de points : <b>${r.points.n}</b> (saison ${r.points.saison})` : '', r.affluenceSaison ? `Meilleure affluence moyenne : <b>${r.affluenceSaison}</b> spectateurs` : ''].filter(Boolean);
  return `<section class="carte mur"><p class="surtitre">LE MUR DU CLUB · ${esc(nomSalle(P).toUpperCase())}</p>
    ${h.maillots.length ? `<div class="maillots-retires">${h.maillots.map(m => `<div class="maillot-retire"><b>${m.num}</b><span>${esc(m.nom)}</span></div>`).join('')}</div>` : ''}
    ${lignesPal ? `<ul class="palmares">${lignesPal}</ul>` : '<p class="texte">Le palmarès s’écrira saison après saison.</p>'}
    ${rec.length ? `<p class="texte">${rec.join('<br>')}</p>` : ''}
    ${h.legendes.length ? `<p class="texte"><b>Légendes :</b> ${h.legendes.map(l => `${esc(l.nom)} (${l.saisons} saisons, ${l.buts} buts)`).join(', ')}.</p>` : ''}</section>`;
}
function decisionsHeritageHtml() {
  const h = initHeritage(P), l = [];
  if (h.aProposer.length) { const x = h.aProposer[0]; l.push(`<section class="carte heritage-dec"><p class="surtitre">UNE LÉGENDE S’EN VA</p><p class="texte"><b>${esc(x.nom)}</b> a quitté le club après de longues années. Le bureau propose de retirer son numéro ${x.num}.</p>
    <div class="sv-boutons"><button type="button" class="btn second" data-maillot="1">Retirer le ${x.num}</button><button type="button" class="btn second" data-maillot="0">Le garder en jeu</button></div></section>`); }
  if (salleOfferte(P)) l.push(`<section class="carte heritage-dec"><p class="surtitre">LA MAIRIE PROPOSE DE BAPTISER LE GYMNASE</p><p class="texte">Le conseil municipal veut donner un nom à la salle. Il te laisse choisir.</p>
    <div class="choix-salle">${NOMS_SALLE(P).map(n => `<button type="button" class="opt" data-salle="${esc(n)}">${esc(n)}</button>`).join('')}</div></section>`);
  if (initHeritage(P).ancienProjet && !initHeritage(P).ancienProjet.vu) { const a = h.ancienProjet; l.push(`<section class="carte heritage-dec"><p class="surtitre">BILAN DU PROJET · SAISONS ${a.debut} À ${a.fin}</p><p class="texte">${a.bilan.n} objectif${a.bilan.n > 1 ? 's' : ''} sur 3. ${a.bilan.n >= 2 ? 'Le président est ravi : prime de 2 000 € versée.' : 'Le président est déçu : la confiance du bureau baisse.'} Un nouveau projet commence.</p><button type="button" class="btn second" id="projet-vu">Voir le nouveau projet</button></section>`); }
  return l.join('');
}
function lierDecisionsHeritage() {
  document.querySelectorAll('[data-maillot]').forEach(b => b.onclick = () => { retirerMaillot(P, initHeritage(P).aProposer[0].nom, b.dataset.maillot === '1'); sauver(); ecranSemaine(); });
  document.querySelectorAll('[data-salle]').forEach(b => b.onclick = () => { nommerSalle(P, b.dataset.salle); sauver(); ecranSemaine(); });
  const pv = document.getElementById('projet-vu'); if (pv) pv.onclick = () => { initHeritage(P).ancienProjet.vu = true; sauver(); ecranClub('vie'); };
}
