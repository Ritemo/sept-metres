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
    if(coupe||r.right>W+1||r.left<-1) out.push(e.tagName+' '+e.textContent.trim().slice(0,40));
  });
  if(document.documentElement.scrollHeight>innerHeight+1) out.push('défilement : '+document.documentElement.scrollHeight+' > '+innerHeight);
  return out;
}"""
total = 0
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': LARG, 'height': 740})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(F); pg.wait_for_timeout(300)
    for nom in ['accueil']:
        pb = pg.evaluate(JS, ZOOM); total += len(pb)
        print(nom, 'ok' if not pb else pb)
    total += len(errs); [print('erreur JS', e) for e in errs]
    b.close()
print('TOTAL', total); sys.exit(1 if total else 0)
