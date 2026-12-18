// Situations de décision en cours de match : le contexte du match les déclenche, chaque option a un gain et un coût.
// quand(m) renvoie le contexte de la situation, ou null si elle ne se présente pas.
// Les textes peuvent dépendre du contexte : fonction (m, ctx) => texte.

const tx = (v, m, c) => typeof v === 'function' ? v(m, c) : v;
const meilleurButeur = (m, i) => {
  const eq = i === 0 ? m.dom : m.ext; let best = null;
  for (const j of eq.joueurs) { const s = m.stats[j.id]; if (s && j.poste !== 'GB' && (!best || s.buts > m.stats[best.id].buts)) best = j; }
  return best;
};
const ARRIERES = ['ARG', 'ARD', 'DC'];

const SITUATIONS = [
  {
    id: 'tireur_chaud',
    quand(m) { const j = meilleurButeur(m, 1); return j && m.t > 900 && m.stats[j.id].buts >= 5 ? { j: j.id } : null; },
    badge: (m, c) => m.parId[c.j].num,
    titre: (m, c) => `Leur n°${m.parId[c.j].num} en est à ${m.stats[c.j].buts} buts`,
    texte: (m, c) => `${m.parId[c.j].nom} fait mal à ta défense ${SYSTEMES[m.choix[0].systeme].nom}. ${auPoste(m.dom, 'DC').nom}, ton demi-centre, te lance un regard depuis le terrain.`,
    options: [
      { titre: 'Défense stricte sur lui', desc: (m, c) => `${auPoste(m.dom, 'ARD').nom} le suit partout. Leur pivot respirera.`, gains: (m, c) => [`n°${m.parId[c.j].num} éteint`], couts: ['pivot libre'],
        effet(m, c) { ajouterEffet(m, { att: 1, joueur: c.j, tir: -0.22 }, 900); ajouterEffet(m, { att: 1, tir: 0.025 }, 900); return `Défense stricte sur ${m.parId[c.j].nom}`; } },
      { titre: 'Passer en 4-2', desc: 'Deux avancés sur leurs arrières, le centre s’ouvre.', gains: (m, c) => [ARRIERES.includes(m.parId[c.j].poste) ? 'arrières gênés' : 'tirs de loin coupés'], couts: ['fatigue +'],
        effet(m, c) { m.choix[0].systeme = '4-2'; if (ARRIERES.includes(m.parId[c.j].poste)) ajouterEffet(m, { att: 1, joueur: c.j, tir: -0.12 }, 900); ajouterEffet(m, { eq: 0, fatigue: 1.25 }, 600); return 'Rioz passe en 4-2'; } },
      { titre: 'Faire confiance', desc: (m) => `Tu gardes ta ${SYSTEMES[m.choix[0].systeme].nom} et tu remontes le moral de ${auPoste(m.dom, 'DC').nom}.`, gains: ['moral +'], couts: ['risque'],
        effet(m, c) { m.dyn = Math.min(100, m.dyn + 12); ajouterEffet(m, { att: 1, joueur: c.j, tir: 0.04 }, 600); return 'Tu fais confiance à ta défense'; } }
    ]
  },
  {
    id: 'notre_chaud',
    quand(m) { const j = meilleurButeur(m, 0); if (!j || m.t < 900) return null; const s = m.stats[j.id]; return s.buts >= 4 && s.buts / s.tirs >= 0.7 ? { j: j.id } : null; },
    badge: (m, c) => m.parId[c.j].num,
    titre: (m, c) => `${m.parId[c.j].nom} est en feu`,
    texte: (m, c) => { const s = m.stats[c.j]; return `${s.buts} buts sur ${s.tirs} tirs. Il réclame le ballon à chaque attaque, et leur défense commence à le repérer.`; },
    options: [
      { titre: 'Le servir à fond', desc: 'Toutes les attaques passent par lui.', gains: ['plus de tirs pour lui'], couts: ['jeu prévisible'],
        effet(m, c) { ajouterEffet(m, { att: 0, servir: c.j, part: 0.4 }, 600); ajouterEffet(m, { att: 0, pertes: 0.02 }, 600); return `Tous les ballons pour ${m.parId[c.j].nom}`; } },
      { titre: 'Continuer à varier', desc: 'Il reste une option parmi d’autres.', gains: ['équilibre'], couts: [],
        effet(m) { ajouterEffet(m, { att: 0, tir: 0.015 }, 600); return 'Rioz continue de varier'; } },
      { titre: 'Le ménager', desc: 'Deux minutes de souffle pour qu’il finisse fort.', gains: ['énergie +'], couts: ['moins de buts'],
        effet(m, c) { const j = m.parId[c.j]; j.energie = Math.min(100, j.energie + 25); ajouterEffet(m, { att: 0, tir: -0.02 }, 180); return `${j.nom} souffle un peu`; } }
    ]
  },
  {
    id: 'arbitre',
    quand(m) { const n = m.dom.joueurs.reduce((s, j) => s + (m.exclusions[j.id] || 0), 0); return n >= 2 && m.t > 600 ? { n } : null; },
    badge: () => '2’',
    titre: (m, c) => `${c.n} exclusions pour Rioz`,
    texte: 'L’arbitre siffle tout, le banc s’agite. Ta défense doit choisir entre prudence et engagement.',
    options: [
      { titre: 'Calmer les gars', desc: 'On défend en reculant, sans contact.', gains: ['moins d’exclusions'], couts: ['moins de ballons volés'],
        effet(m) { m.choix[0].agressivite = 'calme'; return 'Rioz défend plus calmement'; } },
      { titre: 'On ne lâche rien', desc: 'Défense agressive, au contact.', gains: ['ballons volés +'], couts: ['exclusions +'],
        effet(m) { m.choix[0].agressivite = 'agressive'; return 'Rioz durcit sa défense'; } },
      { titre: 'Parler à l’arbitre', desc: 'Calmement, à la pause de jeu. Ça passe ou ça casse.', gains: ['arbitrage plus clément'], couts: ['avertissement possible'],
        effet(m) { if (m.alea() < 0.55) { ajouterEffet(m, { eq: 0, exclusion: -0.015 }, 1200); return 'L’arbitre t’écoute : il sera plus patient'; } m.dyn -= 10; return 'Avertissement pour le banc de Rioz'; } }
    ]
  },
  {
    id: 'fin_serree',
    quand(m) { const d = m.score[0] - m.score[1]; return m.t >= 3180 && Math.abs(d) <= 2 ? { d } : null; },
    badge: () => '!',
    titre: (m, c) => c.d > 0 ? 'Fin de match : il faut tenir' : c.d < 0 ? 'Fin de match : il faut revenir' : 'Fin de match : tout est à faire',
    texte: m => `${mmss(DUREE_MATCH - m.t)} à jouer, ${m.score[0]} · ${m.score[1]}. La salle retient son souffle.`,
    options: [
      { titre: 'Attaque longue', desc: 'On fait tourner, on use le chrono.', gains: ['moins de pertes'], couts: ['moins de tirs'],
        effet(m) { m.consigne = 'placee'; ajouterEffet(m, { att: 0, pertes: -0.03 }, 420); return 'Rioz gère le chrono'; } },
      { titre: 'Tout donner à 7 contre 6', desc: 'Ton gardien sort, un joueur de champ en plus.', gains: ['tir +'], couts: ['but vide en face'],
        effet(m) { ajouterEffet(m, { att: 0, tir: 0.09 }, 420); ajouterEffet(m, { att: 1, tir: 0.14 }, 420); return 'Rioz attaque à 7 contre 6'; } },
      { titre: 'Défense haute', desc: 'On monte sur leurs arrières pour voler des ballons.', gains: ['ballons volés +'], couts: ['fatigue +'],
        effet(m) { ajouterEffet(m, { att: 1, pertes: 0.07 }, 420); ajouterEffet(m, { eq: 0, fatigue: 1.4 }, 420); return 'Rioz défend très haut'; } }
    ]
  },
  {
    id: 'mene',
    quand(m) { const d = m.score[1] - m.score[0]; return m.t > 1200 && m.t < 3000 && d >= 4 ? { d } : null; },
    badge: (m, c) => '−' + c.d,
    titre: (m, c) => `Rioz est mené de ${c.d} buts`,
    texte: 'Les têtes baissent sur le terrain. Ton équipe attend un signe de son entraîneur-joueur.',
    options: [
      { titre: 'Défense individuelle', desc: 'Chacun prend son homme, sur tout le terrain.', gains: ['ballons volés +'], couts: ['duels ouverts'],
        effet(m) { m.choix[0].systeme = 'individuelle'; ajouterEffet(m, { att: 1, pertes: 0.05 }, 600); ajouterEffet(m, { eq: 0, fatigue: 1.3 }, 600); return 'Rioz passe en individuelle'; } },
      { titre: 'Rester patient', desc: 'Le match est long, on garde notre plan.', gains: ['calme'], couts: ['retard qui dure'],
        effet(m) { ajouterEffet(m, { att: 0, pertes: -0.02 }, 600); return 'Rioz reste patient'; } },
      { titre: 'Secouer l’équipe', desc: 'Tu cries depuis tes buts. Ça réveille, ça fatigue.', gains: ['dynamique +'], couts: ['énergie −'],
        effet(m) { m.dyn = Math.min(100, Math.max(0, m.dyn) + 25); for (const j of champ(m.dom)) j.energie = Math.max(5, j.energie - 6); return 'Cognard secoue toute l’équipe'; } }
    ]
  },
  {
    id: 'gardien_difficulte',
    quand(m) { const gb = auPoste(m.dom, 'GB'); if (!gb.moi) return null; const a = (m.stats[gb.id] || { arrets: 0 }).arrets, e = m.encaisses[gb.id] || 0; return a + e >= 12 && a / (a + e) < 0.24 ? { pct: Math.round(a / (a + e) * 100) } : null; },
    badge: (m, c) => c.pct + '%',
    titre: 'Rien ne rentre dans tes gants',
    texte: (m, c) => `${c.pct} % d’arrêts. Ton remplaçant s’échauffe derrière le banc et te regarde.`,
    options: [
      { titre: 'Rester dans les buts', desc: 'Tu es le capitaine, tu ne lâches pas.', gains: ['moral +'], couts: ['risque'],
        effet(m) { m.dyn = Math.min(100, m.dyn + 6); ajouterEffet(m, { att: 1, tir: -0.02 }, 600); return 'Cognard reste dans ses buts'; } },
      { titre: 'Laisser ta place au n°12', desc: 'Un regard neuf sur leurs tireurs.', gains: ['gardien frais'], couts: ['tu sors'],
        effet(m) { const moi = auPoste(m.dom, 'GB'), r = remplacants(m.dom, 'GB')[0]; if (r) { moi.titulaire = false; r.titulaire = true; return `${r.nom} remplace Cognard dans les buts`; } return 'Pas de remplaçant : Cognard reste'; } },
      { titre: 'Avancer d’un pas', desc: 'Tu fermes les angles des tireurs de loin.', gains: ['tirs de loin coupés'], couts: ['lobs possibles'],
        effet(m) { ajouterEffet(m, { att: 1, tir: -0.035 }, 600); return 'Cognard joue plus haut dans sa zone'; } }
    ]
  },
  {
    id: 'crampe',
    quand(m) { if (m.t < MI_TEMPS + 300) return null; const j = champ(m.dom).find(x => x.energie < 50); return j && m.alea() < 0.5 ? { j: j.id } : null; },
    badge: (m, c) => m.parId[c.j].num,
    titre: (m, c) => `${m.parId[c.j].nom} se tient le mollet`,
    texte: (m, c) => `Une crampe, sans doute. Il lui reste ${Math.round(m.parId[c.j].energie)} % d’énergie et il te fait signe que ça va.`,
    options: [
      { titre: 'Le sortir', desc: 'Son remplaçant entre tout de suite.', gains: ['sans risque'], couts: ['moins fort au poste'],
        effet(m, c) { const j = m.parId[c.j], r = remplacants(m.dom, j.poste)[0]; if (r) { j.titulaire = false; r.titulaire = true; return `${r.nom} remplace ${j.nom}`; } return `${j.nom} reste, faute de remplaçant`; } },
      { titre: 'Il serre les dents', desc: 'Il connaît son corps. Normalement.', gains: ['il reste'], couts: ['blessure possible'],
        effet(m, c) { const j = m.parId[c.j]; if (m.alea() < 0.3) { const r = remplacants(m.dom, j.poste)[0]; j.energie = 5; if (r) { j.titulaire = false; r.titulaire = true; } return `${j.nom} doit sortir finalement`; } return `${j.nom} serre les dents et reste`; } },
      { titre: 'Le soigner au temps mort', desc: 'Tu poses un temps mort pour l’étirer.', gains: ['énergie +25'], couts: ['1 temps mort'], possible: m => tmPossible(m),
        effet(m, c) { const j = m.parId[c.j]; m.tm[0]--; m.tmMi[0][1]++; j.energie = Math.min(100, j.energie + 25); return `Temps mort Rioz : on étire ${j.nom}`; } }
    ]
  },
  {
    id: 'public',
    quand(m) { return m.serie >= 3 && m.t > 600 ? { n: m.serie } : null; },
    badge: (m, c) => c.n + '-0',
    titre: 'La salle se lève',
    texte: (m, c) => `${c.n} buts d’affilée pour Rioz. Les tribunes tapent des pieds, l’adversaire doute.`,
    options: [
      { titre: 'Faire monter le public', desc: 'Les bras en l’air depuis tes buts.', gains: ['dynamique +'], couts: ['excès de confiance'],
        effet(m) { m.dyn = Math.min(100, m.dyn + 20); ajouterEffet(m, { att: 0, pertes: 0.015 }, 300); return 'La salle de Rioz explose'; } },
      { titre: 'Garder la tête froide', desc: 'On reste concentré sur le plan.', gains: ['moins de pertes'], couts: [],
        effet(m) { ajouterEffet(m, { att: 0, pertes: -0.025 }, 300); return 'Rioz garde la tête froide'; } },
      { titre: 'Accélérer maintenant', desc: 'On enfonce le clou en jouant vite.', gains: ['plus de ballons'], couts: ['fatigue +'],
        effet(m) { m.consigne = 'vite'; return 'Rioz accélère pour enfoncer le clou'; } }
    ]
  }
];
