// Le son du jeu, entièrement synthétisé (Web Audio, aucun fichier à télécharger) :
// sifflet, sirène, clameur sur un but de Rioz, soupir de la salle, parade, filet, petite fanfare, ambiance de salle en match.
// Coupable à tout moment (bouton haut-parleur), réglage gardé dans le téléphone.

const SON = { ctx: null, maitre: null, bruit: null, ambiance: null, actif: smLire('son', true) !== false };
function sonPret() {
  if (!SON.actif) return null;
  try {
    if (!SON.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      SON.ctx = new AC(); SON.maitre = SON.ctx.createGain(); SON.maitre.gain.value = 0.8; SON.maitre.connect(SON.ctx.destination);
      const n = SON.ctx.sampleRate * 2, buf = SON.ctx.createBuffer(1, n, SON.ctx.sampleRate), d = buf.getChannelData(0);
      let b = 0; for (let i = 0; i < n; i++) { b = 0.97 * b + 0.03 * (Math.random() * 2 - 1); d[i] = b * 6 + (Math.random() * 2 - 1) * 0.15; } // bruit grave, plus doux qu'un bruit blanc
      SON.bruit = buf;
    }
    if (SON.ctx.state === 'suspended') SON.ctx.resume();
    return SON.ctx;
  } catch (e) { return null; }
}
// Le navigateur n'autorise le son qu'après un premier toucher
document.addEventListener('pointerdown', () => { sonPret(); }, { once: true, capture: true });

function enveloppe(g, t, attaque, tenue, chute, niveau) {
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(niveau, t + attaque);
  g.gain.setValueAtTime(niveau, t + attaque + tenue); g.gain.exponentialRampToValueAtTime(0.0001, t + attaque + tenue + chute);
}
function osc(type, f, t, duree, niveau, sortie) {
  const c = SON.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
  enveloppe(g, t, 0.01, Math.max(0, duree - 0.08), 0.07, niveau); o.connect(g); g.connect(sortie || SON.maitre); o.start(t); o.stop(t + duree + 0.05); return o;
}
function bruitFiltre(t, duree, type, freq, q, niveau, attaque) {
  const c = SON.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = SON.bruit; s.loop = true; f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
  enveloppe(g, t, attaque || 0.02, duree * 0.4, duree * 0.6, niveau); s.connect(f); f.connect(g); g.connect(SON.maitre); s.start(t); s.stop(t + duree + 0.1); return f;
}
const SONS = {
  clic: t => osc('sine', 1400, t, 0.03, 0.03),
  sifflet: (t, long) => { // un sifflet d'arbitre : deux notes aiguës qui roulent
    const d = long ? 1.1 : 0.45;
    for (const f of [2900, 3150]) { const o = osc('sine', f, t, d, 0.06); const l = SON.ctx.createOscillator(), lg = SON.ctx.createGain(); l.frequency.value = 28; lg.gain.value = 90; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + d + 0.05); }
  },
  sirene: t => { const c = SON.ctx, f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1400; f.connect(SON.maitre); for (const fr of [233, 311]) osc('sawtooth', fr, t, 1.2, 0.07, f); },
  but: t => { // la salle explose, petite corne
    const f = bruitFiltre(t, 2.2, 'bandpass', 900, 0.7, 0.5, 0.15); f.frequency.linearRampToValueAtTime(1500, t + 0.6);
    for (const [k, fr] of [[0, 392], [0.18, 523]]) osc('square', fr, t + 0.25 + k, 0.35, 0.025);
  },
  butContre: t => { const f = bruitFiltre(t, 1.1, 'lowpass', 500, 0.5, 0.22, 0.1); f.frequency.linearRampToValueAtTime(250, t + 1); },
  arret: t => { osc('sine', 140, t, 0.12, 0.25); const f = bruitFiltre(t + 0.08, 1.4, 'bandpass', 600, 0.8, 0.3, 0.25); f.frequency.linearRampToValueAtTime(1100, t + 0.9); },
  filet: t => { bruitFiltre(t, 0.3, 'highpass', 2500, 0.6, 0.25, 0.005); osc('sine', 110, t, 0.1, 0.2); },
  tir: t => osc('sine', 90, t, 0.1, 0.3),
  foule: t => { const f = bruitFiltre(t, 2.4, 'bandpass', 800, 0.6, 0.3, 0.6); f.frequency.linearRampToValueAtTime(1200, t + 1.8); },
  fete: t => [523, 659, 784, 1047].forEach((f, i) => osc('triangle', f, t + i * 0.11, 0.25, 0.08))
};
function son(nom, opt) {
  const c = sonPret(); if (!c || !SONS[nom]) return;
  try { SONS[nom](c.currentTime + 0.01, opt); } catch (e) { }
}
// L'ambiance de la salle pendant le match : un brouhaha qui respire
function ambianceSalle(on) {
  const c = on ? sonPret() : SON.ctx;
  if (!c) return;
  if (on && !SON.ambiance) {
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain();
    s.buffer = SON.bruit; s.loop = true; f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 0.4;
    g.gain.value = 0.0001; g.gain.exponentialRampToValueAtTime(0.06, c.currentTime + 1.5);
    l.frequency.value = 0.15; lg.gain.value = 0.02; l.connect(lg); lg.connect(g.gain);
    s.connect(f); f.connect(g); g.connect(SON.maitre); s.start(); l.start();
    SON.ambiance = { s, g, l };
  } else if (!on && SON.ambiance) {
    const a = SON.ambiance; SON.ambiance = null;
    try { a.g.gain.cancelScheduledValues(c.currentTime); a.g.gain.setValueAtTime(a.g.gain.value || 0.05, c.currentTime); a.g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.8); a.s.stop(c.currentTime + 0.9); a.l.stop(c.currentTime + 0.9); } catch (e) { }
  }
}
function basculerSon() {
  SON.actif = !SON.actif; smEcrire('son', SON.actif);
  if (!SON.actif) { ambianceSalle(false); if (SON.ctx) SON.ctx.suspend(); } else { sonPret(); son('clic'); }
  document.querySelectorAll('.bt-son').forEach(b => { b.textContent = SON.actif ? '🔊' : '🔇'; b.setAttribute('aria-label', SON.actif ? 'Couper le son' : 'Mettre le son'); });
}
const boutonSon = cls => `<button type="button" class="bt-son ${cls || ''}" aria-label="${SON.actif ? 'Couper le son' : 'Mettre le son'}">${SON.actif ? '🔊' : '🔇'}</button>`;
document.addEventListener('click', e => {
  if (e.target.closest('.bt-son')) { basculerSon(); return; }
  if (e.target.closest('button:not([data-c]):not(#tf-go)')) son('clic'); // un tic discret sur les boutons, pas sur ceux des temps forts
});
