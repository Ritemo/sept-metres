// Sauvegarde : exporter la carrière dans un fichier, la réimporter, revenir à la copie de secours
const nomFichierPartie = p => `sept-metres-saison-${p.saison}-j${Math.min(p.journee, 22)}.json`;
function exporterPartie() {
  sauver();
  const blob = new Blob([JSON.stringify({ jeu: 'sept-metres', exporte: new Date().toISOString(), partie: P })], { type: 'application/json' });
  const nom = nomFichierPartie(P), fichier = typeof File === 'function' ? new File([blob], nom, { type: 'application/json' }) : null;
  if (fichier && navigator.canShare && navigator.canShare({ files: [fichier] })) {
    navigator.share({ files: [fichier], title: 'Sept Mètres', text: 'Ma carrière Sept Mètres' }).catch(() => telecharger(blob, nom));
  } else telecharger(blob, nom);
  P.dernierExport = new Date().toISOString(); sauver();
}
function telecharger(blob, nom) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nom;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
// Lit un fichier choisi et renvoie la partie qu'il contient, ou une erreur lisible
function lireFichierPartie(fichier) {
  return new Promise(res => {
    const r = new FileReader();
    r.onload = () => { try { const o = JSON.parse(r.result), p = o.partie || o; res(partieValide(p) ? { p } : { err: 'Ce fichier ne contient pas de partie Sept Mètres.' }); } catch (e) { res({ err: 'Fichier illisible.' }); } };
    r.onerror = () => res({ err: 'Fichier illisible.' });
    r.readAsText(fichier);
  });
}
function choisirFichierPartie(suite) {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
  inp.onchange = async () => { if (inp.files && inp.files[0]) suite(await lireFichierPartie(inp.files[0])); };
  inp.click();
}
const dateFr = iso => new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' }).format(new Date(iso));
function sauvegardeHtml() {
  const sec = secoursDispo();
  return `<section class="carte sauvegarde"><p class="surtitre">SAUVEGARDE</p>
    <p class="aide-compo">Ta carrière vit dans ce téléphone. Exporte-la de temps en temps dans un fichier : si le cache est vidé, tu pourras la réimporter.</p>
    <p class="sv-etat">${P.dernierExport ? `Dernier export : ${dateFr(P.dernierExport)}` : 'Jamais exportée'}${sec ? ` · copie de secours : saison ${sec.p.saison}, journée ${Math.min(sec.p.journee, 22)}` : ''}</p>
    <div class="sv-boutons"><button type="button" class="btn second" id="sv-export">Exporter</button><button type="button" class="btn second" id="sv-import">Importer</button></div>
    <p class="sv-msg" id="sv-msg" role="status"></p></section>`;
}
function lierSauvegarde() {
  const ex = document.getElementById('sv-export'); if (!ex) return;
  const msg = t => { const m = document.getElementById('sv-msg'); if (m) m.textContent = t; };
  ex.onclick = () => { exporterPartie(); msg('Fichier prêt. Range-le dans ton Drive ou tes fichiers.'); const e = document.querySelector('.sv-etat'); if (e) e.textContent = `Dernier export : ${dateFr(P.dernierExport)}`; };
  document.getElementById('sv-import').onclick = () => choisirFichierPartie(r => {
    if (r.err) return msg(r.err);
    const b = document.getElementById('sv-import'), p = r.p;
    msg(`Partie trouvée : saison ${p.saison}, journée ${Math.min(p.journee, 22)}, ${nomDivision(p)}. Elle remplacera la partie en cours.`);
    b.textContent = 'Confirmer l’import'; b.classList.add('principal');
    b.onclick = () => { smEcrire('partie', p); P = chargerPartie(); ecranSemaine(); };
  });
}
// Depuis l'accueil, sans partie en cours : reprendre une carrière depuis un fichier
function importerDepuisAccueil(bouton) {
  choisirFichierPartie(r => {
    if (r.err) { bouton.textContent = r.err; return; }
    smEcrire('partie', r.p); demarrerPartie(false);
  });
}
