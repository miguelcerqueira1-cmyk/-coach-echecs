// Bulle de première visite (2026-12-03, maquette validée https://claude.ai/artifact/58BS8fLD2xnevfrsD5CpQy) :
// la 1re fois qu'un nouveau joueur ouvre une page, une bulle dit en 2 phrases à quoi elle sert (une seule
// fois par page ; « Ne plus afficher les bulles » les coupe toutes). Remplace la visite guidée automatique
// du premier lancement (la visite reste relançable depuis ⚙ et l'Aide).
// Données : coach-echecs:bulles-v1 { actif, vues: [pages], off } — activé seulement pour un nouveau joueur.
import { langue } from './i18n.js';
import { lire as lireParcours } from './parcours-core.js';

const L = (fr, en) => (langue() === 'en' ? en : fr);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const KEY = 'coach-echecs:bulles-v1';

export function lire(storage = globalThis.localStorage) {
  try { const d = JSON.parse(storage.getItem(KEY) || 'null'); return d && typeof d === 'object' ? { actif: !!d.actif, off: !!d.off, vues: Array.isArray(d.vues) ? d.vues : [] } : { actif: false, off: false, vues: [] }; } catch { return { actif: false, off: false, vues: [] }; }
}
function ecrire(d, storage = globalThis.localStorage) {
  try { storage.setItem(KEY, JSON.stringify(d)); } catch { /* stockage bloqué */ }
}
export const activer = (storage = globalThis.localStorage) => ecrire({ actif: true, off: false, vues: [] }, storage);

// Textes : 2 phrases au plus, sans terme technique. Entraînement : le parcours débutant s'il est proposé.
export function bulleDe(page, storage = globalThis.localStorage) {
  const B = {
    maison: { cible: '[data-m-suite], [data-m-commencer]', titre: L('Ta prochaine étape', 'Your next step'), texte: L('Ici, il y a toujours UNE chose à faire : touche-la et laisse-toi guider. Ta routine du jour est dans « S’entraîner ».', 'There is always ONE thing to do here: tap it and let the app guide you. Your daily routine is in “Practise”.') },
    entrainement: lireParcours(storage).propose
      ? { cible: '[data-parcours]', titre: L('Ton parcours débutant', 'Your beginner path'), texte: L('Commence ici : une étape à la fois, avec une courte explication puis des problèmes. Ta routine du jour est juste en dessous.', 'Start here: one step at a time, with a short explanation, then puzzles. Your daily routine is just below.') }
      : { cible: '[data-routine]', titre: L('Ta routine du jour', 'Your daily routine'), texte: L('Chaque jour, quelques exercices faits pour toi, à cocher. « Continuer » lance le suivant.', 'Every day, a few exercises made for you, to tick off. “Continue” starts the next one.') },
    repertoire: { cible: '#page-repertoire', titre: L('Apprendre', 'Learn'), texte: L('Toutes les variantes de tes ouvertures, avec leurs pièges. Pas besoin de tout lire : les leçons t’y emmènent une par une.', 'Every line of your openings, with their traps. No need to read it all: the lessons take you through them one by one.') },
    parties: { cible: '.games-form', titre: L('Ici : tes vraies parties', 'Here: your real games'), texte: L('Mets ton pseudo du site où tu joues. L’appli retrouve tes parties et te montre où tu es sorti de ta ligne.', 'Enter your username on the site where you play. The app finds your games and shows you where you left your line.') },
    progression: { cible: '#page-progression', titre: L('Ton profil', 'Your profile'), texte: L('Tes points, tes badges et tes progrès. Une question ? Le bouton « ? Aide » est ici.', 'Your points, badges and progress. A question? The “? Help” button is here.') },
    decouvrir: { cible: '#page-decouvrir', titre: L('Je découvre', 'I explore'), texte: L('Joue des coups librement : chaque coup est expliqué et l’ouverture est nommée.', 'Play moves freely: each move is explained and the opening is named.') },
  };
  return B[page] || null;
}

// À appeler à l'affichage d'une page : bulle si nouveau joueur, page pas encore vue, pas de visite guidée en cours.
export function bullePage(page, storage = globalThis.localStorage) {
  const d = lire(storage);
  const b = bulleDe(page, storage);
  if (!d.actif || d.off || !b || d.vues.includes(page) || document.querySelector('.tour-bulle')) return false;
  // La bulle n'apparaît qu'une fois l'élément présenté affiché (la page peut se construire après coup) ; s'il
  // n'est pas à l'écran (ex. une leçon ouverte directement), pas de bulle : elle viendra à la prochaine visite.
  const t0 = performance.now();
  const hash = location.hash;
  const essai = () => {
    if (location.hash !== hash) return;
    const el = document.querySelector(b.cible);
    if (el && el.offsetParent !== null) { if (!document.querySelector('.tour-bulle')) montrer(el); }
    else if (performance.now() - t0 < 3000) setTimeout(essai, 150);
  };
  const montrer = (cible) => {
    ecrire({ ...lire(storage), vues: [...lire(storage).vues, page] }, storage);
    const bulle = document.createElement('div');
    bulle.className = 'tour-bulle bulle-page';
    bulle.dataset.bullePage = page;
    bulle.setAttribute('role', 'dialog');
    bulle.setAttribute('aria-label', b.titre);
    bulle.innerHTML = `<h3>${esc(b.titre)}</h3><p>${esc(b.texte)}</p>
    <div class="tour-actions"><button type="button" class="link-btn" data-bulle-off>${L('Ne plus afficher les bulles', 'Stop showing tips')}</button><button type="button" class="primary" data-bulle-ok>${L('J’ai compris', 'Got it')}</button></div>`;
    const fermer = () => { cible.classList.remove('tour-cible'); bulle.remove(); window.removeEventListener('hashchange', fermer); };
    bulle.querySelector('[data-bulle-ok]').addEventListener('click', fermer);
    bulle.querySelector('[data-bulle-off]').addEventListener('click', () => { ecrire({ ...lire(storage), off: true }, storage); fermer(); });
    window.addEventListener('hashchange', fermer);
    document.body.append(bulle);
    cible.classList.add('tour-cible');
  };
  essai();
  return true;
}
