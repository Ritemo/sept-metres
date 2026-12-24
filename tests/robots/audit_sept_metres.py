# Audit des textes de Sept Mètres : rien de tronqué, coupé ou hors écran (écran étroit, police agrandie)
import pathlib, sys
from playwright.sync_api import sync_playwright
F = pathlib.Path(__file__).resolve().parents[2].joinpath('docs', 'index.html').as_uri()
LARG = int(sys.argv[1]) if len(sys.argv) > 1 else 390
ZOOM = float(sys.argv[2]) if len(sys.argv) > 2 else 1.0
JS = """Z=>{
  if(Z!==1) document.querySelectorAll('body *').forEach(e=>{ if(![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())) return; e.style.fontSize=(parseFloat(getComputedStyle(e).fontSize)*Z).toFixed(1)+'px'; });
  const out=[], W=innerWidth;
  document.querySelectorAll('body *').forEach(e=>{
    if(!e.offsetParent) return; const cs=getComputedStyle(e);
    if(![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())) return;
    const r=e.getBoundingClientRect();
    const coupe=(e.scrollWidth>e.clientWidth+1&&cs.overflowX!=='visible')||(e.scrollHeight>e.clientHeight+2&&cs.overflowY==='hidden')||cs.textOverflow==='ellipsis'&&e.scrollWidth>e.clientWidth;
    let defile=false; for(let a=e.parentElement;a;a=a.parentElement){ const o=getComputedStyle(a).overflowX; if(o==='auto'||o==='scroll'){defile=true;break;} }
    if(coupe||(!defile&&(r.right>W+1||r.left<-1))) out.push(e.tagName+' '+e.textContent.trim().slice(0,40));
  });
  if(document.documentElement.scrollHeight>innerHeight+1) out.push('défilement : '+document.documentElement.scrollHeight+' > '+innerHeight);
  return out;
}"""
total = 0
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': LARG, 'height': 740})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(F); pg.wait_for_timeout(300)
    import os; os.makedirs('/tmp/audit_sm', exist_ok=True)
    def regarde(nom):
        pg.screenshot(path=f'/tmp/audit_sm/{LARG}_{nom}.png')
        pb = pg.evaluate(JS, ZOOM); print(nom, 'ok' if not pb else pb)
        if ZOOM != 1: pg.evaluate("()=>document.querySelectorAll('[style]').forEach(e=>{ if(e.id!=='tf-barre' && e.id!=='tf-aig' && !e.classList.contains('vert')) e.style.fontSize=''; })")
        return len(pb)
    total += regarde('accueil')
    # Contre-attaque jouée en entier : attraper à deux mains au bon moment, bonne finition, déclencher
    pg.click('#tf'); pg.wait_for_selector('#tf-pret'); total += regarde('tf_intro'); pg.click('#tf-pret'); pg.wait_for_selector('#m2'); total += regarde('tf_relance')
    # appui déclenché dans la page, à l'instant voulu (le clic piloté de l'extérieur a trop de latence)
    pg.evaluate("()=>new Promise(r=>{const f=()=>{ if(TF.arrivee && performance.now()>=TF.arrivee-20){ document.getElementById('m2').dispatchEvent(new PointerEvent('pointerdown')); r(); } else requestAnimationFrame(f); }; f(); })")
    pg.wait_for_selector('[data-g], #tf-re', timeout=15000); pg.wait_for_timeout(150)
    if pg.query_selector('[data-g]'):
        total += regarde('tf_finition')
        bon = pg.evaluate("()=>TF.gardien.bon"); pg.click(f'[data-g="{bon}"]')
        pg.wait_for_selector('#tf-go'); total += regarde('tf_saut'); pg.click('#tf-go')
    pg.wait_for_selector('#tf-re', timeout=15000); total += regarde('tf_resultat')
    ok_tf = pg.evaluate("()=>!!document.querySelector('.tf-res')")
    print('contre-attaque jouée en entier', 'ok' if ok_tf else 'BLOQUÉE'); total += 0 if ok_tf else 1
    # Les autres temps forts, chacun joué jusqu'au bout (boutons touchés dès qu'ils apparaissent)
    def jouer_tf():
        if pg.query_selector('#tf-pret'): pg.click('#tf-pret'); pg.wait_for_timeout(80)
        if pg.query_selector('#m2'):
            pg.evaluate("()=>new Promise(r=>{const f=()=>{ if(TF.arrivee && performance.now()>=TF.arrivee-20){ document.getElementById('m2').dispatchEvent(new PointerEvent('pointerdown')); r(); } else requestAnimationFrame(f); }; f(); })")
        for _ in range(200):
            if pg.query_selector('#tf-reprendre, #tf-re'): return
            el = pg.query_selector('#tf-bas [data-c], #tf-bas [data-g], #tf-go')
            if el:
                try: el.click(timeout=800)
                except Exception: pass
            pg.wait_for_timeout(100)
    for g in pg.evaluate("()=>Object.keys(JEUX_TF).filter(g=>g!=='contre_attaque')"):
        pg.evaluate("g=>{ TFX = 2.5; window.__tf = null; lancerTempsFort(g, { score:[12,11], adv:'LUR', minute:41, joueur:{nom:'Bourgeois', note:66}, advNom:'Faivre (n°9)', passeur:'Lucas', fin:r=>{ window.__tf = r; } }); }", g)
        pg.wait_for_selector('#tf-pret', timeout=15000); total += regarde('tf_' + g + '_intro'); pg.click('#tf-pret')
        pg.wait_for_selector('#tf-bas [data-c], #tf-go', timeout=15000); pg.wait_for_timeout(250); total += regarde('tf_' + g)
        jouer_tf(); pg.wait_for_selector('#tf-reprendre', timeout=15000); total += regarde('tf_' + g + '_fin'); pg.click('#tf-reprendre')
        fini = pg.evaluate("()=>window.__tf !== null")
        print(f'temps fort {g} joué en entier', 'ok' if fini else 'BLOQUÉ'); total += 0 if fini else 1
    pg.evaluate("()=>{ TFX = 1; }")
    # Match en récit joué en entier : avant-match, fil, banc, situation, temps fort joué, mi-temps, gazette
    pg.goto(F + '?graine=2024'); pg.wait_for_timeout(300)
    pg.click('#jouer'); pg.wait_for_selector('#coup-envoi'); total += regarde('avant_match')
    pg.click('#coup-envoi'); pg.evaluate("()=>{ TFX = 8; }")
    vus = set(); tf_joue = False
    for _ in range(3000):
        pg.wait_for_timeout(60)
        if pg.query_selector('.gz-tete'): break
        if pg.query_selector('#cc-reprendre'): pg.click('#cc-reprendre'); continue
        if pg.query_selector('#tf-reprendre') and not pg.query_selector('#tf-jouer'):
            pg.wait_for_timeout(150)
            if 'fort' not in vus: vus.add('fort'); total += regarde('moment_fort_amical')
            pg.click('#tf-reprendre'); continue
        if pg.query_selector('#sit'):
            pg.wait_for_timeout(350)
            if 'sit' not in vus: vus.add('sit'); total += regarde('situation')
            pg.click('#sit .sit-opt:not([disabled])'); continue
        if pg.query_selector('#tf-jouer'):
            if not tf_joue:
                tf_joue = True; pg.wait_for_timeout(300); total += regarde('alerte_temps_fort'); pg.click('#tf-jouer')
                pg.wait_for_selector('#tf-canvas'); jouer_tf()
                pg.wait_for_selector('#tf-reprendre', timeout=15000); total += regarde('tf_dans_le_match'); pg.click('#tf-reprendre'); pg.wait_for_selector('#fil')
            else: pg.click('#tf-passer')
            continue
        if pg.query_selector('#reprendre'):
            pg.wait_for_timeout(300); total += regarde('mi_temps'); pg.click('#reprendre'); continue
        if 'banc' not in vus and pg.evaluate("()=>M.d.t>900 && !M.d.attente"):
            pg.evaluate("()=>{ M.pause = true; }"); pg.wait_for_timeout(400)
            if pg.query_selector('#sit, #mi-temps, #tf-jouer'): pg.evaluate("()=>{ M.pause = false; }"); continue
            vus.add('banc'); total += regarde('match_direct')
            pg.click('[data-o="joueurs"]'); pg.wait_for_timeout(200); total += regarde('onglet_joueurs'); pg.click('[data-o="fil"]')
            for bt, nom in (('#b-tm', 'fiche_temps_mort'), ('#b-chg', 'fiche_changer'), ('#b-def', 'fiche_defense'), ('#b-cons', 'fiche_consigne')):
                if pg.query_selector('#sit, #mi-temps, #tf-jouer'): break
                pg.click(bt); pg.wait_for_timeout(300)
                if not pg.query_selector('#fiche-banc'): break
                total += regarde(nom)
                if nom == 'fiche_changer':
                    pg.click('#fiche-banc .terrain-j'); pg.wait_for_timeout(150); total += regarde('fiche_changer_banc')
                    pg.click('#fiche-banc .banc-j:not([disabled])'); pg.wait_for_timeout(150)
                    reste = bool(pg.query_selector('#fiche-banc .chg-fait'))
                    print('changement fait, fiche restée ouverte', 'ok' if reste else 'BLOQUÉ'); total += 0 if reste else 1
                    pg.click('#fermer')
                else: pg.click('#fiche-banc .opt:not(.on)')
                pg.evaluate("()=>{ M.pause = true; }")
            pg.evaluate("()=>{ M.pause = false; }")
    ok_gz = bool(pg.query_selector('.gz-tete'))
    print('match joué jusqu’à la gazette', 'ok' if ok_gz else 'BLOQUÉ', '· temps fort joué' if tf_joue else '· pas de temps fort', '· situation' if 'sit' in vus else '· pas de situation')
    total += 0 if ok_gz else 1
    if ok_gz: total += regarde('gazette')
    # Une semaine de la saison : lundi au club, deux séances (un mini-jeu montré, puis terminé seul), préparation, match joué, bilan, onglets
    # Le tutoriel de la présaison, suivi de bout en bout : chaque bulle, chaque toucher guidé, les deux semaines et les premières journées
    pg.goto(F); pg.wait_for_timeout(300); pg.click('#continuer'); pg.wait_for_selector('#tuto'); pg.evaluate("()=>{ MJ_AUTO = true; TFX = 12; }")
    bulles = 0; captures = {1: 'tuto_bienvenue', 6: 'tuto_club', 20: 'tuto_minijeu', 30: 'tuto_compo', 38: 'tuto_match', 50: 'tuto_buvette'}; dernier = None
    for _ in range(5000):
        pg.wait_for_timeout(40)
        if pg.evaluate("()=>P.tuto.fini") and not pg.query_selector('#tuto'): break
        if pg.query_selector('#tuto'):
            t = pg.inner_text('.tuto-bulle p')
            if t != dernier:
                dernier = t; bulles += 1
                if bulles in captures: pg.wait_for_timeout(300); total += regarde(captures[bulles])
            if pg.query_selector('#tuto-ok'): pg.click('#tuto-ok'); continue
            r = pg.evaluate("()=>{const t=document.querySelector('.tuto-trou'); if(!t) return null; const b=t.getBoundingClientRect(); return [b.x+b.width/2,b.y+b.height/2]}")
            if r: pg.mouse.click(r[0], r[1])
            continue
        pg.wait_for_timeout(120)
        if pg.query_selector('#tuto'): continue
        fait = False
        for sel in ['#presentation-go', '#tf-reprendre', '#tf-pret', '#cc-reprendre', '#sit .sit-opt:not([disabled])', '#tf-passer', '#reprendre', '#mj-go', '#suite', '#valider', '.seance[data-k="recup"]', '#cta', '[data-nav="semaine"]']:
            el = pg.query_selector(sel)
            if el and el.is_visible() and el.is_enabled():
                try: el.click(timeout=1500)
                except Exception: pass
                fait = True; break
    tuto = pg.evaluate("()=>({fini: P.tuto.fini, manque: TUTO.filter(e => !e.libre && !P.tuto.faits[e.id]).map(e => e.id), ouvert: OUVERTURES.every(k => P.debloque[k]), j: P.journee})")
    ok_tuto = tuto['fini'] and not tuto['manque'] and tuto['ouvert'] and bulles >= 45
    print('tutoriel suivi jusqu’au bout', 'ok' if ok_tuto else 'BLOQUÉ', f'({bulles} bulles, journée {tuto["j"]})', tuto['manque'])
    total += 0 if ok_tuto else 1
    pg.evaluate("()=>{ MJ_AUTO = false; TFX = 1; }")
    # Une nouvelle partie, tutoriel passé : la semaine complète de la J1
    pg.goto(F); pg.wait_for_timeout(300); pg.click('#nouvelle'); pg.click('#nouvelle'); pg.wait_for_selector('#tuto-passer'); pg.click('#tuto-passer')
    pg.evaluate("()=>{ while (P.journee < 1) { if (P.jour === 4) appliquerMatch(P, simulerMatchRioz(P)); jourSuivant(P); } sauver(); ecranSemaine(); }")
    pg.wait_for_selector('.jours'); total += regarde('semaine_lundi')
    pg.click('#cta'); pg.click('#cta'); pg.wait_for_selector('.seance'); total += regarde('seances')
    pg.click('[data-k="gardien"]'); pg.wait_for_selector('#mj-go'); total += regarde('mini_jeu_intro')
    pg.click('#mj-go'); pg.wait_for_timeout(900); total += regarde('mini_jeu_en_cours')
    pg.wait_for_selector('#suite', timeout=60000); total += regarde('seance_resultat'); pg.click('#suite')
    pg.evaluate("()=>{ MJ_AUTO = true; }")
    pg.click('#cta'); pg.click('[data-k="defense"]'); pg.click('#mj-go'); pg.wait_for_selector('#suite', timeout=20000); pg.click('#suite')
    pg.click('#cta'); pg.wait_for_selector('.demi-terrain'); total += regarde('preparation')
    pg.click('.pion[data-poste="PIV"]'); pg.wait_for_timeout(250); total += regarde('choix_poste'); pg.click('#fermer')
    pg.click('#valider'); pg.wait_for_selector('#simuler'); total += regarde('semaine_samedi')
    pg.click('#cta'); pg.wait_for_selector('#presentation-go'); total += regarde('presentation_equipes'); pg.click('#presentation-go'); pg.wait_for_selector('#fil'); pg.evaluate("()=>{ TFX = 12; }")
    vu_fort = False
    for _ in range(3000):
        pg.wait_for_timeout(50)
        if pg.query_selector('.gz-tete'): break
        try:
            if pg.query_selector('#cc-reprendre'): pg.click('#cc-reprendre', timeout=3000); continue
            if pg.query_selector('#sit'): pg.wait_for_timeout(300); pg.click('#sit .sit-opt:not([disabled])', timeout=3000); continue
            if pg.query_selector('#tf-passer'): pg.click('#tf-passer', timeout=3000); continue
            if pg.query_selector('#tf-reprendre'): pg.wait_for_timeout(150); total += 0 if vu_fort else regarde('moment_fort'); vu_fort = True; pg.click('#tf-reprendre', timeout=3000); continue
        except Exception: continue
        if pg.query_selector('#reprendre'): pg.wait_for_timeout(300); pg.click('#reprendre'); continue
    ok_bilan = bool(pg.query_selector('.gz-tete') and pg.query_selector('#suite'))
    print('match de championnat joué jusqu’au bilan', 'ok' if ok_bilan else 'BLOQUÉ'); total += 0 if ok_bilan else 1
    if ok_bilan:
        total += regarde('bilan_dimanche'); pg.click('#suite'); pg.wait_for_timeout(200)
        pg.click('[data-nav="club"]'); pg.wait_for_selector('.salle-cadre'); total += regarde('club_salle')
        pg.click('[data-v="finances"]'); pg.wait_for_timeout(200); total += regarde('club_finances')
        pg.click('[data-v="partenaires"]'); pg.wait_for_timeout(200); total += regarde('club_partenaires')
        if pg.query_selector('[data-signer]:not([disabled])'): pg.click('[data-signer]:not([disabled])'); pg.wait_for_timeout(200)
        ok_club = pg.evaluate("()=>P.club.sponsors.length>=1 && P.club.dernierPoint!==null")
        print('club géré', 'ok' if ok_club else 'BLOQUÉ'); total += 0 if ok_club else 1
        for o in ('effectif', 'classement', 'moi'):
            pg.click(f'[data-nav="{o}"]'); pg.wait_for_timeout(250); total += regarde('onglet_' + o)
        pg.click('[data-nav="classement"]'); pg.click('[data-v="resultats"]'); total += regarde('classement_resultats'); pg.click('[data-v="buteurs"]'); total += regarde('classement_buteurs')
        pg.click('[data-nav="effectif"]'); pg.click('.eff[data-id="r2"]'); pg.wait_for_timeout(250); total += regarde('fiche_joueur')
        # Coupe de France : semaine de coupe, préparation, bilan avec tirs au but, parcours, puis deux matchs le même jour
        pg.evaluate("()=>{ let g = 0; while (!matchDuWeekend(P).coupe && g++ < 80) { if (P.jour === 4) appliquerMatch(P, simulerMatchRioz(P)); jourSuivant(P); } sauver(); ecranSemaine(); }")
        pg.wait_for_selector('.tag-coupe'); total += regarde('coupe_semaine')
        pg.evaluate("()=>{ while (P.jour < 3) jourSuivant(P); ecranPrepa(); }"); total += regarde('coupe_preparation')
        pg.evaluate("()=>{ jourSuivant(P); const d = simulerMatchRioz(P); d.score = [27, 27]; appliquerMatch(P, d); sauver(); ecranBilan(); }"); pg.wait_for_timeout(200); total += regarde('coupe_bilan_tirs_au_but')
        pg.evaluate("()=>ecranClassement('coupe')"); total += regarde('coupe_parcours')
        pg.evaluate("()=>{ if (P.coupe.elimine) { P.coupe.elimine = false; P.coupe.tour++; tirerAdversaire(P); } let g = 0; while (!(matchDuWeekend(P).coupe && matchDuWeekend(P).tour.id === 't16') && g++ < 200) { if (P.jour === 4) { const d = simulerMatchRioz(P); if (matchDuWeekend(P).coupe) d.score = [30, 24]; appliquerMatch(P, d); } jourSuivant(P); } while (P.jour < 4) jourSuivant(P); const d = simulerMatchRioz(P); d.score = [29, 25]; appliquerMatch(P, d); ecranBilan(); }")
        total += regarde('coupe_bilan_enchainer'); pg.click('#suite'); pg.wait_for_timeout(300)
        if not pg.query_selector('.tag-coupe'): pg.click('[data-nav="semaine"]')  # une montée de niveau passe d'abord par Moi
        pg.wait_for_selector('.tag-coupe'); total += regarde('coupe_deuxieme_match')
        # Carrière : fin de saison avec barrage, puis saison 2 en Excellence et son classement
        pg.evaluate("()=>{ let g = 0; while (!P.finie && g++ < 400) { if (P.jour === 4) appliquerMatch(P, simulerMatchRioz(P)); jourSuivant(P); } P.club.installations.tribune = 1; const ids = classementTrie(P).map(c => c.id).filter(i => i !== 'rioz'); ids.splice(1, 0, 'rioz'); ids.forEach((id, k) => P.classement[id].Pts = 99 - k); P.finSaison = finDeSaison(P); sauver(); ecranSemaine(); }")
        pg.wait_for_selector('#barrage-jouer'); total += regarde('fin_saison_barrage')
        pg.click('#barrage-simuler'); pg.wait_for_selector('#barrage-jouer'); total += regarde('barrage_retour')
        pg.click('#barrage-jouer'); pg.wait_for_selector('#presentation-go'); pg.click('#presentation-go'); pg.wait_for_selector('#fil')
        pg.evaluate("()=>{ TFX = 12; M.vitesse = 8; }"); pg.wait_for_timeout(400)
        vu_cumul = False
        for _ in range(4000):
            pg.wait_for_timeout(40)
            if pg.query_selector('#saison-suivante'): break
            try:
                if not vu_cumul and pg.evaluate("()=>/CUMUL/.test((document.getElementById('led-info')||{}).textContent||'')"): vu_cumul = True; total += regarde('barrage_direct_cumul')
                pg.evaluate("()=>{ if (M.d && !M.d.fini && !M.d.attente && M.d.t < 3000) M.d.t = Math.max(M.d.t, 1500); }")
                for sel in ['#tf-reprendre', '#tf-passer', '#tf-pret', '#tf-bas [data-c]', '#tf-bas [data-g]', '#tf-go', '#sit .sit-opt:not([disabled])', '#tuto-ok', '#reprendre', '#cc-reprendre', '#fiche-fermer']:
                    if pg.query_selector(sel): pg.click(sel, timeout=2000); break
            except Exception: pass
        ok_b = pg.evaluate("()=>!!(P.finSaison && P.finSaison.barrage && P.finSaison.barrage.retour && P.finSaison.issue !== 'barrage')")
        print('barrage joué en direct jusqu’au bout', 'ok' if ok_b and vu_cumul else 'BLOQUÉ'); total += 0 if ok_b and vu_cumul else 1
        total += regarde('barrage_fini')
        pg.evaluate("()=>{ P.finSaison = Object.assign(finDeSaison(P), { issue: 'monte', divSuivante: 'exc', barrage: null }); ecranSemaine(); }"); pg.wait_for_selector('#saison-suivante'); total += regarde('fin_saison_montee')
        pg.click('#saison-suivante'); pg.wait_for_timeout(300)
        ok_s2 = pg.evaluate("()=>P.saison === 2 && P.division === 'exc' && document.querySelector('.bc-nom span').textContent.includes('Excellence') === false && document.body.textContent.includes('Présaison')")
        print('saison 2 en Excellence', 'ok' if ok_s2 else 'BLOQUÉ'); total += 0 if ok_s2 else 1; total += regarde('saison2_semaine')
        pg.evaluate("()=>{ while (P.journee < 2) { if (P.jour === 4) appliquerMatch(P, simulerMatchRioz(P)); jourSuivant(P); } ecranClassement(); }"); pg.wait_for_timeout(200); total += regarde('saison2_classement')
        # La vie du club : projet du président, mur du club, messages, mercato, jeunes, décisions d'héritage
        pg.evaluate("()=>ecranClub('vie')"); pg.wait_for_selector('.projet'); total += regarde('club_vie_projet')
        pg.evaluate("()=>{ const m = document.querySelector('.mur'); if (m) m.scrollIntoView(); }"); total += regarde('club_vie_mur')
        pg.evaluate("()=>{ ecranSemaine(); }"); pg.wait_for_timeout(150)
        if pg.query_selector('#vers-messages'):
            pg.click('#vers-messages'); pg.wait_for_selector('.fiche-messages'); total += regarde('messages')
            if pg.query_selector('.fiche-messages [data-m]'): pg.click('.fiche-messages [data-m]'); pg.wait_for_timeout(150); total += regarde('message_repondu')
            pg.click('.fiche-messages #fermer')
        for v in ['mercato', 'jeunes']:
            pg.evaluate(f"()=>ecranEffectif('{v}')"); pg.wait_for_timeout(200); total += regarde('effectif_' + v)
        pg.evaluate("()=>{ const h = initHeritage(P); const j = P.joueurs.find(x => !x.moi); h.aProposer.push({ nom: j.prenom + ' ' + j.nom, num: 99 }); h.legendes.push({ nom: j.prenom + ' ' + j.nom, num: 99, saisons: 5, buts: 210, depart: 1 }); P.saison = Math.max(P.saison, 4); ecranSemaine(); }")
        pg.wait_for_selector('[data-maillot]'); total += regarde('heritage_decisions')
        pg.click('[data-maillot=\"1\"]'); pg.wait_for_selector('[data-salle]'); pg.click('[data-salle]'); pg.wait_for_timeout(200)
        ok_h = pg.evaluate("()=>P.heritage.maillots.length === 1 && !!P.heritage.salle")
        print('maillot retiré et salle baptisée', 'ok' if ok_h else 'BLOQUÉ'); total += 0 if ok_h else 1
        pg.evaluate("()=>{ P.club.prochainEvenement = 0; P.club.budget = Math.max(P.club.budget, 2000); ecranClub('vie'); }"); pg.click('[data-ev=\"choucroute\"]'); pg.wait_for_selector('[data-opt]'); total += regarde('evenement_prep')
        pg.click('[data-opt=\"1\"]'); pg.wait_for_timeout(2500); total += regarde('evenement_soiree')
        pg.click('#ev-suite'); pg.wait_for_selector('#ev-bilan:not(.cache)'); pg.wait_for_timeout(500); total += regarde('evenement_bilan')
        pg.click('#ev-suite'); pg.wait_for_selector('#repas'); pg.click('#repas'); pg.wait_for_selector('#ev-suite'); pg.click('#ev-suite'); pg.wait_for_timeout(400); total += regarde('repas_benevoles')
        pg.evaluate("()=>ecranClub('vie')"); pg.wait_for_selector('.maillot-retire'); pg.evaluate("()=>document.querySelector('.mur').scrollIntoView()"); total += regarde('club_vie_maillot')
    total += len(errs); [print('erreur JS', e) for e in errs]
    b.close()
print('TOTAL', total); sys.exit(1 if total else 0)
