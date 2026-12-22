// L'entraînement du mardi et du jeudi : le choix de la séance, ses mini-jeux, et les progrès.
// Chaque mini-jeu dure une vingtaine de secondes et renvoie un score de 0 à 1. On peut aussi faire la séance sans jouer (score moyen).

const ICONES_SEANCE = {
  tir: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/>', defense: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
  physique: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>', tactique: '<path d="M4 18c4-1 6-5 8-9M12 9l-3 0M12 9l1 3"/><circle cx="18" cy="6" r="2.5"/><path d="M4 6l3 3M7 6l-3 3"/>',
  contre: '<path d="M4 12h14M13 6l6 6-6 6"/>', gardien: '<path d="M7 21v-7L4 9l2-1 3 4V4a1.5 1.5 0 013 0v7V3a1.5 1.5 0 013 0v8V5a1.5 1.5 0 013 0v10c0 3-2 6-6 6z"/>',
  septm: '<path d="M7 5h10l-6 14"/>', recup: '<path d="M12 20s-7-4.5-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.5-7 10-7 10z"/>'
};
let MJ_AUTO = false; // les robots de test terminent les mini-jeux tout seuls
function ecranSeances() {
  const jour = JOURS[P.jour], deja = P.seances.filter(s => s.j === P.journee).map(s => s.theme);
  const fatigue = Math.round(P.joueurs.filter(j => !j.gb).reduce((s, j) => s + j.fatigue, 0) / 11);
  const plan = PLANS[P.plan.theme];
  coquille('semaine', `<p class="surtitre">${jour.nom.toUpperCase()} · ENTRAÎNEMENT</p><h2 class="titre-ecran">Quelle séance ?</h2>
    ${planHtml()}
    <p class="aide-compo">Fatigue moyenne de l’équipe : ${fatigue} %. Les joueurs progressent selon ton score au mini-jeu, jusqu’à leur potentiel.</p>
    <div class="choix-liste">${Object.entries(SEANCES).map(([k, s]) => `<button type="button" class="opt seance s-${k}" data-k="${k}"><svg class="ic-seance" viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONES_SEANCE[k]}</svg><b>${esc(s.nom)}</b><span>${esc(s.aide)}${deja.includes(k) ? '<i class="puce cout">déjà faite cette semaine</i>' : ''}${s.fatigue > 0 ? `<i class="puce">fatigue +${s.fatigue}</i>` : '<i class="puce gain">fatigue −25</i>'}</span></button>`).join('')}</div>`);
  document.querySelectorAll('.seance').forEach(b => { if (plan.seances.includes(b.dataset.k)) b.classList.add('du-plan'); b.onclick = () => lancerSeance(b.dataset.k); });
  lierPlan();
  guider('seances');
}
// Une séance propose un exercice parmi plusieurs : on peut en changer avant de commencer
function exerciceDuJour(s, decal) { const l = s.jeux || [s.jeu]; return l[(Math.max(0, P.journee) * 2 + P.jour + (decal || 0)) % l.length]; }
function miniJeu(id) {
  if (!id.startsWith('tf:')) return MINI_JEUX[id];
  const g = id.slice(3);
  return { titre: GENRES_TF[g].court, regle: INTRO_TF[g].join(' '), tf: g,
    jouer: (z, fin) => lancerTempsFort(g, { fin: r => fin(r ? 0.85 : 0.4), libelle: 'Terminer la séance', score: [0, 0], adv: 'ENT', minute: 1 }) };
}
function lancerSeance(k, decal) {
  const s = SEANCES[k];
  if (!s.jeu) return finSeance(k, 0.5);
  const idJeu = exerciceDuJour(s, decal), mj = miniJeu(idJeu), nb = (s.jeux || [s.jeu]).length;
  app().innerHTML = `<header class="bandeau"><span class="club">${esc(s.nom.toUpperCase())}</span><span class="saison">${esc(mj.titre)}</span></header><div class="liseré"></div>
    <main class="ecran-m mj"><h2 class="titre-ecran">${esc(mj.titre)}</h2><p class="texte">${esc(mj.regle)}</p><div class="mj-zone" id="mj-zone"></div></main>
    <div class="actions"><button class="btn principal" type="button" id="mj-go">Commencer</button>${nb > 1 ? '<button class="btn lien" type="button" id="mj-autre">Un autre exercice</button>' : ''}<button class="btn lien" type="button" id="mj-sans">Faire la séance sans jouer</button></div>`;
  mj.apercu && mj.apercu(document.getElementById('mj-zone'));
  setTimeout(() => guider('minijeu'), 0);
  document.getElementById('mj-sans').onclick = () => finSeance(k, 0.5);
  const autre = document.getElementById('mj-autre'); if (autre) autre.onclick = () => lancerSeance(k, (decal || 0) + 1);
  document.getElementById('mj-go').onclick = () => {
    document.querySelector('.actions').innerHTML = '<p class="mj-info" id="mj-info"></p>';
    let fini = false; const fin = sc => { if (!fini) { fini = true; finSeance(k, sc); } };
    if (MJ_AUTO) return setTimeout(() => fin(0.72), 250);
    mj.jouer(document.getElementById('mj-zone'), fin, txt => { const i = document.getElementById('mj-info'); if (i) i.textContent = txt; }, k);
  };
}
function finSeance(k, score) {
  const r = faireSeance(P, k, score); jourSuivant(P); sauver();
  const nomA = a => ({ att: 'ATT', def: 'DEF', phy: 'PHY' })[a] || (ATTR_GB[a] ? ATTR_GB[a].nom : a);
  coquille('semaine', `<p class="surtitre">SÉANCE ${esc(SEANCES[k].nom.toUpperCase())}</p>
    <h2 class="titre-ecran">${SEANCES[k].jeu ? `Score : ${Math.round(score * 100)} %` : 'Les jambes respirent'}</h2>
    <p class="texte">${score >= 0.75 ? 'Séance réussie, le groupe a bien bossé.' : score >= 0.45 ? 'Séance correcte.' : 'Séance difficile : peu de progrès, mais l’XP s’accumule quand même.'}</p>
    ${r.progres.length ? `<h3>Les progrès</h3>${r.progres.map(g => `<div class="talent${g.moi ? ' moi' : ''}"><b>${esc(g.nom)}</b><span>+${g.n} ${esc(nomA(g.attr))}</span></div>`).join('')}` : '<p class="texte">Pas de point gagné cette fois : les jauges d’XP se remplissent (Effectif, fiche d’un joueur).</p>'}`,
    '<button class="btn principal" type="button" id="suite">Continuer la semaine</button>');
  document.getElementById('suite').onclick = ecranSemaine;
  guider('seance-fin');
}

// ---------- Les mini-jeux ----------
const attendreMs = ms => new Promise(r => setTimeout(r, ms / TFX));
const GRILLE_BUT = (n, balle) => `<div class="but-mj g${n}"><i class="poteau gauche"></i><i class="poteau droit"></i><i class="transversale"></i>${Array.from({ length: n }, (_, i) => `<button type="button" class="case-but" data-i="${i}"></button>`).join('')}${balle ? '<i class="balle-mj" id="balle"></i>' : ''}</div>`;
const MINI_JEUX = {
  septcontresix: {
    titre: '7 contre 6', regle: 'Ton gardien est sorti, tu attaques à 7 contre 6 : un de tes joueurs est toujours libre. Touche-le avant que la défense ne glisse.',
    apercu: z => { z.innerHTML = '<div class="mj-terrain">' + Array.from({ length: 7 }, (_, i) => `<button type="button" class="mj-att" style="left:${8 + i * 14}%;top:${i % 2 ? 30 : 62}%">${i + 2}</button>`).join('') + '</div>'; },
    async jouer(z, fin, info) {
      let ok = 0;
      for (let r = 0; r < 8; r++) {
        info(`Attaque ${r + 1} sur 8 · ${ok} réussies`);
        const libre = Math.floor(Math.random() * 7), pos = Array.from({ length: 7 }, (_, i) => [8 + i * 13 + Math.random() * 4, 22 + Math.random() * 46]);
        z.innerHTML = '<div class="mj-terrain">' + pos.map(([x, y], i) => `<button type="button" class="mj-att" data-i="${i}" style="left:${x}%;top:${y}%">${i + 2}</button>${i === libre ? '' : `<i class="mj-def" style="left:${x + 3}%;top:${y - 9}%"></i>`}`).join('') + '</div>';
        const res = await new Promise(res => { const t = setTimeout(() => res(false), (2200 - r * 120) / TFX); z.querySelectorAll('.mj-att').forEach(b => b.onpointerdown = () => { clearTimeout(t); res(+b.dataset.i === libre); }); });
        if (res) ok++; z.querySelector(`[data-i="${libre}"]`).classList.add(res ? 'bon' : 'rate'); await attendreMs(320);
      }
      fin(ok / 8);
    }
  },
  relance: {
    titre: 'Relance longue', regle: 'Ton ailier file vers le but adverse : lâche la relance quand il entre dans la zone verte, ni trop tôt ni trop tard.',
    apercu: z => { z.innerHTML = '<div class="mj-couloir"><span class="vert" style="left:60%;width:20%"></span><i class="mj-ailier" style="left:10%"></i></div>'; },
    async jouer(z, fin, info) {
      let ok = 0;
      for (let r = 0; r < 8; r++) {
        info(`Relance ${r + 1} sur 8 · ${ok} réussies`);
        const debut = 0.5 + Math.random() * 0.25, larg = 0.2 - r * 0.012;
        z.innerHTML = `<div class="mj-couloir"><span class="vert" style="left:${debut * 100}%;width:${larg * 100}%"></span><i class="mj-ailier" id="ailier"></i></div><button type="button" class="btn principal" id="lacher">Relancer</button>`;
        const a = document.getElementById('ailier'), duree = (1800 - r * 90) / TFX, t0 = performance.now(); let fini = false;
        const x = () => Math.min(1, (performance.now() - t0) / duree);
        const boucle = () => { if (fini || !a.isConnected) return; a.style.left = (x() * 92) + '%'; requestAnimationFrame(boucle); }; boucle();
        const res = await new Promise(res => { const t = setTimeout(() => res(false), duree + 200); document.getElementById('lacher').onpointerdown = () => { clearTimeout(t); const v = x(); res(v >= debut && v <= debut + larg); }; });
        fini = true; if (res) ok++; z.querySelector('.mj-couloir').classList.add(res ? 'bon' : 'rate'); await attendreMs(300);
      }
      fin(ok / 8);
    }
  },
  montee: {
    titre: 'Montée de balle', regle: 'Les passes s’enchaînent en rythme : touche « Passe » à chaque fois que le ballon arrive dans le cercle.',
    apercu: z => { z.innerHTML = '<div class="mj-rythme"><i class="anneau"></i><i class="balle-r"></i></div>'; },
    async jouer(z, fin, info) {
      z.innerHTML = '<div class="mj-rythme"><i class="anneau"></i><i class="balle-r" id="br"></i></div><button type="button" class="btn principal" id="passe">Passe</button>';
      const br = document.getElementById('br'); let score = 0, n = 12;
      for (let r = 0; r < n; r++) {
        info(`Passe ${r + 1} sur ${n}`);
        const periode = (900 - r * 25) / TFX, t0 = performance.now(); let fini = false;
        const boucle = () => { if (fini || !br.isConnected) return; const u = Math.min(1, (performance.now() - t0) / periode); br.style.transform = `translate(-50%,-50%) scale(${2.4 - 1.4 * u})`; br.style.opacity = String(0.4 + 0.6 * u); requestAnimationFrame(boucle); }; boucle();
        const ecart = await new Promise(res => { const t = setTimeout(() => res(1), periode * 1.35); document.getElementById('passe').onpointerdown = () => { clearTimeout(t); res(Math.abs((performance.now() - t0) / periode - 1)); }; });
        fini = true; const pts = ecart < 0.12 ? 1 : ecart < 0.25 ? 0.6 : 0; score += pts;
        br.classList.add(pts ? 'bon' : 'rate'); await attendreMs(180); br.classList.remove('bon', 'rate');
      }
      fin(score / n);
    }
  },
  lucarnes: {
    titre: 'Viser les lucarnes', regle: 'Un ballon s’allume dans le but : touche-le avant qu’il ne s’éteigne. De plus en plus vite.',
    apercu: z => { z.innerHTML = GRILLE_BUT(6); },
    async jouer(z, fin, info) {
      z.innerHTML = GRILLE_BUT(6); let ok = 0; const cases = [...z.querySelectorAll('.case-but')];
      for (let r = 0; r < 10; r++) {
        info(`Tir ${r + 1} sur 10 · ${ok} réussis`);
        const cible = Math.floor(Math.random() * 6), duree = 1000 - r * 50;
        const res = await new Promise(res => {
          cases[cible].classList.add('cible'); const t = setTimeout(() => res(false), duree / TFX);
          cases.forEach((c, i) => c.onpointerdown = () => { clearTimeout(t); res(i === cible); });
        });
        cases.forEach(c => { c.onpointerdown = null; c.classList.remove('cible'); });
        cases[cible].classList.add(res ? 'bon' : 'rate'); if (res) ok++;
        await attendreMs(280); cases[cible].classList.remove('bon', 'rate');
      }
      fin(ok / 10);
    }
  },
  reflexes: {
    titre: 'Réflexes', regle: 'Le ballon part vers un coin du but : touche le bon coin avant qu’il n’arrive.',
    apercu: z => { z.innerHTML = GRILLE_BUT(4); },
    async jouer(z, fin, info) {
      z.innerHTML = GRILLE_BUT(4, true); let ok = 0; const cases = [...z.querySelectorAll('.case-but')], balle = document.getElementById('balle');
      for (let r = 0; r < 10; r++) {
        info(`Ballon ${r + 1} sur 10 · ${ok} arrêts`);
        const coin = Math.floor(Math.random() * 4), duree = 760 - r * 35, x = coin % 2 ? 75 : 25, y = coin < 2 ? 27 : 73;
        balle.style.transition = 'none'; balle.style.left = '50%'; balle.style.top = '50%'; balle.style.transform = 'translate(-50%,-50%) scale(0.4)'; balle.style.opacity = '1';
        await attendreMs(250 + Math.random() * 300);
        const res = await new Promise(res => {
          requestAnimationFrame(() => { balle.style.transition = `left ${duree / TFX}ms linear, top ${duree / TFX}ms linear, transform ${duree / TFX}ms linear`; balle.style.left = x + '%'; balle.style.top = y + '%'; balle.style.transform = 'translate(-50%,-50%) scale(1.3)'; });
          const t = setTimeout(() => res(false), duree / TFX);
          cases.forEach((c, i) => c.onpointerdown = () => { clearTimeout(t); res(i === coin); });
        });
        cases.forEach(c => c.onpointerdown = null);
        cases[coin].classList.add(res ? 'bon' : 'rate'); balle.style.opacity = '0'; if (res) ok++;
        await attendreMs(350); cases[coin].classList.remove('bon', 'rate');
      }
      fin(ok / 10);
    }
  },
  lecture7m: {
    titre: 'Lire le tireur', regle: 'Le tireur montre son coin d’un geste bref, parfois une feinte puis le vrai geste. Choisis le coin où il tire.',
    apercu: z => { z.innerHTML = '<div class="tireur"><i class="fleche"></i></div>' + GRILLE_BUT(4); },
    async jouer(z, fin, info) {
      z.innerHTML = '<div class="tireur" id="tireur"><i class="fleche" id="fleche"></i></div>' + GRILLE_BUT(4); let ok = 0;
      const cases = [...z.querySelectorAll('.case-but')], fl = document.getElementById('fleche'), angle = c => [-135, -45, 135, 45][c];
      const montrer = async (c, ms) => { fl.style.transform = `rotate(${angle(c)}deg)`; fl.classList.add('on'); await attendreMs(ms); fl.classList.remove('on'); };
      for (let r = 0; r < 8; r++) {
        info(`Jet de 7 m ${r + 1} sur 8 · ${ok} arrêts`);
        const coin = Math.floor(Math.random() * 4), feinte = Math.random() < 0.3, vue = 460 - r * 30;
        await attendreMs(500);
        if (feinte) { await montrer((coin + 1 + Math.floor(Math.random() * 3)) % 4, vue * 0.8); await attendreMs(120); }
        await montrer(coin, vue);
        const res = await new Promise(res => { const t = setTimeout(() => res(false), 1800 / TFX); cases.forEach((c, i) => c.onpointerdown = () => { clearTimeout(t); res(i === coin); }); });
        cases.forEach(c => c.onpointerdown = null);
        cases[coin].classList.add(res ? 'bon' : 'rate'); if (res) ok++;
        await attendreMs(400); cases[coin].classList.remove('bon', 'rate');
      }
      fin(ok / 8);
    }
  },
  navettes: {
    titre: 'Navettes', regle: 'Le curseur fait des allers-retours : touche « Relance » quand il est dans la zone verte. Elle rétrécit.',
    apercu: z => { z.innerHTML = '<div class="tf-saut"><span class="vert" style="left:35%;width:30%"></span><i style="left:10%"></i></div>'; },
    async jouer(z, fin, info) {
      let ok = 0;
      for (let r = 0; r < 10; r++) {
        info(`Navette ${r + 1} sur 10 · ${ok} réussies`);
        const larg = 0.3 - r * 0.018, debut = 0.1 + Math.random() * (0.8 - larg);
        z.innerHTML = `<div class="tf-saut"><span class="vert" style="left:${debut * 100}%;width:${larg * 100}%"></span><i id="curseur"></i></div><button type="button" class="btn principal" id="relance">Relance</button>`;
        const cur = document.getElementById('curseur'), t0 = performance.now(), periode = (1300 - r * 40) / TFX; let fini = false;
        const pos = () => { const u = ((performance.now() - t0) % periode) / periode; return u < 0.5 ? u * 2 : 2 - u * 2; };
        const boucle = () => { if (fini || !cur.isConnected) return; cur.style.left = (pos() * 100) + '%'; requestAnimationFrame(boucle); }; boucle();
        const res = await new Promise(res => { const t = setTimeout(() => res(false), 3500 / TFX); document.getElementById('relance').onpointerdown = () => { clearTimeout(t); const x = pos(); res(x >= debut && x <= debut + larg); }; });
        fini = true; if (res) ok++;
        z.querySelector('.tf-saut').classList.add(res ? 'bon' : 'rate'); await attendreMs(300);
      }
      fin(ok / 10);
    }
  },
  glissements: {
    titre: 'Glissements défensifs', regle: 'L’attaquant change de couloir : glisse ton défenseur dans le même couloir avant son tir.',
    apercu: z => { z.innerHTML = '<div class="couloirs">' + Array.from({ length: 5 }, (_, i) => `<button type="button" class="couloir"><i class="${i === 2 ? 'att' : ''}"></i><i class="${i === 1 ? 'def' : ''}"></i></button>`).join('') + '</div>'; },
    async jouer(z, fin, info) {
      let ok = 0, att = 2, def = 2;
      const dessine = () => { z.innerHTML = '<div class="couloirs">' + Array.from({ length: 5 }, (_, i) => `<button type="button" class="couloir" data-i="${i}"><i class="${i === att ? 'att' : ''}"></i><i class="${i === def ? 'def' : ''}"></i></button>`).join('') + '</div>'; z.querySelectorAll('.couloir').forEach(b => b.onpointerdown = () => { def = +b.dataset.i; dessine(); }); };
      for (let r = 0; r < 10; r++) {
        info(`Attaque ${r + 1} sur 10 · ${ok} tirs empêchés`);
        let n; do n = Math.floor(Math.random() * 5); while (n === att); att = n; dessine();
        await attendreMs(1050 - r * 45);
        const bon = def === att; z.querySelector('.couloirs').classList.add(bon ? 'bon' : 'rate'); if (bon) { ok++; }
        await attendreMs(350);
      }
      fin(ok / 10);
    }
  },
  enchainements: {
    titre: 'Enchaînements', regle: 'Retiens l’enchaînement montré, puis rejoue-le dans l’ordre. Il s’allonge à chaque fois.',
    apercu: z => { z.innerHTML = '<div class="pads">' + ['Passe', 'Croisé', 'Écran', 'Tir'].map((n, i) => `<button type="button" class="pad p${i}">${n}</button>`).join('') + '</div>'; },
    async jouer(z, fin, info) {
      z.innerHTML = '<div class="pads">' + ['Passe', 'Croisé', 'Écran', 'Tir'].map((n, i) => `<button type="button" class="pad p${i}" data-i="${i}">${n}</button>`).join('') + '</div>';
      const pads = [...z.querySelectorAll('.pad')]; let ok = 0;
      for (const long of [3, 4, 5, 6]) {
        const seq = Array.from({ length: long }, () => Math.floor(Math.random() * 4));
        info(`Regarde bien : ${long} actions`); await attendreMs(600);
        for (const i of seq) { pads[i].classList.add('on'); await attendreMs(480); pads[i].classList.remove('on'); await attendreMs(170); }
        info('À toi');
        const res = await new Promise(res => {
          let k = 0; const t = setTimeout(() => res(false), (2500 + long * 900) / TFX);
          pads.forEach(p => p.onpointerdown = () => { const i = +p.dataset.i; p.classList.add('on'); setTimeout(() => p.classList.remove('on'), 150); if (i !== seq[k]) { clearTimeout(t); return res(false); } if (++k === seq.length) { clearTimeout(t); res(true); } });
        });
        pads.forEach(p => p.onpointerdown = null);
        if (res) ok++;
        info(res ? 'Bien joué !' : 'Raté'); await attendreMs(600);
      }
      fin(ok / 4);
    }
  },
  contre: {
    titre: 'Contre-attaque', regle: 'Tu es l’ailier : attrape la relance, lis la sortie du gardien, conclus. En vue subjective.',
    apercu: z => { z.innerHTML = '<p class="texte">La séance se joue comme le temps fort du match.</p>'; },
    jouer(z, fin) {
      const ailier = joueurParId(P, P.compo.titulaires.AG) || P.joueurs[0];
      lancerContreAttaque({ score: [0, 0], adv: 'ENTR.', minute: 1, relanceur: 'Cognard', ailier: { nom: ailier.nom, note: ailier.att, cote: -1 }, libelle: 'Voir la séance', fin: reussi => fin(reussi ? 0.85 : 0.35) });
    }
  }
};
