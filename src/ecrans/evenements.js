// Les événements du club, vécus en direct : la préparation, la soirée racontée, puis le bilan
// ---------- 1. La préparation : un choix qui change la soirée ----------
function ecranPrepEvenement(k) {
  const e = EVENEMENTS_CLUB[k], c = P.club, b = c.benevoles, opts = OPTIONS_EVENEMENT[k];
  const forme = b.moral >= 70 ? 'en forme' : b.moral >= 45 ? 'un peu fatigués' : 'à bout';
  coquille('club', `<section class="carte ev-prep"><p class="surtitre">PRÉPARER L’ÉVÉNEMENT</p><h2>${esc(e.nom)}</h2>
      <div class="ev-mini">${sceneEvenement(k, 0)}</div>
      <p class="texte">${esc(e.texte)}</p>
      <p class="texte">Tes <b>${b.n} bénévoles</b> sont ${forme} (moral ${b.moral}). Plus ils sont nombreux et motivés, plus la soirée rapporte. Un événement les fatigue : comptez ${-e.benev} points de moral.</p></section>
    <section class="carte"><p class="surtitre">TON CHOIX</p><div class="ev-options">${opts.map((o, i) => `<button type="button" class="opt ev-opt" data-opt="${i}" ${evenementPossible(P, k, i) ? '' : 'disabled'}>
      <b>${esc(o.nom)}</b><span>${esc(o.detail)}</span><em>${euros(e.cout + o.cout)} de frais${o.benev ? ` · bénévoles ${o.benev} de moral en plus` : ''}</em></button>`).join('')}</div></section>`,
    `<button class="btn lien" type="button" id="ev-annuler">Retour au club</button>`);
  document.getElementById('ev-annuler').onclick = () => ecranClub('vie');
  document.querySelectorAll('[data-opt]').forEach(bt => bt.onclick = () => {
    const r = organiserEvenement(P, k, +bt.dataset.opt); if (!r) return;
    debloquer(P, 'evenement'); sauver(); ecranSoiree(r);
  });
}
// ---------- 2. La soirée : la salle se remplit, la caisse tourne, les anecdotes tombent ----------
async function ecranSoiree(r) {
  const repas = r.type === 'repas', titre = repas ? 'Le repas des bénévoles' : `${r.nom} · ${r.option}`;
  coquille('club', `<section class="carte soiree"><p class="surtitre">${repas ? 'CE SOIR AU RESTAURANT DU VILLAGE' : 'CE SOIR À RIOZ'}</p><h2>${esc(titre)}</h2>
      <div class="ev-scene" id="ev-scene">${sceneEvenement(r.type, 0)}</div>
      <div class="ev-compteurs"><div><b id="ev-monde">0</b><span>${repas ? 'bénévoles à table' : 'personnes'}</span></div>${repas ? `<div><b id="ev-moral">${r.benevoles.avant}</b><span>moral des bénévoles</span></div>` : `<div><b id="ev-caisse">0 €</b><span>dans la caisse</span></div>`}</div>
      <ul class="ev-fil" id="ev-fil" aria-live="polite"></ul></section>
    <section class="carte ev-bilan cache" id="ev-bilan">${bilanSoireeHtml(r)}</section>`,
    `<button class="btn principal" type="button" id="ev-suite">Voir le bilan</button>`);
  const jeton = (ecranSoiree.jeton = (ecranSoiree.jeton || 0) + 1), vivant = () => ecranSoiree.jeton === jeton && document.getElementById('ev-scene');
  const montrerBilan = () => { const bl = document.getElementById('ev-bilan'); if (!bl) return; ecranSoiree.jeton++; remplirScene(r, 1); finirCompteurs(r); bl.classList.remove('cache'); bl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const s = document.getElementById('ev-suite'); s.textContent = 'Retour au club'; s.onclick = () => ecranClub('vie'); };
  document.getElementById('ev-suite').onclick = montrerBilan;
  son(repas ? 'clic' : 'fete');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { r.anecdotes.forEach(a => ajouterFilEv(a)); return montrerBilan(); }
  const etapes = 4 + r.anecdotes.length, dureeEtape = 1100;
  for (let k = 1; k <= etapes; k++) {
    await new Promise(res => setTimeout(res, dureeEtape)); if (!vivant()) return;
    const t = k / etapes; remplirScene(r, t); compteurs(r, t);
    if (k % 2 === 0 && r.anecdotes[k / 2 - 1]) ajouterFilEv(r.anecdotes[k / 2 - 1]);
    else if (k === 1) ajouterFilEv(repas ? 'Les bénévoles arrivent un par un. On rapproche les tables.' : r.niveau === 'difficile' ? 'Les bénévoles manquent : l’installation prend du retard.' : 'Les portes ouvrent. Les premiers arrivent en avance.');
    else if (k === etapes - 1 && !repas) ajouterFilEv(r.niveau === 'carton' ? 'Il faut rajouter des chaises. La soirée est un carton.' : r.niveau === 'difficile' ? 'La salle sonne un peu creux. Les fidèles sont là quand même.' : 'Belle affluence, sans plus. Une soirée honnête.');
  }
  if (vivant()) montrerBilan();
}
function ajouterFilEv(txt) { const f = document.getElementById('ev-fil'); if (!f) return; const li = document.createElement('li'); li.textContent = txt; f.appendChild(li); }
function compteurs(r, t) {
  const m = document.getElementById('ev-monde'); if (m) m.textContent = Math.round(r.monde * Math.min(1, t * 1.15));
  const c = document.getElementById('ev-caisse'); if (c) c.textContent = euros(r.recette * Math.min(1, t));
  const mo = document.getElementById('ev-moral'); if (mo) mo.textContent = Math.round(r.benevoles.avant + (r.benevoles.apres - r.benevoles.avant) * t);
}
const finirCompteurs = r => compteurs(r, 1);
function bilanSoireeHtml(r) {
  const repas = r.type === 'repas', lignes = r.recettes.map(x => `<li><span>${esc(x.libelle)}</span><b class="pos">+${euros(x.montant)}</b></li>`).concat(r.depenses.map(x => `<li><span>${esc(x.libelle)}</span><b class="neg">−${euros(x.montant)}</b></li>`));
  const effets = [repas ? `Moral des bénévoles : ${r.benevoles.avant} → <b>${r.benevoles.apres}</b>` : `Moral des bénévoles : ${r.benevoles.avant} → <b>${r.benevoles.apres}</b> (ils sont fatigués)`,
    r.rep ? `Réputation du club : <b>+${r.rep}</b>` : '', r.licencies ? `Nouveaux licenciés à l’école de hand : <b>+${r.licencies}</b>` : '', r.nouveau ? 'Un bénévole ramène un ami : <b>+1 bénévole</b>' : '',
    repas ? 'Des bénévoles motivés rendent les prochains événements plus rentables.' : 'Prochain événement possible dans 4 semaines.'].filter(Boolean);
  return `<p class="surtitre">LE BILAN</p><ul class="ev-compte">${lignes.join('')}<li class="total"><span>Résultat</span><b class="${r.net >= 0 ? 'pos' : 'neg'}">${r.net >= 0 ? '+' : '−'}${euros(Math.abs(r.net))}</b></li></ul>
    <p class="texte">${effets.join('<br>')}</p>`;
}
// ---------- Les décors : une petite scène dessinée par événement ----------
const PERSONNES_MAX = 46;
function sceneEvenement(type, t) {
  const fond = { loto: '#2B2140', choucroute: '#3A2418', tournoi: '#1E5FA8', vide: '#5E6B5A', repas: '#3A2418' }[type] || '#223';
  const decor = {
    loto: `<rect x="20" y="22" width="320" height="16" rx="4" fill="#4A3A68"/><circle cx="180" cy="30" r="13" fill="#FFC93C"/><text id="ev-num" x="180" y="35" text-anchor="middle" class="ev-boule">7</text>${[0, 1, 2].map(r => `<rect x="40" y="${62 + r * 26}" width="280" height="10" rx="3" fill="#6B5A8A"/>`).join('')}`,
    choucroute: `${[0, 1, 2].map(r => `<rect x="30" y="${44 + r * 28}" width="300" height="10" rx="3" fill="#8A5A3A"/>`).join('')}<rect x="140" y="12" width="80" height="18" rx="4" fill="#C8A06A"/><text x="180" y="25" text-anchor="middle" class="ev-enseigne">BUFFET</text>`,
    tournoi: `<rect x="20" y="14" width="320" height="100" rx="4" fill="none" stroke="#fff" stroke-width="1.5" opacity=".8"/><line x1="180" y1="14" x2="180" y2="114" stroke="#fff" stroke-width="1.2" opacity=".7"/><rect x="16" y="54" width="5" height="20" fill="#fff"/><rect x="339" y="54" width="5" height="20" fill="#fff"/>`,
    vide: `${[0, 1, 2, 3, 4, 5].map(i => `<rect x="${24 + i * 54}" y="20" width="44" height="22" rx="3" fill="${['#E8C547', '#E86A47', '#47A0E8', '#6BC46B', '#C47BE8', '#E8A047'][i]}"/><rect x="${24 + i * 54}" y="92" width="44" height="22" rx="3" fill="${['#47A0E8', '#E8C547', '#6BC46B', '#E86A47', '#E8A047', '#C47BE8'][i]}"/>`).join('')}`,
    repas: `<rect x="40" y="56" width="280" height="22" rx="8" fill="#8A5A3A"/>${Array.from({ length: 10 }, (_, i) => `<circle cx="${62 + i * 26}" cy="67" r="3" fill="#F4E9D8"/>`).join('')}`
  }[type] || '';
  return `<svg viewBox="0 0 360 128" class="ev-svg" role="img" aria-label="La salle pendant l’événement"><rect width="360" height="128" rx="10" fill="${fond}"/>${decor}<g id="ev-gens">${personnes(type, t)}</g></svg>`;
}
// Les gens arrivent au fil de la soirée : des points placés de façon stable (toujours au même endroit)
function personnes(type, t, total) {
  const n = Math.round((type === 'repas' ? Math.min(20, total || 10) : PERSONNES_MAX) * t), out = [], alea = smAlea(type.length * 977);
  for (let i = 0; i < PERSONNES_MAX; i++) {
    let x, y;
    if (type === 'repas') { x = 62 + (i % 10) * 26; y = i < 10 ? 50 : 86; if (i >= 20) break; }
    else if (type === 'tournoi') { x = 30 + alea() * 300; y = 20 + alea() * 88; }
    else if (type === 'vide') { x = 20 + alea() * 320; y = 50 + alea() * 34; }
    else { const r = i % 3; x = 44 + alea() * 272; y = (type === 'loto' ? 56 : 38) + r * (type === 'loto' ? 26 : 28) + (alea() < 0.5 ? -2 : 18); }
    const c = ['#FF8A2A', '#FFC93C', '#F4E9D8', '#8FC7FF', '#B6E3A8'][i % 5];
    if (i < n) out.push(`<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="4" fill="${c}" class="ev-pers"/>`);
  }
  return out.join('');
}
function remplirScene(r, t) {
  const g = document.getElementById('ev-gens'); if (g) g.innerHTML = personnes(r.type, t, r.monde);
  const num = document.getElementById('ev-num'); if (num) num.textContent = String(1 + Math.floor(Math.random() * 90));
}
