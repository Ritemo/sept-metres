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
    pg.click('#tf'); pg.wait_for_selector('#m2'); total += regarde('tf_relance')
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
    total += len(errs); [print('erreur JS', e) for e in errs]
    b.close()
print('TOTAL', total); sys.exit(1 if total else 0)
