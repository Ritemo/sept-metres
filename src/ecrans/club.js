// Le club : la salle illustrée (elle se remplit et s'habille selon tes choix), les finances,
// la billetterie, les installations, le staff et les sponsors.

const euros = n => new Intl.NumberFormat('fr-FR').format(Math.round(n)) + ' €';
const enDecembre = p => { const mj = matchDeLaJournee(p); return mj ? /-12-/.test(mj.date) : false; };

// ---------- La salle illustrée ----------
function sceneSalle(p, haut) {
  const c = p.club, cap = capacite(p), rangs = 2 + niv(p, 'tribune'), remplissage = Math.min(1, (c.spectateurs || affluence(p)) / cap);
  const alea = smAlea(p.graine + p.journee * 7), couleurs = ['#FF7A1A', '#FFFFFF', '#FFC93C', '#4DA3FF', '#FF7A1A', '#14202E'];
  const gagne = p.dernierMatch && p.dernierMatch.score[0] > p.dernierMatch.score[1];
  let foule = '';
  const hRang = 64 / rangs;
  for (let r = 0; r < rangs; r++) {
    const y = 40 + r * hRang, n = Math.round(34 * remplissage);
    foule += `<rect x="0" y="${y.toFixed(1)}" width="360" height="${(hRang - 1).toFixed(1)}" fill="${r % 2 ? '#2B4466' : '#34507A'}"/>`;
    for (let k = 0; k < n; k++) {
      const x = 6 + (k + (r % 2) * 0.5) * (348 / 34) + (alea() - 0.5) * 3, yy = y + hRang * 0.55, col = couleurs[Math.floor(alea() * couleurs.length)];
      foule += `<circle cx="${x.toFixed(1)}" cy="${yy.toFixed(1)}" r="${Math.min(4, hRang * 0.32).toFixed(1)}" fill="${col}"/>`;
      if (gagne && alea() < 0.25) foule += `<path d="M${(x - 3).toFixed(1)} ${(yy - 2).toFixed(1)} l-2 -5 M${(x + 3).toFixed(1)} ${(yy - 2).toFixed(1)} l2 -5" stroke="${col}" stroke-width="1.6" stroke-linecap="round"/>`;
    }
  }
  const yBalcon = 40 + rangs * hRang;
  const bannieres = c.sponsors.slice(0, MAX_SPONSORS).map((s, i) => { const x = 14 + i * 86; return `<rect x="${x}" y="${yBalcon + 2}" width="78" height="15" rx="2" fill="${i % 2 ? '#FFFFFF' : '#FFC93C'}"/><text x="${x + 39}" y="${yBalcon + 12.5}" text-anchor="middle" class="sc-banniere">${esc(s.nom.length > 20 ? s.nom.slice(0, 19) + '.' : s.nom)}</text>`; }).join('');
  const lumieres = Array.from({ length: 7 }, (_, i) => `<ellipse cx="${30 + i * 50}" cy="9" rx="13" ry="3.5" fill="#FFF6D6"/><path d="M${18 + i * 50} 11 L${8 + i * 50} 36 L${52 + i * 50} 36 L${42 + i * 50} 11 Z" fill="url(#halo)"/>`).join('');
  const guirlande = enDecembre(p) ? `<path d="M0 20 Q 45 34 90 20 T 180 20 T 270 20 T 360 20" stroke="#1F7A45" stroke-width="2" fill="none"/>` + Array.from({ length: 17 }, (_, i) => `<circle cx="${i * 22.5}" cy="${20 + Math.abs(Math.sin(i * 0.7)) * 9}" r="2.6" fill="${['#D7262E', '#FFC93C', '#4DA3FF', '#FFFFFF'][i % 4]}"/>`).join('') : '';
  const tableau = niv(p, 'tableau') ? `<rect x="150" y="12" width="60" height="22" rx="3" fill="#05080D" stroke="#2B3A4E"/><text x="180" y="27.5" text-anchor="middle" class="sc-led">RIOZ ${p.dernierMatch ? p.dernierMatch.score.join('-') : '0-0'}</text>` : '';
  const sono = niv(p, 'sono') ? `<rect x="4" y="14" width="14" height="22" rx="2" fill="#0B1119"/><circle cx="11" cy="22" r="4" fill="#2B3A4E"/><circle cx="11" cy="31" r="2.5" fill="#2B3A4E"/><rect x="342" y="14" width="14" height="22" rx="2" fill="#0B1119"/><circle cx="349" cy="22" r="4" fill="#2B3A4E"/><circle cx="349" cy="31" r="2.5" fill="#2B3A4E"/>` : '';
  const buvette = niv(p, 'buvette') ? `<rect x="6" y="${yBalcon + 22}" width="52" height="24" rx="3" fill="#7B4FC9"/><text x="32" y="${yBalcon + 37}" text-anchor="middle" class="sc-mini">BUVETTE</text>` : '';
  const sol = yBalcon + 20;
  return `<svg class="salle" viewBox="0 0 360 ${haut || 200}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="La salle de Rioz : ${c.spectateurs || affluence(p)} spectateurs sur ${cap} places">
    <defs><linearGradient id="mur" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1A3357"/><stop offset="1" stop-color="#2D5A93"/></linearGradient>
      <linearGradient id="halo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF6D6" stop-opacity="0.35"/><stop offset="1" stop-color="#FFF6D6" stop-opacity="0"/></linearGradient></defs>
    <rect width="360" height="200" fill="url(#mur)"/>${lumieres}${guirlande}${tableau}${sono}${foule}
    <rect x="0" y="${yBalcon}" width="360" height="19" fill="#14202E"/>${bannieres}
    <rect x="0" y="${sol}" width="360" height="${200 - sol}" fill="#2D6BB5"/>
    <path d="M110 200 A70 ${Math.max(14, 200 - sol - 8)} 0 0 1 250 200" fill="#F07F2E" stroke="#fff" stroke-width="2"/>
    <path d="M60 200 A120 ${Math.max(20, 200 - sol + 6)} 0 0 1 300 200" fill="none" stroke="#fff" stroke-width="1.5" stroke-dasharray="7 5" opacity="0.6"/>
    <line x1="0" y1="${sol + 1}" x2="360" y2="${sol + 1}" stroke="#fff" stroke-width="1.5" opacity="0.7"/>${buvette}
  </svg>`;
}

// ---------- L'écran Club ----------
function ecranClub(vue) {
  vue = vue || 'salle';
  const c = P.club, h = humeurBureau(P), cap = capacite(P), prochain = matchDeLaJournee(P);
  const attendus = affluence(P, prochain && prochain.domicile ? prochain.adv : null);
  let corps = '';
  if (vue === 'salle') {
    corps = `<div class="chiffres club-chiffres"><div><b class="${c.budget < 0 ? 'rouge' : 'vert'}">${euros(c.budget)}</b><span>budget</span></div><div><b>${c.spectateurs || '-'}</b><span>spectateurs au dernier match (${cap} places)</span></div><div><b>${c.licencies}</b><span>licenciés</span></div></div>
      <section class="carte"><p class="surtitre">RÉPUTATION</p><i class="jauge-club"><i style="width:${Math.round(c.reputation)}%"></i></i><p class="aide-compo">${Math.round(c.reputation)} / 100 · les victoires, la tribune et le tableau d’affichage la font monter ; elle attire le public et les sponsors.</p></section>
      <section class="carte bureau ${h.cle}"><p class="surtitre">LE BUREAU · ${h.nom.toUpperCase()}</p><p class="texte">${esc(h.txt)} Objectif : <b>${esc(c.objectif.texte.toLowerCase())}</b>.</p><i class="jauge-club bureau"><i style="width:${Math.round(c.confiance)}%"></i></i></section>
      <h3>Installations</h3>${Object.entries(INSTALLATIONS).map(([k, inst]) => {
        const n = niv(P, k), max = inst.niveaux.length - 1, suiv = inst.niveaux[n + 1];
        return `<div class="inst"><div class="inst-tete"><b>${esc(inst.nom)}</b><span class="pips">${Array.from({ length: max }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span></div><p class="aide-compo">${esc(inst.effet)}${k === 'tribune' ? ` Aujourd’hui ${cap} places.` : ''}</p>
          ${suiv && n + 1 > niveauMaxDiv(P, k) ? `<span class="puce">niveau suivant en ${esc(NOMS_DIV[DIV_ORDRE[Math.min(3, n - 1)]] || 'division supérieure')}</span>` : suiv ? `<button type="button" class="chip ${c.budget < suiv.cout ? 'clair' : ''}" data-ameliorer="${k}" ${c.budget < suiv.cout ? 'disabled' : ''}>${n ? 'Améliorer' : 'Construire'} · ${euros(suiv.cout)}</button>` : '<span class="puce gain">au maximum</span>'}</div>`;
      }).join('')}`;
  }
  if (vue === 'finances') {
    const pt = c.dernierPoint, histo = c.historique.slice(-23), mn = Math.min(0, ...histo), mx = Math.max(...histo, 1);
    const pts = histo.map((v, i) => `${(i / Math.max(1, histo.length - 1) * 300 + 10).toFixed(1)},${(90 - (v - mn) / (mx - mn || 1) * 75).toFixed(1)}`).join(' ');
    corps = `<section class="carte"><p class="surtitre">BUDGET AU FIL DES SEMAINES</p><svg class="courbe" viewBox="0 0 320 100" role="img" aria-label="Évolution du budget"><polyline points="${pts}" fill="none" stroke="#FF7A1A" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>${mn < 0 ? `<line x1="0" x2="320" y1="${(90 - (0 - mn) / (mx - mn) * 75).toFixed(1)}" y2="${(90 - (0 - mn) / (mx - mn) * 75).toFixed(1)}" stroke="#D7262E" stroke-dasharray="4 4"/>` : ''}</svg><p class="chances"><b class="${c.budget < 0 ? 'rouge' : ''}">${euros(c.budget)}</b> aujourd’hui</p></section>
      ${pt ? `<section class="carte"><p class="surtitre">${pt.j ? `LE POINT DE LA SEMAINE ${pt.j}` : 'AVANT LA SAISON'}</p>${pt.lignes.map(l => `<div class="ligne-compte"><span>${esc(l.libelle)}</span><b class="${l.montant < 0 ? 'rouge' : 'vert'}">${l.montant > 0 ? '+' : ''}${euros(l.montant)}</b></div>`).join('')}<div class="ligne-compte total"><span>Total</span><b class="${pt.total < 0 ? 'rouge' : 'vert'}">${pt.total > 0 ? '+' : ''}${euros(pt.total)}</b></div></section>` : ''}
      <h3>Billetterie</h3><p class="aide-compo">${prochain && prochain.domicile ? `Samedi à Rioz : environ ${attendus} spectateurs attendus.` : 'Le prochain match est à l’extérieur.'} Plus de monde = plus d’ambiance et d’avantage du terrain.</p>
      <div class="choix-liste">${Object.entries(PRIX_PLACES).map(([k, x]) => { const sauv = c.prix; c.prix = k; const n = affluence(P, prochain && prochain.domicile ? prochain.adv : null); c.prix = sauv;
        return `<button type="button" class="opt ${c.prix === k ? 'on' : ''}" data-prix="${k}"><b>${x.prix} €</b><span>${esc(x.nom)} · ${n} spectateurs · billetterie ${euros(n * x.prix)}</span></button>`; }).join('')}</div>`;
  }
  if (vue === 'partenaires') {
    corps = `<h3>Sponsors <span class="a-repartir">${c.sponsors.length} / ${MAX_SPONSORS} banderoles</span></h3>
      ${c.sponsors.map(s => `<div class="talent sponsor"><b>${esc(s.nom)}</b><span>${euros(s.parSemaine)} / semaine · jusqu’à la J${Math.min(s.fin, NB_JOURNEES)}${s.condition ? ` · ${esc(s.condition.texte)}` : ''}</span></div>`).join('')}
      <p class="surtitre">OFFRES DU MOMENT</p>${c.offres.length ? c.offres.map(o => `<div class="inst"><div class="inst-tete"><b>${esc(o.nom)}</b><span class="vert">${euros(o.parSemaine)} / sem.</span></div><p class="aide-compo">${o.duree} semaines${o.condition ? ` · condition : ${esc(o.condition.texte)}` : ' · sans condition'}</p>
        <button type="button" class="chip" data-signer="${esc(o.id)}" ${c.sponsors.length >= MAX_SPONSORS ? 'disabled' : ''}>Signer</button></div>`).join('') : '<p class="texte">Pas d’offre pour l’instant : de nouvelles arrivent toutes les trois semaines.</p>'}
      <h3>Le staff</h3>${Object.entries(STAFF).map(([k, s]) => `<div class="inst"><div class="inst-tete"><b>${esc(s.nom)}</b><span>${euros(s.salaire)} / sem.</span></div><p class="aide-compo">${esc(s.effet)}</p>
        ${c.staff[k] ? `<button type="button" class="chip clair" data-conge="${k}">Se séparer (${euros(s.salaire * 2)})</button>` : `<button type="button" class="chip" data-embauche="${k}" ${c.budget < s.salaire * 4 ? 'disabled' : ''}>Embaucher</button>`}</div>`).join('')}`;
  }
  if (vue === 'vie') corps = vieClubHtml();
  coquille('club', `<div class="salle-cadre">${sceneSalle(P)}</div>
    <div class="seg" id="club-vue">${[['salle', 'La salle'], ['finances', 'Finances'], ['partenaires', 'Sponsors et staff'], ['vie', 'Vie du club']].map(([k, n]) => `<button type="button" data-v="${k}" class="${k === vue ? 'on' : ''}">${n}</button>`).join('')}</div>${corps}`);
  document.querySelectorAll('#club-vue button').forEach(b => b.onclick = () => ecranClub(b.dataset.v));
  const agir = (sel, f) => document.querySelectorAll(sel).forEach(b => b.onclick = () => { if (f(b)) { sauver(); ecranClub(vue); } });
  agir('[data-ameliorer]', b => ameliorer(P, b.dataset.ameliorer));
  agir('[data-prix]', b => choisirPrix(P, b.dataset.prix));
  agir('[data-signer]', b => signerSponsor(P, b.dataset.signer));
  agir('[data-embauche]', b => embaucher(P, b.dataset.embauche));
  agir('[data-conge]', b => congedier(P, b.dataset.conge));
  if (vue === 'vie') lierVieClub();
  if (!ouvert('installations')) document.querySelectorAll('[data-ameliorer]').forEach(b => { b.disabled = true; b.textContent = 'Bientôt'; });
  if (!ouvert('sponsors')) document.querySelectorAll('#club-vue [data-v="finances"], #club-vue [data-v="partenaires"]').forEach(b => { b.disabled = true; b.classList.add('verrou'); });
  guider('club');
}

// Des confettis pour une victoire (une seule fois, rien si l'animation est réduite)
function confettis() {
  son('fete');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const z = document.createElement('div'); z.className = 'confettis'; z.setAttribute('aria-hidden', 'true');
  z.innerHTML = Array.from({ length: 40 }, (_, i) => `<i style="left:${(i * 97) % 100}%;background:${['#FF7A1A', '#FFC93C', '#4DA3FF', '#2FA35E', '#FFFFFF'][i % 5]};animation-delay:${(i % 10) * 60}ms;animation-duration:${1600 + (i % 7) * 180}ms;transform:rotate(${i * 37}deg)"></i>`).join('');
  document.body.appendChild(z); setTimeout(() => z.remove(), 3200);
}
