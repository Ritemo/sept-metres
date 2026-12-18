// Écrans du match : avant-match, défense, attaque, déroulé, bilan, résumé.
// Règle d'IHM : un choix par écran, bon choix déjà sélectionné, appui long pour le détail.

const ADVERSAIRES = ['Doubs Central', 'Chevigny', 'Lure', 'Maîche', 'Val de l’Ognon'];
const COURT = n => n.normalize('NFD').replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase();
let M = null, CH = null, CHX = null, INDICE = null, ACTEUR = null;
const app = () => document.getElementById('app');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const POSTE_COURT = { GB: 'GB', AG: 'AG', ARG: 'ARG', DC: 'DC', ARD: 'ARD', AD: 'AD', PIV: 'PIV' };

function bandeauScore() {
  const seq = Math.min(M.seq + 1, SEQUENCES), min = M.seq * MINUTES_SEQ;
  return `<header class="score"><span class="eq">${esc(M.dom.court)}</span><span class="pts"><b class="dom">${M.score[0]}</b><i>·</i>${M.score[1]}</span><span class="eq ext">${esc(M.ext.court)}</span>
    <span class="temps">Séq. ${seq}/${SEQUENCES} · ${min}’</span></header><div class="liseré"></div>`;
}
function etapes(n) {
  const e = ['Défense', 'Attaque', 'Go'];
  return `<div class="etapes">${e.map((t, i) => `<span class="${i < n ? 'fait' : i === n ? 'actif' : ''}">${i < n ? t + ' ✓' : t}</span>`).join('')}</div>`;
}

// ---------- Avant-match ----------
function lancerMatch() {
  const g = Date.now() & 0xffffffff, alea = smAlea(g), nomAdv = smPioche(alea, ADVERSAIRES);
  M = nouveauMatch(genererEquipe('Rioz', 'RIO', 60, alea), genererEquipe(nomAdv, COURT(nomAdv), 52 + Math.floor(alea() * 16), alea), g);
  CH = Object.assign(choixParDefaut(M), smLire('dernier-choix', {}));
  if (!planValide(CH.plan)) CH.plan = PLANS_TYPES[0];
  avantMatch();
}
function avantMatch() {
  const ordre = ['AG', 'ARG', 'DC', 'ARD', 'AD', 'PIV', 'GB'];
  app().innerHTML = `${bandeauScore()}
    <main class="ecran-m">
      <h2>Match amical</h2>
      <p class="sous">Rioz reçoit ${esc(M.ext.nom)}</p>
      <ul class="compo">${ordre.map(p => { const j = auPoste(M.dom, p); return `<li><b>${j.num}</b><span>${esc(j.nom)}</span><em>${POSTES[p]}</em></li>`; }).join('')}</ul>
    </main>
    <div class="actions"><button class="btn principal" id="go">Coup d’envoi</button><button class="btn lien" id="retour">Retour</button></div>`;
  document.getElementById('go').onclick = ecranDefense;
  document.getElementById('retour').onclick = afficherAccueil;
}

// ---------- Défense : système et agressivité ----------
function ecranDefense() {
  // L'adversaire décide en début de séquence ; on devine parfois sa zone d'attaque
  CHX = choixAdversaire(M.alea);
  INDICE = M.alea() < 0.6 ? zonePlan(CHX.plan) : null;
  const sys = Object.keys(SYSTEMES);
  app().innerHTML = `${bandeauScore()}${etapes(0)}
    <main class="ecran-m">
      <p class="indice">${INDICE ? `Ils cherchent surtout : <b>${ZONES[INDICE]}</b>` : 'On ne lit pas encore leur jeu.'}</p>
      <h3>Ta défense</h3>
      <div class="choix-liste">${sys.map(s => { const d = SYSTEMES[s]; return `<button class="opt ${CH.systeme === s ? 'on' : ''}" data-s="${s}"><b>${d.nom}</b><span>${d.fort.length ? 'ferme : ' + d.fort.map(z => ZONES[z]).join(', ') : 'casse leurs enclenchements'}</span></button>`; }).join('')}</div>
      <h3>Agressivité</h3>
      <div class="seg">${['calme', 'normale', 'agressive'].map(a => `<button class="${CH.agressivite === a ? 'on' : ''}" data-a="${a}">${a[0].toUpperCase() + a.slice(1)}</button>`).join('')}</div>
    </main>
    <div class="actions"><button class="btn principal" id="ok">Valider la défense</button></div>`;
  app().querySelectorAll('[data-s]').forEach(b => b.onclick = () => { CH.systeme = b.dataset.s; ecranDefenseMaj(); });
  app().querySelectorAll('[data-a]').forEach(b => b.onclick = () => { CH.agressivite = b.dataset.a; ecranDefenseMaj(); });
  document.getElementById('ok').onclick = () => { ACTEUR = null; ecranAttaque(); };
}
function ecranDefenseMaj() {
  app().querySelectorAll('[data-s]').forEach(b => b.classList.toggle('on', b.dataset.s === CH.systeme));
  app().querySelectorAll('[data-a]').forEach(b => b.classList.toggle('on', b.dataset.a === CH.agressivite));
}

// ---------- Attaque : plan en 2 ou 3 actions ----------
// Demi-terrain de hand vu de dessus, but en haut, 17 px par mètre (terrain de 20 m de large) :
// zone de 6 m en « D » (quarts de cercle autour des poteaux + segment droit), 9 m en pointillés, marque des 7 m, but rayé
const PLACES = { // défenseurs adverses selon leur système
  '6-0': [[34, 19], [70, 84], [140, 114], [200, 114], [270, 84], [306, 19]],
  '5-1': [[34, 19], [82, 95], [170, 115], [258, 95], [306, 19], [170, 152]],
  '3-2-1': [[170, 114], [104, 130], [236, 130], [56, 150], [170, 166], [284, 150]],
  '4-2': [[34, 19], [101, 104], [239, 104], [306, 19], [124, 152], [216, 152]],
  individuelle: [[32, 72], [92, 142], [170, 168], [248, 142], [308, 72], [170, 134]]
};
function terrain(systeme) {
  return `<svg class="terrain" viewBox="0 0 340 180" role="img" aria-label="Leur défense en ${SYSTEMES[systeme].nom}">
    <rect width="340" height="180" fill="#2D6BB5"/>
    <path d="M0 50.3 A153 153 0 0 0 144.5 153 L195.5 153 A153 153 0 0 0 340 50.3" fill="none" stroke="#FFFFFF" stroke-width="2.5" stroke-dasharray="9 7"/>
    <path d="M42.5 0 A102 102 0 0 0 144.5 102 L195.5 102 A102 102 0 0 0 297.5 0 Z" fill="#F07F2E" stroke="#FFFFFF" stroke-width="3"/>
    <path d="M161.5 119 H178.5" stroke="#FFFFFF" stroke-width="3"/>
    <path d="M144.5 2 H195.5" stroke="#FFFFFF" stroke-width="7"/><path d="M144.5 2 H195.5" stroke="#D7262E" stroke-width="7" stroke-dasharray="6.4 6.4"/>
    ${PLACES[systeme].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10" fill="#14365F" stroke="#FFFFFF" stroke-width="2"/>`).join('')}</svg>`;
}
function ecranAttaque() {
  const sys = SYSTEMES[CHX.systeme], z = zonePlan(CH.plan), coh = enchainementsCoherents(CH.plan);
  const lecture = sys.faible.length ? `Leur ${sys.nom} laisse : ${sys.faible.map(x => ZONES[x]).join(', ')}` : `Leur ${sys.nom} : gagne tes duels`;
  const jeu = ['AG', 'ARG', 'DC', 'ARD', 'AD', 'PIV'].map(p => auPoste(M.dom, p));
  const actionsActeur = ACTEUR ? Object.keys(ACTIONS).filter(a => ACTIONS[a].postes.includes(ACTEUR)) : [];
  const pret = CH.plan.length >= 1 && planValide(CH.plan);
  app().innerHTML = `${bandeauScore()}${etapes(1)}
    <main class="ecran-m serre">
      ${terrain(CHX.systeme)}
      <p class="indice">${esc(lecture)}</p>
      <div class="titre-plan"><h3>Ton plan</h3><span class="${coh ? 'combo' : 'pas-combo'}">${coh ? 'Enchaînement +' + coh : 'Finit : ' + ZONES[z]}</span></div>
      <div class="plan">${[0, 1, 2].map(i => { const p = CH.plan[i]; return p ? `<button class="case pleine ${sys.faible.includes(ACTIONS[p.action].zone) ? 'bonne' : ''}" data-i="${i}" aria-label="Retirer ${esc(ACTIONS[p.action].nom)}"><b>${auPoste(M.dom, p.poste).num}</b><span>${ACTIONS[p.action].nom}</span><em>${'●'.repeat(ACTIONS[p.action].cout) || 'gratuit'}</em></button>` : `<div class="case vide">${i === 0 ? 'Choisis un joueur' : '+'}</div>`; }).join('')}</div>
      <div class="joueurs">${jeu.map(j => `<button class="joueur ${ACTEUR === j.poste ? 'on' : ''}" data-p="${j.poste}"><b>${j.num}</b><span>${esc(j.nom)}</span><em>${POSTE_COURT[j.poste]}</em></button>`).join('')}</div>
      <div class="actions-j">${ACTEUR ? actionsActeur.map(a => `<button class="chip" data-a="${a}" ${CH.plan.length >= 3 ? 'disabled' : ''}>${ACTIONS[a].nom}</button>`).join('') : '<span class="aide">Touche un joueur pour ajouter son action. Appui long : sa fiche.</span>'}</div>
    </main>
    <div class="actions"><button class="btn principal" id="go" ${pret ? '' : 'disabled'}>Lancer la séquence</button></div>`;
  app().querySelectorAll('.joueur').forEach(b => appuis(b, () => { ACTEUR = ACTEUR === b.dataset.p ? null : b.dataset.p; ecranAttaque(); }, () => ficheJoueur(auPoste(M.dom, b.dataset.p))));
  app().querySelectorAll('[data-a]').forEach(b => b.onclick = () => { if (CH.plan.length < 3) { CH.plan = CH.plan.concat([{ poste: ACTEUR, action: b.dataset.a }]); ACTEUR = null; ecranAttaque(); } });
  app().querySelectorAll('.case.pleine').forEach(b => b.onclick = () => { CH.plan = CH.plan.filter((_, i) => i !== +b.dataset.i); ecranAttaque(); });
  document.getElementById('go').onclick = lancerSequence;
}

// Toucher = action ; appui long (450 ms) = détail, sans déclencher l'action
function appuis(el, court, long) {
  let t = null, longFait = false;
  el.addEventListener('pointerdown', () => { longFait = false; t = setTimeout(() => { longFait = true; long(); }, 450); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(e => el.addEventListener(e, () => clearTimeout(t)));
  el.addEventListener('contextmenu', e => e.preventDefault());
  el.onclick = () => { if (!longFait) court(); };
}
function ficheJoueur(j) {
  const actions = Object.keys(ACTIONS).filter(a => ACTIONS[a].postes.includes(j.poste));
  const f = document.createElement('div'); f.className = 'voile';
  f.innerHTML = `<div class="fiche" role="dialog" aria-label="Fiche de ${esc(j.nom)}"><div class="haut-fiche"><b>${j.num}</b><div><strong>${esc(j.nom)}</strong><span>${POSTES[j.poste]}</span></div></div>
    <p class="notes">ATT <b>${j.att}</b> · DÉF <b>${j.def}</b></p><ul>${actions.map(a => `<li>${ACTIONS[a].nom}<em>${'●'.repeat(ACTIONS[a].cout) || 'gratuit'}</em></li>`).join('')}</ul>
    <button class="btn second" type="button">Fermer</button></div>`;
  f.onclick = e => { if (e.target === f || e.target.tagName === 'BUTTON') f.remove(); };
  document.body.appendChild(f);
}

// ---------- Déroulé : le score avance, accélérable d'un tap ----------
function lancerSequence() {
  smEcrire('dernier-choix', CH);
  const debut = M.evenements.length, scoreAvant = M.score.slice();
  const bilan = jouerSequence(M, JSON.parse(JSON.stringify(CH)), CHX);
  const evts = M.evenements.slice(debut).filter(e => e.type === 'but' || e.type === 'arret' || e.type === 'perte');
  const aff = scoreAvant.slice(); let i = 0, vite = false;
  const nomJ = id => { const j = M.dom.joueurs.concat(M.ext.joueurs).find(x => x.id === id); return j ? j.nom : ''; };
  const ligne = e => e.type === 'but' ? `But de ${esc(nomJ(e.j))} (${esc(e.eq === 0 ? M.dom.court : M.ext.court)})` : e.type === 'arret' ? `Arrêt du gardien ${e.eq === 0 ? 'adverse' : 'de Rioz'}` : `Ballon perdu par ${e.eq === 0 ? 'Rioz' : esc(M.ext.nom)}`;
  app().innerHTML = `${bandeauScore().replace(/<b class="dom">\d+<\/b><i>·<\/i>\d+/, `<b class="dom" id="sd">${aff[0]}</b><i>·</i><span id="se">${aff[1]}</span>`)}${etapes(2)}
    <main class="ecran-m deroule" id="der">${terrain(CHX.systeme)}<p class="min" id="mn">${bilan.seq * MINUTES_SEQ - MINUTES_SEQ}’</p><p class="fil" id="fil">Engagement</p><p class="aide">Touche l’écran pour accélérer</p></main>`;
  app().onclick = () => { vite = true; };
  const pas = () => {
    if (!document.getElementById('fil')) return;
    if (i >= evts.length) { app().onclick = null; return setTimeout(() => ecranBilan(bilan), vite ? 150 : 700); }
    const e = evts[i++];
    if (e.type === 'but') { aff[e.eq]++; document.getElementById(e.eq === 0 ? 'sd' : 'se').textContent = aff[e.eq]; }
    document.getElementById('mn').textContent = e.min + '’';
    const f = document.getElementById('fil'); f.textContent = ''; f.innerHTML = ligne(e); f.className = 'fil ' + (e.type === 'but' ? (e.eq === 0 ? 'pour' : 'contre') : '');
    setTimeout(pas, vite ? 40 : 420);
  };
  setTimeout(pas, 300);
}

// ---------- Bilan de la séquence ----------
function ecranBilan(b) {
  const fin = matchFini(M), mi = b.seq === SEQUENCES / 2;
  const buteurs = M.evenements.filter(e => e.type === 'but' && e.eq === 0 && e.min > (b.seq - 1) * MINUTES_SEQ && e.min <= b.seq * MINUTES_SEQ);
  const parJ = {}; buteurs.forEach(e => parJ[e.j] = (parJ[e.j] || 0) + 1);
  const noms = Object.entries(parJ).map(([id, n]) => esc(M.dom.joueurs.find(j => j.id === id).nom) + (n > 1 ? ' ×' + n : '')).join(', ') || 'personne';
  const ecart = b.buts[0] - b.buts[1];
  app().onclick = null;
  app().innerHTML = `${bandeauScore()}
    <main class="ecran-m">
      <h2>${fin ? 'Fin du match' : mi ? 'Mi-temps' : 'Séquence ' + b.seq}</h2>
      <p class="gros"><span class="dom">${b.buts[0]}</span> · ${b.buts[1]}</p>
      <p class="sous">${ecart > 0 ? 'Séquence gagnée' : ecart < 0 ? 'Séquence perdue' : 'Séquence nulle'} · leur ${SYSTEMES[b.choix[1].systeme].nom}</p>
      <p class="buteurs">Buteurs de Rioz : ${noms}</p>
    </main>
    <div class="actions"><button class="btn principal" id="ok">${fin ? 'Voir le résumé' : 'Séquence suivante'}</button></div>`;
  document.getElementById('ok').onclick = fin ? ecranResume : ecranDefense;
}

// ---------- Résumé du match ----------
function ecranResume() {
  const res = M.score[0] > M.score[1] ? 'Victoire' : M.score[0] < M.score[1] ? 'Défaite' : 'Match nul';
  const st = j => M.stats[j.id] || { buts: 0, tirs: 0, arrets: 0 };
  const tops = M.dom.joueurs.filter(j => st(j).buts > 0).sort((a, b) => st(b).buts - st(a).buts).slice(0, 4);
  const gb = auPoste(M.dom, 'GB');
  app().innerHTML = `${bandeauScore().replace(/<span class="temps">[^<]*<\/span>/, '<span class="temps">Terminé</span>')}
    <main class="ecran-m">
      <h2>${res}</h2>
      <p class="sous">Rioz ${M.score[0]} · ${M.score[1]} ${esc(M.ext.nom)}</p>
      <ul class="compo">${tops.map(j => `<li><b>${j.num}</b><span>${esc(j.nom)}</span><em>${st(j).buts} buts sur ${st(j).tirs} tirs</em></li>`).join('')}
        <li><b>${gb.num}</b><span>${esc(gb.nom)}</span><em>${st(gb).arrets} arrêts</em></li></ul>
      <p class="sous">Séquences : ${M.sequences.map(s => s.buts.join('-')).join(' · ')}</p>
    </main>
    <div class="actions"><button class="btn principal" id="ok">Rejouer</button><button class="btn lien" id="acc">Accueil</button></div>`;
  document.getElementById('ok').onclick = lancerMatch;
  document.getElementById('acc').onclick = afficherAccueil;
}
