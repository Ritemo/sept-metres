// Données du hand : systèmes de défense, actions des joueurs, enchaînements cohérents.
// Valeurs de départ, à ajuster par simulation (étapes 7 et 13).

// Hasard reproductible : même graine, même match (indispensable pour les tests et les robots)
function smAlea(graine) {
  let a = (graine >>> 0) || 1;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const smPioche = (alea, liste) => liste[Math.floor(alea() * liste.length)];

const POSTES = { GB: 'Gardien', AG: 'Ailier gauche', ARG: 'Arrière gauche', DC: 'Demi-centre', ARD: 'Arrière droit', AD: 'Ailier droit', PIV: 'Pivot' };

// Zones de conclusion d'une attaque
const ZONES = { '9m': 'tir à 9 m', aile: 'aile', pivot: 'pivot', penetration: 'pénétration', centre: 'centre', croise: 'croisé' };

// Chaque système ferme certaines zones et en laisse d'autres (spec, « Défense contre attaque »)
const SYSTEMES = {
  '6-0': { nom: '6-0', fort: ['penetration', 'pivot'], faible: ['9m', 'croise'], pertes: 0 },
  '5-1': { nom: '5-1', fort: ['centre'], faible: ['aile', 'pivot'], pertes: 0.02 },
  '3-2-1': { nom: '3-2-1', fort: ['9m', 'croise'], faible: ['pivot', 'penetration'], pertes: 0.05 },
  '4-2': { nom: '4-2', fort: ['9m'], faible: ['centre', 'pivot'], pertes: 0.02 },
  individuelle: { nom: 'Individuelle', fort: [], faible: ['penetration'], pertes: 0.03, casseEnchainements: true }
};
const AGRESSIVITE = {
  calme: { pertes: -0.03, tir: -0.02 },
  normale: { pertes: 0, tir: 0 },
  agressive: { pertes: 0.04, tir: 0.02 } // plus de ballons récupérés, mais plus de fautes et de 7 m concédés
};

// Actions : qui peut la faire, ce qu'elle coûte, où elle conclut (null = action de préparation)
const ACTIONS = {
  passe: { nom: 'Passe', fam: 'passe', cout: 0, postes: ['DC', 'ARG', 'ARD', 'PIV', 'AG', 'AD'], zone: null },
  passe_dos: { nom: 'Passe dans le dos', fam: 'passe', cout: 1, postes: ['DC', 'ARG', 'ARD'], zone: null },
  croise: { nom: 'Croisé', fam: 'enclenchement', cout: 1, postes: ['DC', 'ARG', 'ARD'], zone: 'croise' },
  bloc: { nom: 'Bloc', fam: 'enclenchement', cout: 1, postes: ['PIV'], zone: null },
  ecran: { nom: 'Écran', fam: 'enclenchement', cout: 1, postes: ['PIV'], zone: null },
  yago: { nom: 'Yago', fam: 'enclenchement', cout: 2, postes: ['PIV'], zone: 'pivot' },
  decalage: { nom: 'Décalage à l’aile', fam: 'enclenchement', cout: 1, postes: ['DC', 'ARG', 'ARD'], zone: 'aile' },
  tir_appui: { nom: 'Tir en appui', fam: 'tir', cout: 1, postes: ['ARG', 'ARD', 'DC'], zone: '9m' },
  suspension: { nom: 'Suspension', fam: 'tir', cout: 2, postes: ['ARG', 'ARD', 'DC'], zone: '9m' },
  tir_aile: { nom: 'Tir de l’aile', fam: 'tir', cout: 1, postes: ['AG', 'AD'], zone: 'aile' },
  tir_pivot: { nom: 'Tir du pivot', fam: 'tir', cout: 1, postes: ['PIV'], zone: 'pivot' },
  kung_fu: { nom: 'Kung-fu', fam: 'tir', cout: 3, postes: ['AG', 'AD', 'PIV'], zone: 'aile' },
  penetration: { nom: 'Pénétration', fam: 'duel', cout: 1, postes: ['DC', 'ARG', 'ARD'], zone: 'penetration' },
  debordement: { nom: 'Débordement', fam: 'duel', cout: 2, postes: ['AG', 'AD', 'ARG', 'ARD'], zone: 'penetration' },
  tir_centre: { nom: 'Tir du centre', fam: 'tir', cout: 1, postes: ['DC'], zone: 'centre' }
};

// Enchaînements cohérents : chaque paire qui « parle hand » améliore l'action finale
const ENCHAINEMENTS = [
  ['passe', 'suspension'], ['passe', 'tir_appui'], ['passe_dos', 'tir_pivot'], ['passe_dos', 'tir_aile'],
  ['ecran', 'penetration'], ['ecran', 'suspension'], ['bloc', 'tir_appui'], ['bloc', 'penetration'],
  ['croise', 'suspension'], ['croise', 'penetration'], ['yago', 'suspension'], ['yago', 'tir_appui'],
  ['decalage', 'tir_aile'], ['decalage', 'kung_fu'], ['passe', 'tir_aile'], ['passe', 'tir_pivot']
];
const BONUS_ENCHAINEMENT = 0.035; // par paire cohérente, sur la réussite au tir
const BONUS_ZONE = 0.07;          // attaquer le point faible du système (malus symétrique sur son point fort)
