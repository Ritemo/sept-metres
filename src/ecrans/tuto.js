// Le tutoriel : Gérard, le président du club, t'accompagne pas à pas pendant la présaison et les premières journées.
// Chaque étape éclaire un endroit de l'écran ; « touche ici » ne laisse passer que ce toucher-là.
// Les fonctions s'ouvrent au fil du parcours (effectif, club, Moi, tactique, installations, classement, sponsors).

const OUVERTURES = ['effectif', 'club', 'moi', 'tactique', 'installations', 'classement', 'sponsors'];
// Une fonction est-elle ouverte ? Toujours, hors tutoriel (ancienne partie, tutoriel passé ou fini)
const ouvert = k => !P || !P.tuto || P.tuto.passe || P.tuto.fini || !!(P.debloque && P.debloque[k]);
const phase = (j, jour) => p => p.journee === j && (jour == null || p.jour === jour);
// Une étape est périmée quand la partie est déjà plus loin (match simulé, écran sauté) : elle ne bloque pas la suite
const perimee = (e, p) => e.pj && (p.journee > e.pj[0] || (p.journee === e.pj[0] && e.pj[1] != null && p.jour > e.pj[1]));

const TUTO = [
  // Présaison, semaine 1 : lundi
  { id: 'bienvenue', ecran: 'semaine', pj: [-1, 0], texte: 'Bienvenue au Pays Riolais HB, coach ! Je suis Gérard, le président. Tu es entraîneur-joueur, et tu gardes nos buts. Avant le championnat, deux semaines de présaison : je te montre tout, pas à pas.' },
  { id: 'jours', ecran: 'semaine', pj: [-1, 0], cible: '.jours', texte: 'Ta semaine : lundi le club, mardi et jeudi l’entraînement, vendredi la compo, samedi le match, dimanche le bilan. Le jour en orange, c’est aujourd’hui.' },
  { id: 'salle', ecran: 'semaine', pj: [-1, 0], cible: '#salle-mini', texte: 'Notre salle. Pour l’instant : deux rangées de bancs, pas de buvette, pas un sponsor. Tout est à construire, et c’est toi qui décides.' },
  { id: 'affiche', ecran: 'semaine', pj: [-1, 0], cible: '.affiche-match', texte: 'Le prochain match. Cette semaine, un amical contre Pontarlier, un club du milieu de tableau : il ne compte pas, mais ce ne sera pas une promenade.' },
  { id: 'nav-club', ecran: 'semaine', pj: [-1, 0], cible: '[data-nav="club"]', tap: true, debloque: 'club', texte: 'Allons voir le club. Touche « Club ».' },
  { id: 'club-chiffres', ecran: 'club', pj: [-1, 0], cible: '.club-chiffres', texte: 'Le budget, les spectateurs, les licenciés. Chaque lundi, je te fais le point des comptes : ce qui est rentré, ce qui est sorti.' },
  { id: 'club-bureau', ecran: 'club', pj: [-1, 0], cible: '.carte.bureau', texte: 'Le bureau, c’est nous. On te fixe un objectif pour la saison. Si les résultats et les comptes suivent, on te fait confiance.' },
  { id: 'club-inst', ecran: 'club', pj: [-1, 0], cible: '.inst', texte: 'Les installations : tribune, buvette, vestiaires… Chacune change quelque chose en jeu. On commencera la semaine prochaine, avec la recette du premier match.' },
  { id: 'nav-effectif', ecran: 'club', pj: [-1, 0], cible: '[data-nav="effectif"]', tap: true, debloque: 'effectif', texte: 'Maintenant, ton groupe. Touche « Effectif ».' },
  { id: 'eff-liste', ecran: 'effectif', pj: [-1, 0], cible: '.eff.titulaire', texte: 'Tes 10 joueurs de champ et tes 2 gardiens. La pastille, c’est la note globale. Le trait orange : les titulaires. Le badge : la forme du moment.' },
  { id: 'eff-fiche', ecran: 'effectif', pj: [-1, 0], cible: '.eff[data-id="r2"]', tap: true, texte: 'Touche un joueur pour ouvrir sa fiche.' },
  { id: 'fiche', ecran: 'fiche', pj: [-1, 0], cible: '.fiche .attr', texte: 'Attaque, défense, physique. Le petit trait noir, c’est son potentiel : il ne pourra pas aller au-delà. L’entraînement et les matchs remplissent sa jauge d’XP : à 100 %, il gagne un point.' },
  { id: 'fiche-fermer', ecran: 'fiche', pj: [-1, 0], cible: '#fermer', tap: true, texte: 'Ferme la fiche.' },
  { id: 'eff-retour', ecran: 'effectif', pj: [-1, 0], cible: '[data-nav="semaine"]', tap: true, texte: 'Retour à la semaine.' },
  { id: 'lundi-fin', ecran: 'semaine', pj: [-1, 0], cible: '#cta', tap: true, texte: 'C’est tout pour lundi. Passe à mardi.' },
  // Mardi : la première séance
  { id: 'mardi', ecran: 'semaine', pj: [-1, 1], cible: '#cta', tap: true, texte: 'Mardi, entraînement. Allons choisir la séance.' },
  { id: 'seances', ecran: 'seances', pj: [-1, 1], cible: '.choix-liste', texte: 'Chaque séance fait progresser une qualité, et fatigue un peu les joueurs. La récupération, elle, enlève de la fatigue.' },
  { id: 'seance-tir', ecran: 'seances', pj: [-1, 1], cible: '.seance[data-k="tir"]', tap: true, texte: 'Commençons par les tirs.' },
  { id: 'mj', ecran: 'minijeu', pj: [-1, 1], cible: '#mj-go', tap: true, texte: 'Chaque séance a son mini-jeu : mieux tu joues, plus tes joueurs progressent. Tu peux aussi faire la séance sans jouer, avec des progrès moyens. À toi !' },
  { id: 'mj-fin', ecran: 'seance-fin', pj: [-1, 1], cible: '#suite', tap: true, texte: 'Voilà les progrès de la séance. Continue la semaine.' },
  // Jeudi : la séance des gardiens
  { id: 'jeudi', ecran: 'semaine', pj: [-1, 2], cible: '#cta', tap: true, texte: 'Jeudi : à ton tour de t’entraîner.' },
  { id: 'seance-gb', ecran: 'seances', pj: [-1, 2], cible: '.seance[data-k="gardien"]', tap: true, texte: 'Les séances de gardiens, c’est pour toi : réflexes et placement, plus de l’XP pour ton niveau.' },
  // Vendredi : Moi, puis la compo
  { id: 'nav-moi', ecran: 'semaine', pj: [-1, 3], cible: '[data-nav="moi"]', tap: true, debloque: 'moi', texte: 'Avant la compo, regarde où tu en es. Touche « Moi ».' },
  { id: 'moi-radar', ecran: 'moi', pj: [-1, 3], cible: '.radar-carte', texte: 'Ton profil de gardien, sur six qualités. Ta note de gardien en dépend.' },
  { id: 'moi-xp', ecran: 'moi', pj: [-1, 3], cible: '.barre-xp.grande', texte: 'Les matchs et les séances de gardiens te donnent de l’XP. À chaque niveau : 3 points à répartir, et souvent un talent à choisir.' },
  { id: 'moi-retour', ecran: 'moi', pj: [-1, 3], cible: '[data-nav="semaine"]', tap: true, texte: 'Retour à la semaine.' },
  { id: 'vendredi', ecran: 'semaine', pj: [-1, 3], cible: '#cta', tap: true, texte: 'Vendredi : la composition du match.' },
  { id: 'prepa-att', ecran: 'prepa', pj: [-1, 3], cible: '.demi-terrain', texte: 'Ton équipe en attaque, face à leur but : ailiers dans les coins, arrières à 9 m, demi-centre au milieu, pivot collé à leur défense.' },
  { id: 'prepa-def', ecran: 'prepa', pj: [-1, 3], cible: '#vue-def', tap: true, debloque: 'tactique', texte: 'Touche « En défense » pour voir ton placement devant ton but.' },
  { id: 'prepa-def2', ecran: 'prepa', pj: [-1, 3], cible: '.demi-terrain', texte: 'En défense, tes joueurs se placent selon ton système. En 6-0, tout le monde sur la ligne des 6 m.' },
  { id: 'prepa-sys', ecran: 'prepa', pj: [-1, 3], cible: '#pr-def', texte: 'Ton système : 6-0, 5-1, 3-2-1 ou 4-2. Chacun ferme certaines zones et en laisse d’autres. Pendant le match, le staff te dira lesquelles.' },
  { id: 'prepa-pion', ecran: 'prepa', pj: [-1, 3], cible: '.pion[data-poste="DC"]', tap: true, texte: 'Touche un joueur pour le remplacer.' },
  { id: 'choixposte', ecran: 'choixposte', pj: [-1, 3], cible: '.fiche .choix-liste', texte: 'Tout le monde peut jouer partout. Hors de son poste, un joueur perd des points : peu pour un arrière au centre, beaucoup pour un pivot.' },
  { id: 'choixposte-fermer', ecran: 'choixposte', pj: [-1, 3], cible: '#fermer', tap: true, texte: 'On garde cette compo : ferme la liste.' },
  { id: 'prepa-valider', ecran: 'prepa', pj: [-1, 3], cible: '#valider', tap: true, texte: 'Valide ta compo.' },
  // Samedi : le premier match, expliqué
  { id: 'samedi', ecran: 'semaine', pj: [-1, 4], cible: '#cta', tap: true, texte: 'Samedi, le match ! Plus tard, tu pourras aussi le simuler sans le jouer. Aujourd’hui, on le joue.' },
  { id: 'm-tableau', ecran: 'match', pj: [-1, 4], cible: '.led', texte: 'Le tableau d’affichage : le score et le chrono.' },
  { id: 'm-dyn', ecran: 'match', pj: [-1, 4], cible: '.dyn', texte: 'La dynamique : l’équipe qui a le vent en poupe. Elle pèse sur la réussite au tir.' },
  { id: 'm-fil', ecran: 'match', pj: [-1, 4], cible: '#fil-zone', texte: 'Le fil du match : les actions qui comptent, avec le score à chaque ligne. Rioz en orange, l’adversaire en gris.' },
  { id: 'm-cmd', ecran: 'match', pj: [-1, 4], cible: '.commandes', texte: 'Pause, vitesse, et l’onglet Joueurs : buts, énergie et exclusions de chacun.' },
  { id: 'm-banc', ecran: 'match', pj: [-1, 4], cible: '#banc', texte: 'Ton banc : temps morts (3 par match), changements, défense et consigne d’attaque. Tu peux t’en servir à tout moment.' },
  { id: 'm-go', ecran: 'match', pj: [-1, 4], texte: 'Toutes les 10 minutes, le staff fait le point et le match s’arrête : c’est là que tu t’adaptes. Allez, coup d’envoi !' },
  { id: 'bilan', ecran: 'bilan', pj: [-1, 5], cible: '.gz-notes', texte: 'Le lendemain, la gazette : les notes des joueurs, ton XP, et la caisse du club.' },
  { id: 'bilan-suite', ecran: 'bilan', pj: [-1, 5], cible: '#suite', tap: true, texte: 'En route pour la deuxième semaine.' },
  // Présaison, semaine 2 : la première construction
  { id: 's2', ecran: 'semaine', pj: [0, 0], cible: '#salle-mini', texte: 'Deuxième semaine. Avec la recette du premier match, on peut construire quelque chose.' },
  { id: 's2-club', ecran: 'semaine', pj: [0, 0], cible: '[data-nav="club"]', tap: true, debloque: 'installations', texte: 'Allons au club.' },
  { id: 'club-buvette', ecran: 'club', pj: [0, 0], cible: '[data-ameliorer="buvette"]', tap: true, texte: 'Une buvette tenue par les bénévoles : 300 €. Chaque spectateur y dépensera un peu. C’est souvent le premier investissement d’un club.' },
  { id: 'club-salle', ecran: 'club', pj: [0, 0], cible: '.salle-cadre', texte: 'Regarde la salle : la buvette est là. Chaque amélioration se voit et a un effet en jeu. Les suivantes, c’est toi qui choisis.' },
  { id: 's2-retour', ecran: 'club', pj: [0, 0], cible: '[data-nav="semaine"]', tap: true, texte: 'Le reste de la semaine, je te laisse faire : entraînements, compo et match. Je reste dans le coin.' },
  // Le championnat commence
  { id: 'j1', ecran: 'semaine', pj: [1, 0], cible: '[data-nav="classement"]', tap: true, debloque: 'classement', texte: 'La présaison est finie : place au championnat ! Touche « Classement ».' },
  { id: 'classement', ecran: 'classement', pj: [1, 0], cible: '.tab-cl', texte: 'La poule : 12 clubs, 22 journées. Victoire 3 points, nul 2, défaite 1. Le premier monte en Excellence, le deuxième joue un barrage pour y aller aussi.' },
  { id: 'cl-retour', ecran: 'classement', pj: [1, 0], cible: '[data-nav="semaine"]', tap: true, texte: 'Retour à la semaine. Bonne J1, coach !' },
  { id: 'j2', ecran: 'semaine', pj: [2, 0], cible: '[data-nav="club"]', tap: true, debloque: 'sponsors', texte: 'Des sponsors s’intéressent à nous ! Va au club.' },
  { id: 'club-sponsors', ecran: 'club', pj: [2, 0], cible: '[data-v="partenaires"]', tap: true, texte: 'Touche « Sponsors et staff ».' },
  { id: 'offres', ecran: 'club', pj: [2, 0], cible: '[data-signer]', texte: 'Chaque sponsor paie chaque semaine. Certains posent une condition. Quatre banderoles au plus dans la salle : choisis bien.' },
  { id: 'staff', ecran: 'club', pj: [2, 0], cible: '[data-embauche]', texte: 'Le staff : adjoint, kiné, préparateur, analyste vidéo. Ils coûtent chaque semaine, mais ils changent beaucoup de choses.' },
  { id: 'finances', ecran: 'club', pj: [2, 0], cible: '[data-v="finances"]', tap: true, texte: 'Dernier onglet : les finances.' },
  { id: 'billetterie', ecran: 'club', pj: [2, 0], cible: '.choix-liste', texte: 'Le prix des places : un petit prix remplit la salle, un prix fort rapporte plus par spectateur. Une salle pleine pousse l’équipe.' },
  { id: 'fin', ecran: 'club', pj: [2, 0], texte: 'Tu as toutes les clés, coach. À partir de maintenant, je te laisse faire. Je repasserai quand il se passera quelque chose de nouveau.', fin: true },
  // Au moment où ça arrive, une seule fois
  { id: 'e-staff', libre: true, ecran: 'staff', cible: '#carte-staff', texte: 'Le point du staff, toutes les 10 minutes. Le score de la période, où ils marquent, leur nouveau plan. Change ta défense ou ta consigne, fais souffler un joueur fatigué, puis « Reprendre ».' },
  { id: 'e-conseil', libre: true, ecran: 'staff', apres: 'e-staff', quand: () => !!(M.d && M.d.pastilles) && !!document.querySelector('#cc-def:not(.clair), #cc-cons:not(.clair)'), cible: '#cc-def:not(.clair), #cc-cons:not(.clair)', texte: 'Là, le staff te prévient : ton système laisse faire leur jeu. Le bouton en bleu t’emmène au bon réglage. Choisis une option marquée en vert.' },
  { id: 'e-defense', libre: true, ecran: 'fiche-defense', apres: 'e-staff', quand: () => !!document.querySelector('#fiche-banc .puce'), cible: '#fiche-banc .choix-liste', texte: 'En vert, les systèmes qui ferment leur jeu. En rouge, ceux qui les laissent faire. À toi de choisir.' },
  { id: 'e-situation', libre: true, ecran: 'situation', cible: '.sit-opts', texte: 'Une décision de coach ! Chaque choix a un gain, en vert, et un coût, en rouge. Pas de bonne réponse toute faite.' },
  { id: 'e-tf', libre: true, ecran: 'tf', cible: '.alerte-tf', texte: 'Un temps fort : c’est toi qui joues l’action. Touche « Jouer », ou laisse filer.' },
  { id: 'e-mitemps', libre: true, ecran: 'mitemps', cible: '#mi-temps .fiche', texte: 'La mi-temps : le point sur les tirs et tes arrêts. Le staff te glisse aussi où les attaquer.' },
  { id: 'e-points', libre: true, ecran: 'moi', quand: p => p.moi.points > 0, cible: '.plus', texte: 'Tu as des points à répartir : touche « + » sur une qualité.' },
  { id: 'e-talent', libre: true, ecran: 'moi', quand: p => !!p.moi.talentAChoisir, cible: '.talent-choix', texte: 'Un talent à choisir ! Deux possibilités, un seul choix : il te suivra toute la carrière.' }
];

let ECRAN_PRINCIPAL = null;
function nouveauTuto() { return { faits: {}, passe: false, fini: false }; }
function prochaineEtape(ecran) {
  const f = P.tuto.faits;
  const libre = TUTO.find(e => e.libre && !f[e.id] && e.ecran === ecran && (!e.apres || f[e.apres]) && (!e.quand || e.quand(P)) && (!e.cible || document.querySelector(e.cible)));
  if (libre) return libre;
  if (P.tuto.fini) return null;
  for (const e of TUTO) {
    if (e.libre || f[e.id]) continue;
    if (perimee(e, P)) { f[e.id] = true; continue; } // la partie est déjà plus loin : on n'y revient pas
    if (e.ecran !== ecran || (e.pj && (P.journee !== e.pj[0] || (e.pj[1] != null && P.jour !== e.pj[1])))) return null;
    if (e.cible && !document.querySelector(e.cible)) { f[e.id] = true; continue; } // rien à montrer ici : on passe
    return e;
  }
  return null;
}
// Appelé à la fin de chaque écran : montre l'étape suivante si elle concerne cet écran
function guider(ecran, principal) {
  if (!P || !P.tuto || P.tuto.passe) return;
  if (principal !== false) ECRAN_PRINCIPAL = ecran;
  if (document.getElementById('tuto')) return;
  const e = prochaineEtape(ecran);
  if (!e) { M.tutoPause = false; return; }
  // une fiche ou un écran qui glisse : on attend la fin de son animation avant de mesurer l'endroit à éclairer
  setTimeout(() => montrerEtape(e, ecran), ['fiche', 'choixposte', 'fiche-defense', 'situation', 'mitemps', 'staff', 'tf'].includes(ecran) ? 360 : 40);
}
function terminerEtape(e) {
  P.tuto.faits[e.id] = true;
  for (const k of [].concat(e.debloque || [])) (P.debloque || (P.debloque = {}))[k] = true;
  if (e.fin) { P.tuto.fini = true; for (const k of OUVERTURES) P.debloque[k] = true; }
  sauver();
}
function montrerEtape(e, ecran) {
  if (document.getElementById('tuto')) return;
  const cible = e.cible ? document.querySelector(e.cible) : null;
  if (e.cible && !cible) { terminerEtape(e); return guider(ecran, false); }
  if (ecran === 'match' || ecran === 'staff' || ecran === 'situation' || ecran === 'tf' || ecran === 'mitemps' || ecran === 'fiche-defense') M.tutoPause = true;
  if (cible) cible.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  const b0 = cible ? cible.getBoundingClientRect() : null, marge = 6;
  // l'endroit éclairé reste dans l'écran, même si l'élément déborde
  const r = b0 ? { left: Math.max(4 + marge, b0.left), top: Math.max(4 + marge, b0.top), right: Math.min(innerWidth - 4 - marge, b0.right), bottom: Math.min(innerHeight - 4 - marge, b0.bottom) } : null;
  if (r) { r.width = r.right - r.left; r.height = r.bottom - r.top; }
  const z = document.createElement('div'); z.id = 'tuto'; z.setAttribute('role', 'dialog'); z.setAttribute('aria-label', 'Tutoriel');
  const enBas = !r || r.top + r.height / 2 < innerHeight * 0.5;
  z.innerHTML = `<div class="tuto-voile${r ? '' : ' plein'}"></div>${r ? `<div class="tuto-trou" style="left:${r.left - marge}px;top:${r.top - marge}px;width:${r.width + 2 * marge}px;height:${r.height + 2 * marge}px"></div>` : ''}
    <div class="tuto-bulle ${enBas ? 'bas' : 'haut'}"><div class="tuto-qui"><b>G</b><span>Gérard, le président</span></div><p>${esc(e.texte)}</p>
      <div class="tuto-actions">${e.tap ? '<span class="tuto-indice">Touche l’endroit éclairé</span>' : '<button type="button" class="chip" id="tuto-ok">Compris</button>'}<button type="button" class="btn lien petit" id="tuto-passer">Passer le tutoriel</button></div></div>`;
  document.body.appendChild(z);
  const fermer = () => z.remove();
  const suite = () => setTimeout(() => { if (!document.getElementById('tuto')) guider(ecran, false); setTimeout(() => { if (!document.getElementById('tuto')) guider(ECRAN_PRINCIPAL, false); }, 80); }, 40);
  document.getElementById('tuto-passer').onclick = () => { P.tuto.passe = true; for (const k of OUVERTURES) (P.debloque || (P.debloque = {}))[k] = true; sauver(); fermer(); M.tutoPause = false; };
  const ok = document.getElementById('tuto-ok');
  if (ok) ok.onclick = () => { terminerEtape(e); fermer(); suite(); };
  if (e.tap) z.querySelector('.tuto-voile').onclick = ev => {
    if (!r) return;
    const dedans = ev.clientX >= r.left - marge && ev.clientX <= r.right + marge && ev.clientY >= r.top - marge && ev.clientY <= r.bottom + marge;
    if (!dedans) return;
    terminerEtape(e); fermer();
    if (e.ecran === 'match' || !['staff', 'situation', 'tf', 'mitemps'].includes(ecran)) M.tutoPause = false;
    cible.disabled = false; cible.click(); suite(); // la fonction vient d'être ouverte : le bouton ne doit plus être grisé
  };
}
