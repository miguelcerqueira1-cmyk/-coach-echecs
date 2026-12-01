// Transitions du bouton « Commencer » de l'Accueil (3 variantes à comparer, 2026-12) :
//   a — appui discret : le bouton s'enfonce, puis l'écran suivant apparaît en fondu court ;
//   b — échiquier : une vague diagonale de cases vertes et crème part du bouton et révèle l'écran suivant ;
//   c — expansion : la surface crème du bouton s'agrandit jusqu'à couvrir l'écran, puis s'efface sur le nouvel écran.
// Variante choisie par l'adresse (?anim=a|b|c, page d'aperçu apercu/animations.html), « a » par défaut.
// Réglage « réduire les animations » de l'appareil : navigation directe, sans animation.

export const VARIANTES = ['a', 'b', 'c'];

export function varianteChoisie(search = globalThis.location?.search || '') {
  const m = /[?&]anim=([abc])\b/.exec(search);
  return m ? m[1] : 'a';
}

const reduit = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const pageVisible = () => document.querySelector('main.page:not(.hidden)');

// Fondu d'entrée de l'écran affiché (après le changement de page du routeur).
async function fonduEntree(ms = 220) {
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  pageVisible()?.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: ms, easing: 'ease-out' });
}

function voile() {
  const v = document.createElement('div');
  v.className = 'transition-voile';
  v.setAttribute('aria-hidden', 'true');
  document.body.append(v);
  return v;
}

// Lance la transition puis appelle aller() (qui change d'écran). Renvoie une promesse terminée à la fin.
export async function transition(variante, bouton, aller) {
  if (reduit() || !bouton?.getBoundingClientRect || !document.body.animate) { aller(); return; }
  if (variante === 'b') return echiquier(bouton, aller);
  if (variante === 'c') return expansion(bouton, aller);
  // a — appui discret
  await bouton.animate([{ transform: 'scale(1)' }, { transform: 'scale(.96)' }, { transform: 'scale(1)' }], { duration: 160, easing: 'ease-out' }).finished.catch(() => {});
  aller();
  await fonduEntree(220);
}

async function echiquier(bouton, aller) {
  const W = innerWidth, H = innerHeight;
  const cote = Math.ceil(Math.max(W, H) / 9);
  const cols = Math.ceil(W / cote), rows = Math.ceil(H / cote);
  const r = bouton.getBoundingClientRect();
  const ox = (r.left + r.width / 2) / cote, oy = (r.top + r.height / 2) / cote;
  const v = voile();
  const cases = [];
  let max = 0;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const c = document.createElement('span');
      c.className = `transition-case ${(x + y) % 2 ? 'fonce' : 'clair'}`;
      c.style.cssText = `left:${x * cote}px;top:${y * cote}px;width:${cote + 1}px;height:${cote + 1}px`;
      // Vague diagonale : distance « en diagonale » depuis le bouton.
      const d = Math.abs(x + 0.5 - ox) + Math.abs(y + 0.5 - oy);
      max = Math.max(max, d);
      cases.push([c, d]);
      v.append(c);
    }
  }
  const VAGUE = 260, CASE = 150;
  const entree = cases.map(([c, d]) => c.animate([{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: CASE, delay: (d / max) * VAGUE, easing: 'ease-out', fill: 'both' }).finished);
  await Promise.all(entree).catch(() => {});
  aller();
  await attendre(40);
  const sortie = cases.map(([c, d]) => c.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(0)', opacity: 0 }], { duration: CASE, delay: (d / max) * VAGUE, easing: 'ease-in', fill: 'both' }).finished);
  await Promise.all(sortie).catch(() => {});
  v.remove();
}

async function expansion(bouton, aller) {
  const r = bouton.getBoundingClientRect();
  const v = voile();
  const s = document.createElement('span');
  s.className = 'transition-surface';
  v.append(s);
  const rayon = getComputedStyle(bouton).borderRadius || '18px';
  const depart = { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, borderRadius: rayon };
  const arrivee = { left: '0px', top: '0px', width: `${innerWidth}px`, height: `${innerHeight}px`, borderRadius: '0px' };
  await s.animate([depart, arrivee], { duration: 340, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'forwards' }).finished.catch(() => {});
  aller();
  await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
  pageVisible()?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' });
  await v.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: 'ease-out', fill: 'forwards' }).finished.catch(() => {});
  v.remove();
}
