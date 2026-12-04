// Visite guidée (premier lancement, après le choix des ouvertures ; relançable depuis ⚙ et l'Aide).
// Une bulle fixée en bas de l'écran (lisible sur téléphone), l'élément présenté entouré et amené à
// l'écran ; on change de page par le hash. Aucune donnée envoyée nulle part.

import { langue } from './i18n.js';
import { lire as lireParcours, etat as etatParcours, enCours } from './parcours-core.js';
const L = (fr, en) => (langue() === 'en' ? en : fr);

export const KEY = 'coach-echecs:visite'; // 'a-faire' | 'faite'

// Textes pour un débutant : une idée par bulle, aucun chiffre ni terme technique. On commence par l'Accueil.
export const ETAPES = [
  { page: '#/maison', cible: '[data-m-suite], [data-m-commencer]', titre: L('▶ Ta prochaine étape', '▶ Your next step'), texte: L('Le plus important : ici, il y a toujours UNE chose à faire (une leçon, une révision…). Touche-la et laisse-toi guider, l’appli s’occupe du reste.', 'The most important thing: there is always ONE thing to do here (a lesson, a review…). Tap it and let the app guide you.') },
  { page: '#/maison', cible: '[data-premiers-pas]', titre: L('✅ Tes premiers pas', '✅ Your first steps'), texte: L('Cinq petites étapes pour bien démarrer : deux leçons, une partie contre l’ordinateur, une troisième leçon, puis rejouer tes coups de mémoire. Elles se cochent toutes seules.', 'Five small steps to get started: two lessons, a game against the computer, a third lesson, then replaying your moves from memory. They tick themselves off.') },
  { page: '#/repertoire', cible: '#page-repertoire', titre: L('📚 Apprendre', '📚 Learn'), texte: L('Toutes les variantes de tes ouvertures, avec leurs pièges. Pas besoin de tout lire : les leçons t’y emmènent une par une.', 'Every line of your openings, with their traps. No need to read it all: the lessons take you through them one by one.') },
  { page: '#/entrainement', cible: '[data-routine]', titre: L('🎯 S’entraîner', '🎯 Practise'), texte: L('Ta routine du jour, faite pour le temps que tu as choisi : quelques problèmes et une leçon. Tu coches au fur et à mesure.', 'Your daily routine, made for the time you chose: a few puzzles and a lesson. Tick things off as you go.') },
  { page: '#/parties', cible: '.games-form', titre: L('🎮 Mes parties', '🎮 My games'), texte: L('Tu joues sur Lichess ou Chess.com ? Indique ton pseudo : l’appli te montre le moment où tu sors de tes ouvertures. Rien d’obligatoire.', 'Do you play on Lichess or Chess.com? Enter your username: the app shows you the moment you leave your openings. Nothing is required.') },
  { page: '#/progression', cible: '#btn-settings', titre: L('👤 Profil et réglages', '👤 Profile and settings'), texte: L('Dans Profil : tes points, tes badges et tes progrès. La roue ⚙ : l’apparence, l’installation sur ton téléphone et l’aide si tu as une question.', 'In Profile: your points, badges and progress. The ⚙ wheel: appearance, installing on your phone and help if you have a question.') },
];

// Débutant (parcours proposé au premier lancement) : la visite commence par le parcours débutant
// (les premiers pas, cachés tant qu'il dure, ne sont pas présentés).
const ETAPE_PARCOURS = { page: '#/entrainement', cible: '[data-parcours]', titre: L('🌱 Ton parcours débutant', '🌱 Your beginner path'), texte: L('Commence ici : une étape à la fois (tes ouvertures, puis les mats, la pièce en prise, la fourchette…), avec une courte explication puis des exercices. L’étape suivante s’ouvre quand tu réussis.', 'Start here: one step at a time (your openings, then mates, hanging pieces, forks…), with a short explanation, then exercises. The next step opens when you succeed.') };
export function etapesVisite(storage = globalThis.localStorage) {
  const d = lireParcours(storage);
  if (!d.propose) return ETAPES;
  const json = (k, def) => { try { return JSON.parse(storage.getItem(k) || 'null') ?? def; } catch { return def; } };
  const ctx = { finales: json('coach-echecs:finales-v1', {}), aChoisi: !!storage.getItem('coach-echecs:mon-repertoire'), lecons: Object.keys(json('coach-echecs:progression-v1', {}).cours || {}).length };
  return enCours(etatParcours(d, ctx)) ? [ETAPE_PARCOURS, ETAPES[0], ...ETAPES.slice(2)] : ETAPES;
}

export function aFaire(storage = localStorage) {
  try { return storage.getItem(KEY) === 'a-faire'; } catch { return false; }
}

export function marquer(etat, storage = localStorage) {
  try { storage.setItem(KEY, etat); } catch { /* stockage bloqué */ }
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// fin (premier lancement) : { bouton, texte, action } → le dernier bouton lance la suite (1re leçon) ;
// « Passer » ramène alors à l'Accueil, où la carte « Ta prochaine étape » montre par où commencer.
export function lancerVisite({ etapes = etapesVisite(), fin: suite = null } = {}) {
  document.querySelector('.tour-bulle')?.remove();
  let i = 0;
  let cible = null;
  const bulle = document.createElement('div');
  bulle.className = 'tour-bulle';
  bulle.setAttribute('role', 'dialog');
  bulle.setAttribute('aria-label', L('Visite guidée', 'Guided tour'));
  document.body.append(bulle);

  const nettoyer = () => { cible?.classList.remove('tour-cible'); cible = null; };
  const fin = () => { nettoyer(); bulle.remove(); marquer('faite'); };
  const derniere = () => i === etapes.length - 1;

  const attendre = (sel, ms = 3000) => new Promise((res) => {
    const t0 = performance.now();
    const essai = () => {
      const el = document.querySelector(sel);
      if (el && el.offsetParent !== null) res(el);
      else if (performance.now() - t0 > ms) res(null);
      else setTimeout(essai, 100);
    };
    essai();
  });

  const montrer = async () => {
    const e = etapes[i];
    nettoyer();
    if (e.page && location.hash !== e.page) location.hash = e.page;
    const texteFin = derniere() && suite?.texte ? `<p class="tour-suite" data-tour-suite>${esc(suite.texte)}</p>` : '';
    bulle.innerHTML = `<p class="tour-num">${i + 1} / ${etapes.length}</p><h3>${esc(e.titre)}</h3><p>${esc(e.texte)}</p>${texteFin}
      <div class="tour-actions"><button type="button" data-tour-passer>${L('Passer', 'Skip')}</button><button type="button" class="primary" data-tour-suivant>${derniere() ? (suite?.bouton || L('C’est parti !', 'Let’s go!')) : L('Suivant →', 'Next →')}</button></div>`;
    bulle.querySelector('[data-tour-passer]').addEventListener('click', () => { fin(); if (suite) location.hash = '#/maison'; });
    bulle.querySelector('[data-tour-suivant]').addEventListener('click', () => {
      if (derniere()) { fin(); suite?.action(); return; }
      i++;
      montrer();
    });
    bulle.querySelector('[data-tour-suivant]').focus({ preventScroll: true });
    const el = await attendre(e.cible);
    if (etapes[i] !== e || !bulle.isConnected) return;
    if (el) {
      cible = el;
      el.classList.add('tour-cible');
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };
  montrer();
}
