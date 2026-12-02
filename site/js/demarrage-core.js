// « Tes premiers pas » : programme de démarrage des nouveaux joueurs (5 pas qu'on coche), pour ne
// jamais les laisser seuls après le questionnaire. Commencé au premier choix d'ouvertures (champ
// `debut`) : les joueurs d'avant n'ont pas ce programme. Gardé dans coach-echecs:demarrage-v1.
//   1. Ta 1re leçon · 2. Ta 2e leçon · 3. Une partie contre l'ordinateur avec ton ouverture ·
//   4. Ta 3e leçon · 5. Rejouer tes lignes de mémoire.
import { langue } from './i18n.js';
const L = (fr, en) => (langue() === 'en' ? en : fr);

export const KEY = 'coach-echecs:demarrage-v1';

export const PAS = [
  { id: 'lecon1', lecons: 1, titre: L('Ta 1re leçon', 'Your 1st lesson') },
  { id: 'lecon2', lecons: 2, titre: L('Ta 2e leçon', 'Your 2nd lesson') },
  { id: 'partie', titre: L('Une partie contre l’ordinateur avec ton ouverture', 'A game against the computer with your opening') },
  { id: 'lecon3', lecons: 3, titre: L('Ta 3e leçon', 'Your 3rd lesson') },
  { id: 'memoire', titre: L('Rejouer tes lignes de mémoire', 'Replay your lines from memory') },
];

export function lire(storage = globalThis.localStorage) {
  try { const d = JSON.parse(storage.getItem(KEY) || 'null'); return d && typeof d === 'object' ? d : {}; } catch { return {}; }
}

export function ecrire(d, storage = globalThis.localStorage) {
  try { storage.setItem(KEY, JSON.stringify(d)); } catch { /* stockage plein */ }
}

// Nouveau joueur (premier choix d'ouvertures) : le programme commence.
export function commencer(storage = globalThis.localStorage, now = Date.now()) {
  const d = lire(storage);
  if (!d.debut) ecrire({ ...d, debut: now }, storage);
}

// Pas fait à la main (partie, mémoire) : date gardée.
export function marquer(id, storage = globalThis.localStorage, now = Date.now()) {
  const d = lire(storage);
  if (!d.debut || d[id]) return;
  ecrire({ ...d, [id]: now }, storage);
}

// lecons : nombre de leçons suivies ; parties : parties finies contre l'ordinateur ;
// leconDispo : une leçon (ouverte) reste à voir — sinon les pas « leçon » sont sautés.
export function etat(d, { lecons = 0, parties = 0, leconDispo = true } = {}) {
  if (!d?.debut) return { actif: false, pas: [], cur: null, faits: 0, fini: true };
  const pas = PAS.map((p) => {
    const fait = p.lecons ? lecons >= p.lecons || !leconDispo : p.id === 'partie' ? parties > 0 || !!d.partie : !!d[p.id];
    return { ...p, fait };
  });
  const faits = pas.filter((p) => p.fait).length;
  const cur = pas.find((p) => !p.fait) || null;
  return { actif: !!cur, pas, cur, faits, fini: !cur };
}

// Liste des 5 pas (Accueil, écran « Bravo ») : repliable, le pas en cours mis en avant.
export function listeHtml(et, { ouvert = false } = {}) {
  if (!et?.pas?.length) return '';
  const points = et.pas.map((p) => `<span class="pas-point${p.fait ? ' fait' : ''}${p === et.cur ? ' cur' : ''}"></span>`).join('');
  return `<details class="premiers-pas" data-premiers-pas ${ouvert ? 'open' : ''}>
    <summary><span class="pas-titre">${et.fini ? L('Premiers pas terminés !', 'First steps done!') : L('Tes premiers pas', 'Your first steps')}</span> <span class="pas-compte">${et.faits} / ${et.pas.length}</span> <span class="pas-points" aria-hidden="true">${points}</span></summary>
    <ol class="pas-liste">${et.pas.map((p) => `<li class="${p.fait ? 'fait' : p === et.cur ? 'cur' : ''}" data-pas="${p.id}"><span class="pas-case" aria-hidden="true">${p.fait ? '✓' : ''}</span>${p.titre}${p.fait ? `<span class="sr-only"> ${L('(fait)', '(done)')}</span>` : p === et.cur ? `<span class="pas-maintenant">${L('maintenant', 'now')}</span>` : ''}</li>`).join('')}</ol>
    ${et.fini ? `<p class="small">${L('Tu sais maintenant te servir de l’appli. La suite : « Ta prochaine étape » te guide chaque jour.', 'You now know how to use the app. Next: “Your next step” guides you every day.')}</p>` : ''}
  </details>`;
}
