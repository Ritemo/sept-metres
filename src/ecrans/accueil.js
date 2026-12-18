// Écran d'accueil : le club, la saison, et les entrées du jeu (activées au fil des étapes)
const VERSION_SM = '__VERSION__';
function afficherAccueil() {
  document.getElementById('app').innerHTML = `
    <header class="bandeau"><span class="club">PAYS RIOLAIS HB</span><span class="saison">Saison 1 · Honneur</span></header>
    <div class="liseré"></div>
    <main class="accueil">
      <img src="icone.svg" alt="">
      <h1>Sept Mètres</h1>
      <p>Entraîne Rioz de l’Honneur jusqu’à la Starligue.</p>
    </main>
    <div class="actions">
      <button class="btn principal" type="button" id="proto">Essayer : temps forts</button>
      <button class="btn second" type="button" id="jouer">Match (version 1)</button>
    </div>
    <div class="version">Sept Mètres ${VERSION_SM}</div>`;
  document.getElementById('jouer').onclick = lancerMatch;
  document.getElementById('proto').onclick = lancerProto;
}
