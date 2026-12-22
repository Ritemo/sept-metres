// Écran d'accueil : le club, la saison, et les entrées du jeu (activées au fil des étapes)
const VERSION_SM = '__VERSION__';
function afficherAccueil() {
  const partie = chargerPartie();
  document.getElementById('app').innerHTML = `
    <header class="bandeau"><span class="club">PAYS RIOLAIS HB</span>${boutonSon('bandeau-son')}<span class="saison">${(() => { const q = chargerPartie(); return q ? `Saison ${q.saison} · ${nomDivision(q)}` : 'Saison 1 · Honneur'; })()}</span></header>
    <div class="liseré"></div>
    <main class="accueil">
      <img src="icone.svg" alt="">
      <h1>Sept Mètres</h1>
      <p>Entraîneur-joueur et gardien du Pays Riolais HB : fais grandir le club, de l’Honneur jusqu’à la Starligue.</p>
    </main>
    <div class="actions">
      <button class="btn principal" type="button" id="continuer">${partie ? `Continuer · J${Math.min(partie.journee, 22)}` : 'Commencer la saison'}</button>
      ${partie ? '<button class="btn second" type="button" id="nouvelle">Nouvelle partie</button>' : ''}
      <div class="liens"><button class="btn lien" type="button" id="jouer">Match amical</button><button class="btn lien" type="button" id="tf">Temps fort</button><button class="btn lien" type="button" id="importer">Importer</button></div>
    </div>
    <div class="version">Sept Mètres ${VERSION_SM}</div>`;
  document.getElementById('tf').onclick = lancerContreAttaque;
  document.getElementById('jouer').onclick = afficherAvantMatch;
  document.getElementById('importer').onclick = e => importerDepuisAccueil(e.currentTarget);
  document.getElementById('continuer').onclick = () => demarrerPartie(false);
  const n = document.getElementById('nouvelle');
  if (n) n.onclick = () => { if (n.dataset.ok) return demarrerPartie(true); n.dataset.ok = 1; n.textContent = 'Toucher encore pour tout effacer'; };
}
