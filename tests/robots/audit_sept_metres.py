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
    ecrans = [
        ('accueil', None),
        ('avant_match', "()=>lancerMatch()"),
        ('defense', "()=>ecranDefense()"),
        ('attaque', "()=>{ecranDefense(); ecranAttaque()}"),
        ('attaque_joueur', "()=>{ACTEUR='DC'; ecranAttaque()}"),
        ('attaque_plan_plein', "()=>{ACTEUR='ARG'; CH.plan=[{poste:'PIV',action:'ecran'},{poste:'DC',action:'passe'},{poste:'ARG',action:'suspension'}]; ecranAttaque()}"),
        ('fiche', "()=>ficheJoueur(auPoste(M.dom,'DC'))"),
        ('deroule', "()=>{document.querySelectorAll('.voile').forEach(v=>v.remove()); lancerSequence()}"),
        ('bilan', "()=>{ecranBilan(M.sequences[M.sequences.length-1])}"),
        ('mi_temps', "()=>{while(M.seq<3) jouerSequence(M); ecranBilan(M.sequences[2])}"),
        ('resume', "()=>{while(!matchFini(M)) jouerSequence(M); ecranResume()}"),
    ]
    for nom, js in ecrans:
        if js: pg.evaluate(js); pg.wait_for_timeout(350)
        pg.screenshot(path=f'/tmp/audit_sm/{LARG}_{nom}.png')
        pb = pg.evaluate(JS, ZOOM); total += len(pb)
        print(nom, 'ok' if not pb else pb)
        if ZOOM != 1: pg.evaluate("()=>document.querySelectorAll('[style]').forEach(e=>e.style.fontSize='')")
    # Un match complet joué au doigt : accueil, coup d'envoi, 6 fois défense puis attaque puis bilan, résumé
    pg.evaluate("()=>afficherAccueil()"); pg.click('#jouer'); pg.click('#go')
    for k in range(6):
        pg.click('#ok'); pg.click('#go'); pg.click('#der'); pg.wait_for_selector('.gros', timeout=15000); pg.click('#ok')
    pg.wait_for_timeout(200)
    fin = pg.evaluate("()=>({fini: matchFini(M), titre: document.querySelector('h2').textContent, seq: M.sequences.length})")
    ok_fin = fin['fini'] and fin['seq'] == 6 and fin['titre'] in ('Victoire', 'Défaite', 'Match nul')
    print('match complet au doigt', 'ok' if ok_fin else fin); total += 0 if ok_fin else 1
    # Le prototype « temps forts » joué en entier, animations réelles
    pg.evaluate("()=>afficherAccueil()"); pg.click('#proto'); pg.click('#pt-go')
    for etape in range(15):
        pg.wait_for_selector('.pt-opt, #pt-suite, #pt-re', timeout=15000); pg.wait_for_timeout(200)
        if pg.query_selector('#pt-re'): break
        pb = pg.evaluate(JS, 1); total += len(pb)
        if pb: print('prototype', pb)
        h = pg.query_selector('#pt-suite') or pg.query_selector('.pt-opt >> nth=1')
        h.click(); pg.wait_for_function("e => !e.isConnected", arg=h, timeout=15000)
    ok_p = bool(pg.query_selector('#pt-re'))
    print('prototype joué en entier', 'ok' if ok_p else 'BLOQUÉ'); total += 0 if ok_p else 1
    total += len(errs); [print('erreur JS', e) for e in errs]
    b.close()
print('TOTAL', total); sys.exit(1 if total else 0)
