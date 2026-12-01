// Transition du bouton « Commencer » de l'Accueil (variante « échiquier », choisie le 2026-12-01 parmi trois) :
// une vague diagonale de cases crème et vertes part du bouton, couvre l'écran, puis se retire en révélant
// l'écran suivant. Réglage « réduire les animations » de l'appareil : navigation directe, sans animation.

const reduit = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

// Lance la transition puis appelle aller() (qui change d'écran). Renvoie une promesse terminée à la fin.
export async function transitionEchiquier(bouton, aller) {
  if (reduit() || !bouton?.getBoundingClientRect || !document.body.animate) { aller(); return; }
  const W = innerWidth, H = innerHeight;
  const cote = Math.ceil(Math.max(W, H) / 9);
  const cols = Math.ceil(W / cote), rows = Math.ceil(H / cote);
  const r = bouton.getBoundingClientRect();
  const ox = (r.left + r.width / 2) / cote, oy = (r.top + r.height / 2) / cote;
  const v = document.createElement('div');
  v.className = 'transition-voile';
  v.setAttribute('aria-hidden', 'true');
  document.body.append(v);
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
  const vague = (de, a, easing) => Promise.all(cases.map(([c, d]) => c.animate([de, a], { duration: CASE, delay: (d / max) * VAGUE, easing, fill: 'both' }).finished)).catch(() => {});
  await vague({ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }, 'ease-out');
  aller();
  await attendre(40);
  await vague({ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(0)', opacity: 0 }, 'ease-in');
  v.remove();
}
