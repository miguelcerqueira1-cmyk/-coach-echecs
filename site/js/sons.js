// Sons et vibrations, fabriqués par le navigateur (Web Audio) : aucun fichier à télécharger,
// aucune licence. Réglages ⚙ « Sons » et « Vibrations » (reglages:v1.sons / .vibrations, activés
// par défaut). Le premier son n'est possible qu'après un geste de l'utilisateur (règle des navigateurs). Matière : verre (défaut) ou bois (échiquiers Érable / Noyer).
import { loadSettings } from './storage.js';

let ctx = null;
let reglages = null;
export function rechargerReglagesSons() { reglages = null; }
const actifs = () => { reglages ??= loadSettings(); return reglages; };

let sortie = null;
let bruit = null;

function audio() {
  if (!ctx) {
    const C = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!C) return null;
    try {
      ctx = new C();
      // Sortie commune adoucie : rien de strident.
      sortie = ctx.createBiquadFilter();
      sortie.type = 'lowpass';
      sortie.frequency.value = 3200;
      sortie.Q.value = 0.5;
      sortie.connect(ctx.destination);
    } catch { ctx = null; return null; }
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

// Matière des sons d'après l'échiquier affiché : bois (Érable, Noyer), verre sinon (défaut).
const BOIS = new Set(['erable', 'noyer']);
export const matiereSons = (board = globalThis.document?.documentElement?.dataset?.board) => (BOIS.has(board) ? 'bois' : 'verre');

// Partiel sinusoïdal amorti.
function ton(f, dur, vol, at = 0, type = 'sine') {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + at;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(sortie);
  o.start(t);
  o.stop(t + dur + 0.05);
}

// Petit bruit filtré : le contact de la pièce.
function choc(freq, q, dur, vol, at = 0) {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + at;
  if (!bruit) {
    bruit = a.createBuffer(1, Math.floor(a.sampleRate * 0.5), a.sampleRate);
    const d = bruit.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = a.createBufferSource();
  s.buffer = bruit;
  const f = a.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq;
  f.Q.value = q;
  const g = a.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(sortie);
  s.start(t);
  s.stop(t + dur + 0.02);
}

// Bois : corps grave qui retombe + claquement.
function toc(f, vol, at = 0) {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + at;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(f * 0.6, t + 0.08);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.003);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
  o.connect(g).connect(sortie);
  o.start(t);
  o.stop(t + 0.15);
  choc(1800, 1.2, 0.035, vol * 0.9, at);
}

// Verre : pièce posée sur une plaque de verre (poids sourd + contact sec, résonance très courte).
function tink(f, vol, at = 0) {
  toc(170, vol * 0.5, at);
  choc(2600, 2.5, 0.03, vol * 0.9, at);
  ton(f, 0.09, vol * 0.35, at);
  ton(f * 2.3, 0.05, vol * 0.12, at);
}

// Note douce (bons coups, fin de leçon) : verre = cloche basse, bois = marimba.
function cloche(f, vol, at = 0) {
  if (matiereSons() === 'verre') { ton(f / 2, 0.5, vol, at); ton(f, 0.18, vol * 0.25, at); }
  else { ton(f, 0.45, vol, at); ton(f * 4, 0.08, vol * 0.35, at); choc(f * 2, 3, 0.02, vol * 0.4, at); }
}

// Souffle léger qui monte (le pion glisse sur l'échiquier).
function glisse(at = 0) {
  const a = audio();
  if (!a) return;
  choc(1, 1, 0.001, 0.0001); // prépare le bruit
  const t = a.currentTime + at;
  const s = a.createBufferSource();
  s.buffer = bruit;
  const f = a.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = 1.5;
  f.frequency.setValueAtTime(500, t);
  f.frequency.exponentialRampToValueAtTime(1400, t + 0.5);
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.12, t + 0.25);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
  s.connect(f).connect(g).connect(sortie);
  s.start(t);
  s.stop(t + 0.65);
}

const jouer = (fn) => { if (actifs().sons !== false) { try { fn(); } catch { /* audio indisponible */ } } };
const vibrer = (motif) => { if (actifs().vibrations !== false) { try { navigator.vibrate?.(motif); } catch { /* rien */ } } };
const verre = () => matiereSons() === 'verre';

export const sons = {
  coup: () => jouer(() => (verre() ? tink(1150, 0.5) : toc(240, 0.55))),
  prise: () => jouer(() => (verre() ? (tink(980, 0.55), tink(1250, 0.4, 0.06)) : (toc(200, 0.6), toc(300, 0.4, 0.06)))),
  echec: () => jouer(() => (verre() ? (tink(1150, 0.45), cloche(784, 0.14, 0.07)) : (toc(260, 0.45), cloche(784, 0.12, 0.06)))),
  reussite: () => jouer(() => { cloche(784, 0.16); cloche(1175, 0.13, 0.09); }),
  // Une seule note grave, courte (maquette du 19 déc. : « qui ne gronde pas »).
  erreur: () => { jouer(() => ton(294, 0.22, 0.1, 0, 'triangle')); vibrer([60, 40, 60]); },
  // Étoile i (0, 1, 2) qui tombe : une note par étoile, de plus en plus aiguë.
  etoile: (i = 0) => jouer(() => cloche([784, 988, 1175][Math.min(2, Math.max(0, i))], 0.15)),
  // Coche verte « Monde validé ».
  valide: () => jouer(() => (verre() ? tink(1150, 0.45) : toc(240, 0.5))),
  // Le pion monte (souffle léger) puis se pose ; en Dame : un accord court au lieu du « toc ».
  monte: () => jouer(() => { glisse(); if (verre()) tink(1150, 0.45, 0.95); else toc(240, 0.5, 0.95); }),
  dame: () => jouer(() => { glisse(); [523, 659, 784].forEach((f, i) => cloche(f * 2, 0.12, 0.95 + i * 0.09)); cloche(2094, 0.1, 1.3); }),
  // Un bloc de la routine coché : un « tic » sec, presque rien ; la journée complète : trois notes douces.
  coche: () => jouer(() => { choc(3200, 3, 0.025, 0.35); ton(1568, 0.06, 0.05); }),
  journee: () => jouer(() => { cloche(784, 0.14); cloche(1175, 0.14, 0.12); cloche(1568, 0.08, 0.24); }),
  // Grand moment (examen d'un monde réussi, épreuve gagnée).
  monde: () => jouer(() => [523, 659, 784, 1047].forEach((f, i) => cloche(f * 2, 0.11, i * 0.11))),
  fin: () => jouer(() => {
    [523, 659, 784, 1047].forEach((f, i) => cloche(f, 0.13, i * 0.11));
    [523, 659, 784].forEach((f) => cloche(f, 0.06, 0.5));
    cloche(1047, 0.1, 0.5);
  }),
};

// Son d'un coup joué d'après le coup chess.js (verbose) : échec > prise > coup.
export function sonDuCoup(mv) {
  if (!mv) return;
  if (/[+#]/.test(mv.san || '')) sons.echec();
  else if (mv.captured) sons.prise();
  else sons.coup();
}
