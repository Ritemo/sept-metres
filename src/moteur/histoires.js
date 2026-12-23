// Les histoires qui durent : plusieurs messages sur plusieurs semaines, et la suite dépend de tes choix
// Une histoire en cours : p.histoires[id] = { etape, quand, d } ; chaque étape produit un message de la boîte
const sem = (p, n) => Math.max(1, p.journee) + n;
const ligneBudget = (p, libelle, montant) => { p.club.budget += montant; p.club.semaine.push({ libelle, montant }); };
const clubVoisin = (p, plusHaut) => { // un vrai club d'une division voisine
  const i = DIV_ORDRE.indexOf(divisionDe(p)), div = DIV_ORDRE[Math.min(DIV_ORDRE.length - 1, i + (plusHaut ? 1 : 0))];
  const l = clubsDeDivision(div).filter(c => c.id !== 'rioz'); return l[Math.floor(smAlea(p.graine + p.saison * 31 + p.journee)() * l.length)];
};
const HISTOIRES = {
  h_offre: {
    nom: 'Un club veut ton joueur',
    cond: p => p.journee >= 3 && p.joueurs.filter(j => !j.moi && !j.gb && !j.jeune).length >= 9,
    debut: (p, a) => { const l = p.joueurs.filter(j => !j.moi && !j.retraite).sort((x, y) => (y.att + y.def) - (x.att + x.def)).slice(0, 3); const j = l[Math.floor(a() * l.length)], c = clubVoisin(p, true); return j && c ? { j: j.id, club: c.id } : null; },
    etapes: {
      offre: { gen: (p, d) => ({ titre: `${nomJp(joueurParId(p, d.j))} est courtisé`, texte: `${clubDonnees(d.club).ville} (${NOMS_DIV[divisionDuClub(d.club)]}) lui propose de les rejoindre la saison prochaine. Il vient t’en parler avant de répondre.`, choix: ['Le retenir : il sera la pièce maîtresse du projet', 'Lui laisser le temps de réfléchir', 'Lui dire de saisir sa chance'] }),
        f: [(p, d) => { p.promesses[d.j] = { type: 'titulaire', depuis: Math.max(1, p.journee) }; moralJ(p, d.j, 8); return { txt: 'Il est touché. Il te demande de tenir parole : du temps de jeu, toujours.', suite: 'parole', dans: 4 }; },
          (p, d) => ({ txt: 'Il réfléchit. Le vestiaire en parle à mots couverts.', suite: 'reflexion', dans: 2 }),
          (p, d) => { const j = joueurParId(p, d.j); if (j && libererJoueur(p, d.j)) { transfererJoueur(p, j, 'rioz', null); etatClub(p, d.club).arrivees.push({ prenom: j.prenom, nom: j.nom, att: j.att, def: j.def, m: 10, buts: 0, venu: 'rioz' }); ligneBudget(p, 'Indemnité de formation', 250); moralTous(p, -2); return { txt: `Il part à ${clubDonnees(d.club).ville} avec ta bénédiction. 250 € d’indemnité pour le club.` }; } return { txt: 'Finalement, il reste : l’effectif est trop court pour le laisser filer.' }; }] },
      reflexion: { gen: (p, d) => ({ titre: `${nomJp(joueurParId(p, d.j))} a pris sa décision`, texte: 'Il aimerait rester, mais il demande un geste : le remboursement de ses frais de déplacement pour le reste de la saison.', choix: ['Accepter : 30 € par semaine', 'Refuser : le club n’a pas les moyens'] }),
        f: [(p, d) => { (p.club.charges = p.club.charges || []).push({ libelle: `Frais de ${nomJp(joueurParId(p, d.j))}`, montant: -30, jusqua: NB_JOURNEES }); moralJ(p, d.j, 10); return { txt: 'Il reste, et il le dit à tout le monde. Le groupe est rassuré.' }; },
          (p, d) => { if (smAlea(p.graine + p.journee * 7)() < 0.5) { moralJ(p, d.j, -6); return { txt: 'Il reste, mais il est vexé. À surveiller.' }; } const j = joueurParId(p, d.j); if (j && libererJoueur(p, d.j)) { etatClub(p, d.club).arrivees.push({ prenom: j.prenom, nom: j.nom, att: j.att, def: j.def, m: 10, buts: 0, venu: 'rioz' }); moralTous(p, -3); return { txt: `Il signe à ${clubDonnees(d.club).ville}. Un trou dans l’effectif, et dans le vestiaire.` }; } return { txt: 'Il reste, faute de mieux.' }; }] },
      parole: { gen: (p, d) => { const pr = p.promesses[d.j]; return { titre: `${nomJp(joueurParId(p, d.j))} fait le point`, texte: pr ? 'Il a eu du temps de jeu comme promis. L’autre club revient à la charge une dernière fois.' : 'Il trouve que tu n’as pas tenu parole. L’autre club revient à la charge.', choix: ['Lui renouveler ta confiance devant le groupe', 'Le laisser décider seul'] }; },
        f: [(p, d) => { moralJ(p, d.j, p.promesses[d.j] ? 10 : 2); moralTous(p, 1); const j = joueurParId(p, d.j); if (j) j.contrat = Math.max(j.contrat || 1, 2) + 1; return { txt: 'Il prolonge d’une saison. Le président est ravi.' }; },
          (p, d) => { if (p.promesses[d.j] || smAlea(p.graine + 99)() < 0.4) { moralJ(p, d.j, 4); return { txt: 'Il reste à Rioz : « ici, je joue ».' }; } moralJ(p, d.j, -10); return { txt: 'Il partira en fin de saison. Il reste pro jusqu’au bout.' }; }] }
    }
  },
  h_sponsor: {
    nom: 'Le sponsor en difficulté',
    cond: p => p.journee >= 2 && p.club.sponsors.length > 0,
    debut: (p, a) => { const s = p.club.sponsors[Math.floor(a() * p.club.sponsors.length)]; return s ? { s: s.nom } : null; },
    etapes: {
      appel: { gen: (p, d) => ({ titre: `${d.s} traverse une passe difficile`, texte: 'Le patron t’appelle : les commandes ont baissé. Il demande à ne verser que la moitié pendant un mois.', choix: ['Accepter, on est solidaires', 'Refuser, un contrat est un contrat'] }),
        f: [(p, d) => { const s = p.club.sponsors.find(x => x.nom === d.s); if (s) { d.avant = s.parSemaine; s.parSemaine = Math.round(s.parSemaine / 2); } p.club.reputation += 2; return { txt: 'Il te remercie chaleureusement. Le village l’apprend.', suite: 'retour', dans: 4 }; },
          (p, d) => { p.club.sponsors = p.club.sponsors.filter(x => x.nom !== d.s); p.club.reputation -= 1; return { txt: `${d.s} arrête son partenariat. Une ligne en moins dans le budget.` }; }] },
      retour: { gen: (p, d) => ({ titre: `Des nouvelles de ${d.s}`, texte: smAlea(p.graine + p.saison)() < 0.7 ? 'Les affaires repartent. Le patron veut te voir pour la suite.' : 'Le patron a une mauvaise nouvelle à t’annoncer.', choix: ['Aller le voir'] }),
        f: [(p, d) => { const s = p.club.sponsors.find(x => x.nom === d.s); if (!s) return { txt: 'Le contrat s’était terminé entre-temps.' };
          if (smAlea(p.graine + p.saison)() < 0.7) { s.parSemaine = Math.round((d.avant || s.parSemaine * 2) * 1.4); s.fin = Math.max(s.fin, NB_JOURNEES + 1); return { txt: `Il n’a pas oublié : contrat prolongé jusqu’à la fin de saison et revalorisé à ${s.parSemaine} € par semaine.` }; }
          p.club.sponsors = p.club.sponsors.filter(x => x !== s); return { txt: `${d.s} ferme ses portes. Le panneau reste au gymnase, en souvenir.` }; }] }
    }
  },
  h_tension: {
    nom: 'Tension au vestiaire',
    cond: p => p.journee >= 2 && p.joueurs.filter(j => !j.moi).length >= 8,
    debut: (p, a) => { const l = p.joueurs.filter(j => !j.moi && !j.retraite); if (l.length < 2) return null; const x = l.splice(Math.floor(a() * l.length), 1)[0], y = l[Math.floor(a() * l.length)]; return { a: x.id, b: y.id }; },
    etapes: {
      accrochage: { gen: (p, d) => ({ titre: 'Accrochage à l’entraînement', texte: `${nomJp(joueurParId(p, d.a))} et ${nomJp(joueurParId(p, d.b))} se sont pris le bec après un contact. Le ton est monté.`, choix: ['Réunir tout le groupe', 'Recadrer les deux en tête-à-tête', 'Laisser couler'] }),
        f: [(p, d) => { moralTous(p, 1); return { txt: 'Chacun a dit ce qu’il avait sur le cœur. L’air est plus léger.' }; },
          (p, d) => { moralJ(p, d.a, -3); moralJ(p, d.b, -3); return { txt: 'Message reçu. Ils se serrent la main, sans grand sourire.', suite: 'apres', dans: 3 }; },
          (p, d) => ({ txt: 'Tu laisses les choses se tasser.', suite: 'degenere', dans: 2 })] },
      degenere: { gen: (p, d) => ({ titre: 'Le froid s’installe', texte: `${nomJp(joueurParId(p, d.a))} et ${nomJp(joueurParId(p, d.b))} ne se passent plus le ballon à l’entraînement. Le groupe se divise.`, choix: ['Repas d’équipe chez toi', 'Mettre l’un des deux sur le banc samedi', 'Ça leur passera'] }),
        f: [(p, d) => { ligneBudget(p, 'Repas d’équipe', -80); moralTous(p, 3); return { txt: 'Pizzas, anecdotes et fous rires : c’est réglé.' }; },
          (p, d) => { moralJ(p, d.a, -8); moralJ(p, d.b, 3); return { txt: 'La sanction est comprise par le groupe, moins par l’intéressé.' }; },
          (p, d) => { moralTous(p, -3); return { txt: 'Ça ne passe pas. Le vestiaire est plus calme, et plus froid.' }; }] },
      apres: { gen: (p, d) => ({ titre: 'Le duo réconcilié ?', texte: `Depuis ta mise au point, ${nomJp(joueurParId(p, d.a))} et ${nomJp(joueurParId(p, d.b))} bossent ensemble en fin de séance.`, choix: ['Les féliciter devant le groupe'] }),
        f: [(p, d) => { moralJ(p, d.a, 6); moralJ(p, d.b, 6); const k = [d.a, d.b].sort().join('|'); p.duos[k] = (p.duos[k] || 0) + 4; return { txt: 'Ils forment un vrai duo sur le terrain maintenant.' }; }] }
    }
  },
  h_salle: {
    nom: 'Le projet de salle',
    cond: p => p.journee >= 2 && p.journee <= 12 && niv(p, 'tribune') < niveauMaxDiv(p, 'tribune'),
    debut: () => ({}),
    etapes: {
      idee: { gen: () => ({ titre: 'La mairie pense à agrandir les tribunes', texte: 'Le maire hésite : il veut voir du monde au gymnase avant de financer des gradins. Il faut un dossier.', choix: ['Monter le dossier (200 € de frais)', 'Pas le temps cette saison'] }),
        f: [(p) => { ligneBudget(p, 'Dossier pour la mairie', -200); return { txt: 'Le dossier est déposé. Réponse dans cinq semaines : remplis la salle d’ici là.', suite: 'decision', dans: 5 }; }, () => ({ txt: 'Le maire range l’idée dans un tiroir.' })] },
      decision: { gen: () => ({ titre: 'Le conseil municipal a voté', texte: 'La décision sur les tribunes est tombée.', choix: ['Ouvrir le courrier'] }),
        f: [(p) => { const fr = p.club.frequentation.slice(-4), moy = fr.length ? fr.reduce((a, b) => a + b, 0) / fr.length : 0;
          if (moy >= capacite(p) * 0.6 && niv(p, 'tribune') < niveauMaxDiv(p, 'tribune')) { p.club.installations.tribune++; p.club.evenements.push({ j: p.journee, txt: 'Tribune agrandie par la mairie' }); p.club.reputation += 3; return { txt: 'Accordé ! La mairie finance un niveau de tribune. Les travaux sont déjà finis.' }; }
          return { txt: `Refusé : pas assez de monde au gymnase (${Math.round(moy)} en moyenne pour ${capacite(p)} places). Le maire reste ouvert pour l’an prochain.` }; }] }
    }
  },
  h_arbitre: {
    nom: 'Il faut un arbitre',
    cond: p => p.journee >= 1 && p.journee <= 16,
    debut: () => ({}),
    etapes: {
      ligue: { gen: () => ({ titre: 'La ligue réclame un arbitre club', texte: 'Chaque club doit fournir un arbitre. Sans candidat d’ici un mois, c’est une amende.', choix: ['Inscrire un joueur à la formation', 'On verra plus tard'] }),
        f: [(p, d) => { const j = pickJ(p, smAlea(p.graine + p.journee), x => !x.gb); if (j) { d.j = j.id; moralJ(p, j.id, -2); return { txt: `${nomJp(j)} part en formation le dimanche. Il ronchonne un peu.`, suite: 'diplome', dans: 4 }; } return { txt: 'Personne n’est disponible.', suite: 'amende', dans: 4 }; }, () => ({ txt: 'Le dossier attendra.', suite: 'amende', dans: 4 })] },
      diplome: { gen: (p, d) => ({ titre: 'Un arbitre diplômé au club', texte: `${nomJp(joueurParId(p, d.j) || { prenom: 'Ton', nom: 'joueur' })} a eu son examen. La ligue offre une prime aux clubs formateurs.`, choix: ['Le féliciter'] }),
        f: [(p, d) => { ligneBudget(p, 'Prime de la ligue (arbitre formé)', 200); moralJ(p, d.j, 6); return { txt: '200 € de prime, et un joueur qui comprend mieux les arbitres.' }; }] },
      amende: { gen: () => ({ titre: 'Amende de la ligue', texte: 'Toujours pas d’arbitre club : la ligue applique le règlement.', choix: ['Payer'] }),
        f: [(p) => { ligneBudget(p, 'Amende : pas d’arbitre club', -250); p.club.confiance -= 3; return { txt: '250 € d’amende. Le trésorier soupire.' }; }] }
    }
  },
  h_ancien: {
    nom: 'Le retour d’un ancien',
    cond: p => p.joueurs.length < 15,
    debut: (p, a) => { const l = clubsDeDivision(divisionDe(p)).filter(c => c.id !== 'rioz').flatMap(c => joueursClub(c.id).filter(j => !j.gb).map(j => ({ j, c }))); const x = l[Math.floor(a() * l.length)]; return x ? { prenom: x.j.prenom, nom: x.j.nom, att: x.j.att, def: x.j.def, club: x.c.id } : null; },
    etapes: {
      appel: { gen: (p, d) => ({ titre: `${d.prenom} ${d.nom} voudrait revenir`, texte: `Il joue à ${clubDonnees(d.club).ville} mais il a grandi à Rioz et vient d’y acheter une maison. Il aimerait finir sa carrière au club.`, choix: ['Le rencontrer', 'Lui dire que l’effectif est complet'] }),
        f: [() => ({ txt: 'Rendez-vous pris au club-house la semaine prochaine.', suite: 'signature', dans: 1 }), () => ({ txt: 'Il comprend. « Une autre fois, peut-être. »' })] },
      signature: { gen: (p, d) => ({ titre: `${d.prenom} ${d.nom} est prêt à signer`, texte: 'Il ne demande rien, juste un maillot et une place dans le groupe.', choix: ['Signer', 'Finalement, non'] }),
        f: [(p, d) => { if (p.joueurs.length >= 16) return { txt: 'L’effectif est plein entre-temps. Il reste supporter.' };
          const besoin = POSTES_CHAMP.slice().sort((a, b) => p.joueurs.filter(j => j.postes.includes(a)).length - p.joueurs.filter(j => j.postes.includes(b)).length)[0];
          const nums = new Set(p.joueurs.map(j => j.num).concat([...numerosRetires(p)])); let num = 2; while (nums.has(num)) num++;
          const j = nouveauJoueur({ prenom: d.prenom, nom: d.nom, att: d.att, def: d.def }, 'anc' + p.saison + p.journee, besoin, num);
          initVieJoueur(j); j.moral = 80; j.ambition = 'plaisir'; j.recrue = { saison: p.saison, club: d.club }; p.joueurs.push(j);
          transfererJoueur(p, { prenom: d.prenom, nom: d.nom }, d.club, null); noteClub(p, `${d.prenom} ${d.nom} revient au club.`); moralTous(p, 1);
          return { txt: 'Le fils du pays est de retour. Le vestiaire l’accueille comme un frère.' }; }, () => ({ txt: 'Il est déçu, mais il viendra quand même aux matchs.' })] }
    }
  },
  h_jeune: {
    nom: 'Le jeune qui hésite',
    cond: p => p.joueurs.some(j => j.jeune) || (p.jeunes || []).some(y => y.pepite),
    debut: (p, a) => { const j = p.joueurs.filter(x => x.jeune)[0]; if (j) return { j: j.id }; const y = p.jeunes.find(x => x.pepite); return y ? { y: y.id, nom: `${y.prenom} ${y.nom}` } : null; },
    etapes: {
      doute: { gen: (p, d) => ({ titre: `${d.j ? nomJp(joueurParId(p, d.j)) : d.nom} hésite`, texte: 'Le club de foot du canton lui fait les yeux doux. Ses parents ne savent pas quoi lui conseiller.', choix: ['Passer voir ses parents', 'Lui laisser le temps'] }),
        f: [(p, d) => { const j = d.j && joueurParId(p, d.j), y = d.y && p.jeunes.find(x => x.id === d.y); if (j) { j.pot = Math.min(95, (j.pot || 60) + 3); moralJ(p, j.id, 10); } if (y) y.pot = Math.min(95, y.pot + 3); return { txt: 'Un café, une heure de discussion : il reste au hand, motivé comme jamais.' }; },
          (p, d) => ({ txt: 'Il réfléchit.', suite: 'choix', dans: 2 })] },
      choix: { gen: (p, d) => ({ titre: 'Il a choisi', texte: 'Le jeune a pris sa décision.', choix: ['Écouter'] }),
        f: [(p, d) => { if (smAlea(p.graine + p.journee * 3)() < 0.6) return { txt: 'Il reste au hand. Ouf.' }; if (d.y) { p.jeunes = p.jeunes.filter(x => x.id !== d.y); return { txt: 'Il part au foot. L’école de hand perd une pépite.' }; } const j = joueurParId(p, d.j); if (j && libererJoueur(p, d.j)) return { txt: 'Il part au foot. Une page se tourne.' }; return { txt: 'Il reste, finalement.' }; }] }
    }
  }
};
const PREMIERE_ETAPE = id => Object.keys(HISTOIRES[id].etapes)[0];
// Les messages d'histoires dus cette semaine, et parfois une nouvelle histoire qui commence
function messagesHistoires(p, alea) {
  p.histoires = p.histoires || {}; p.histoiresVues = p.histoiresVues || [];
  const l = [];
  for (const id in p.histoires) {
    const h = p.histoires[id]; if (h.quand > p.journee) continue;
    const e = HISTOIRES[id] && HISTOIRES[id].etapes[h.etape]; if (!e) { delete p.histoires[id]; continue; }
    try { l.push(Object.assign({ id, histoire: id, etape: h.etape, s: p.saison, j: p.journee, reponse: null }, e.gen(p, h.d))); } catch (err) { delete p.histoires[id]; continue; }
    h.quand = Infinity; // en attente de ta réponse
  }
  const enCours = Object.keys(p.histoires).length, vues = new Set(p.histoiresVues.filter(x => x.s === p.saison).map(x => x.id));
  if (enCours < 2 && p.journee >= 1 && alea() < 0.45) {
    const libres = Object.keys(HISTOIRES).filter(id => !p.histoires[id] && !vues.has(id) && HISTOIRES[id].cond(p));
    if (libres.length) {
      const id = libres[Math.floor(alea() * libres.length)], d = HISTOIRES[id].debut(p, alea);
      if (d) {
        const et = PREMIERE_ETAPE(id); p.histoires[id] = { etape: et, quand: Infinity, d }; p.histoiresVues.push({ id, s: p.saison });
        try { l.push(Object.assign({ id, histoire: id, etape: et, s: p.saison, j: p.journee, reponse: null }, HISTOIRES[id].etapes[et].gen(p, d))); } catch (err) { delete p.histoires[id]; }
      }
    }
  }
  return l;
}
function repondreHistoire(p, m, k) {
  const h = p.histoires && p.histoires[m.histoire], e = HISTOIRES[m.histoire] && HISTOIRES[m.histoire].etapes[m.etape];
  if (!h || !e || !e.f[k]) { if (p.histoires) delete p.histoires[m.histoire]; return 'Cette histoire est terminée.'; }
  const r = e.f[k](p, h.d) || {};
  if (r.suite && HISTOIRES[m.histoire].etapes[r.suite]) { h.etape = r.suite; h.quand = sem(p, r.dans || 1); }
  else delete p.histoires[m.histoire];
  return r.txt || '';
}
const nbChoixMessage = m => m.histoire ? (HISTOIRES[m.histoire] && HISTOIRES[m.histoire].etapes[m.etape] ? HISTOIRES[m.histoire].etapes[m.etape].f.length : 1) : MESSAGES[m.id].f.length;

// D'autres messages d'une semaine, pour varier les saisons
Object.assign(MESSAGES, {
  minibus_panne: { cond: p => p.journee >= 1, gen: () => ({ titre: 'Le minibus tousse', texte: 'Le garagiste parle d’un embrayage à changer avant le prochain déplacement.', choix: ['Réparer (180 €)', 'Faire du covoiturage'] }),
    f: [p => { ligneBudget(p, 'Réparation du minibus', -180); return 'Le minibus repart comme neuf.'; }, p => { moralTous(p, -1); return 'Covoiturage organisé. Les grands se plaignent des petites voitures.'; }] },
  ecole_primaire: { cond: () => true, gen: () => ({ titre: 'L’école primaire demande une initiation', texte: 'La directrice aimerait une séance de hand pour ses CM2, un mardi après-midi.', choix: ['Y aller avec deux joueurs', 'Pas le temps'] }),
    f: [p => { p.club.licencies += 3; p.club.reputation += 1; return 'Vingt gamins conquis. Trois inscriptions à l’école de hand dès la semaine suivante.'; }, () => 'La directrice comprend.'] },
  tournoi_vets: { cond: () => true, gen: () => ({ titre: 'Tournoi des anciens', texte: 'Les anciens du club veulent organiser un tournoi vétérans au gymnase un dimanche.', choix: ['Prêter la salle et la buvette', 'Refuser, la salle doit se reposer'] }),
    f: [p => { ligneBudget(p, 'Buvette du tournoi des anciens', 160); p.club.reputation += 1; return 'Belle journée, 160 € à la buvette et quelques anciens qui ont mal partout.'; }, () => 'Les anciens iront ailleurs.'] },
  photo_officielle: { cond: () => true, gen: () => ({ titre: 'La photo officielle', texte: 'Le photographe du journal passe jeudi pour la photo d’équipe.', choix: ['Tout le monde en tenue, même les blessés', 'Vite fait à la fin de la séance'] }),
    f: [p => { moralTous(p, 2); return 'La photo trône déjà dans le club-house.'; }, () => 'Photo floue, mais photo quand même.'] },
  rival_provoque: { cond: p => p.journee >= 2, gen: (p, a) => { const ids = (p.poule ? p.poule.clubs : []).filter(id => id !== 'rioz'); const id = ids[Math.floor(a() * ids.length)]; return id ? { adv: id, titre: `${clubDonnees(id).ville} chambre sur les réseaux`, texte: 'Leur page a posté une photo moqueuse de ta défense après votre dernier match.', choix: ['Répondre avec humour', 'Ne rien dire, répondre sur le terrain'] } : null; },
    f: [p => { p.club.reputation += 2; moralTous(p, 1); return 'Ta réponse fait le tour du département. 1 partout.'; }, p => { moralTous(p, 2); return 'Le groupe a imprimé la photo et l’a collée dans le vestiaire.'; }] },
  kine_benevole: { cond: p => !p.club.staff.kine, gen: () => ({ titre: 'Une kiné propose son aide', texte: 'Une kiné du village peut passer le jeudi soir, bénévolement, pour les petits bobos.', choix: ['Accepter avec plaisir', 'Décliner'] }),
    f: [p => { for (const j of p.joueurs) if (j.blesse > 1) j.blesse--; return 'Les blessés récupèrent un peu plus vite cette semaine.'; }, () => 'Elle reste disponible si besoin.'] },
  maillot_vente: { cond: p => p.club.reputation >= 25, gen: () => ({ titre: 'Des supporters veulent des maillots', texte: 'Plusieurs familles demandent à acheter le maillot du club.', choix: ['Commander 30 maillots (300 €)', 'Pas cette saison'] }),
    f: [p => { ligneBudget(p, 'Commande de maillots', -300); p.effets.push({ quand: p.journee + 2, type: 'collector' }); return 'Commande passée. Livraison dans deux semaines.'; }, () => 'Les familles attendront.'] },
  canicule_gymnase: { cond: () => true, gen: () => ({ titre: 'Le chauffage du gymnase est en panne', texte: 'Il fait 12 degrés dans la salle. La mairie promet une réparation « rapide ».', choix: ['Séances plus courtes en attendant', 'On s’entraîne en doudoune'] }),
    f: [p => { for (const j of p.joueurs) j.fatigue = Math.max(0, (j.fatigue || 0) - 5); return 'Moins de travail, mais des jambes fraîches.'; }, p => { moralTous(p, 1); return 'Ambiance de stage commando. Le groupe rigole.'; }] },
  analyse_video: { cond: p => !p.club.staff.video, gen: () => ({ titre: 'Un étudiant propose de filmer les matchs', texte: 'Un étudiant en STAPS cherche un club pour son mémoire sur l’analyse vidéo.', choix: ['L’accueillir', 'Non merci'] }),
    f: [p => { p.club.reputation += 1; moralTous(p, 1); return 'Il filme tout. Les joueurs regardent leurs actions en boucle.'; }, () => 'Il trouvera un autre club.'] },
  capitaine_absent: { cond: p => p.joueurs.length >= 12, gen: (p, a) => { const j = pickJ(p, a, x => !x.blesse); return j ? { j: j.id, titre: `${nomJp(j)} a un mariage samedi`, texte: 'Il est témoin, impossible de manquer ça. Il propose de venir à l’échauffement le matin.', choix: ['Le libérer sans souci', 'Lui demander de choisir'] } : null; },
    f: [(p, d) => { moralJ(p, d.j, 6); return 'Il te remercie et rapporte des dragées au vestiaire.'; }, (p, d) => { moralJ(p, d.j, -8); return 'Il ira au mariage. Il a moyennement apprécié.'; }] },
  loto_concurrent: { cond: () => true, gen: () => ({ titre: 'Le foot organise un loto le même soir', texte: 'Le club de foot a calé son loto la même date que la fête du hand.', choix: ['Proposer de fusionner les deux soirées', 'Maintenir la vôtre'] }),
    f: [p => { ligneBudget(p, 'Loto commun avec le foot', 220); p.club.reputation += 2; return 'Salle comble, recettes partagées : 220 € pour le hand.'; }, p => { ligneBudget(p, 'Soirée du hand', 90); return 'Soirée réussie, mais moins de monde que prévu.'; }] },
  journal_portrait: { cond: () => true, gen: () => ({ titre: 'Un portrait de toi dans le journal', texte: 'Le correspondant local veut faire ton portrait : entraîneur, gardien, et un peu fou.', choix: ['Jouer le jeu', 'Laisser la place aux joueurs'] }),
    f: [p => { p.club.reputation += 2; return 'Le portrait plaît. Ta mère l’a encadré.'; }, p => { moralTous(p, 2); p.club.reputation += 1; return 'L’article met le groupe en avant. Les joueurs apprécient.'; }] },
  sono_voisins: { cond: p => niv(p, 'sono') > 0, gen: () => ({ titre: 'Les voisins se plaignent de la sono', texte: 'Un riverain a écrit à la mairie : la musique des matchs s’entend jusqu’au lotissement.', choix: ['Baisser le son', 'Inviter les voisins au prochain match'] }),
    f: [p => { p.club.reputation -= 1; return 'L’ambiance est un peu plus sage.'; }, p => { p.club.reputation += 2; return 'Les voisins sont venus. Ils ont même crié plus fort que tout le monde.'; }] },
  stage_toussaint: { cond: p => p.journee >= 3 && p.journee <= 8, gen: () => ({ titre: 'Un stage pour les vacances ?', texte: 'Les jeunes demandent un stage de hand pendant les vacances, encadré par les seniors.', choix: ['Organiser le stage (participation 15 € par enfant)', 'Pas cette fois'] }),
    f: [p => { ligneBudget(p, 'Stage des vacances', 240); p.club.licencies += 2; moralTous(p, -1); return '16 enfants, 240 € de recettes et des seniors épuisés.'; }, () => 'Les jeunes iront au centre aéré.'] },
  meteo_neige: { cond: p => p.journee >= 8 && p.journee <= 16, gen: () => ({ titre: 'Alerte neige pour le week-end', texte: 'Météo France annonce de la neige. La route du prochain match pourrait être compliquée.', choix: ['Partir la veille (hôtel, 220 €)', 'Partir tôt le matin'] }),
    f: [p => { ligneBudget(p, 'Nuit d’hôtel avant le match', -220); moralTous(p, 2); return 'Nuit au calme, groupe soudé.'; }, p => { for (const j of p.joueurs) j.fatigue = Math.min(100, (j.fatigue || 0) + 6); return 'Route de nuit, chaînes sur les pneus : les jambes sont lourdes.'; }] }
});
