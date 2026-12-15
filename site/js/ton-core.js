// Ton positif sur les erreurs : phrases encourageantes et variées, indice VRAI tiré de la position
// (pièce qui joue, prise, échec : calculés par chess.js, jamais inventés), séries de bons coups.
// Fonctions pures (testées) : la langue est passée en argument ('fr' | 'en').
import { Chess } from '../vendor/chess.js';

const T = (lang, fr, en) => (lang === 'en' ? en : fr);

// Phrases [fr, en] ; on tourne dans la liste pour ne pas répéter la même phrase.
export const PHRASES = {
  erreur: [
    ['Presque ! Encore un essai.', 'Almost! One more try.'],
    ['Pas celui-là, mais tu cherches bien.', 'Not that one, but you’re looking in the right way.'],
    ['Pas grave, on se trompe tous. Réessaie !', 'No problem, everyone makes mistakes. Try again!'],
    ['Pas tout à fait. Prends ton temps.', 'Not quite. Take your time.'],
  ],
  montre: [
    ['Pas grave : c’est celui-ci, la flèche verte le montre. Joue-le, tu le retiendras !', 'No problem: it’s this one, the green arrow shows it. Play it and you’ll remember it!'],
    ['On apprend comme ça : c’est la flèche verte. À toi de le jouer !', 'That’s how we learn: it’s the green arrow. Your turn to play it!'],
  ],
  trouveApres: [
    ['Trouvé ! C’est en se trompant qu’on retient.', 'Found it! Mistakes are how we remember.'],
    ['Voilà ! Tu ne l’oublieras plus.', 'There you go! You won’t forget it now.'],
    ['C’est ça ! Bien rattrapé.', 'That’s it! Nice recovery.'],
  ],
};

export function phrase(cle, n, lang = 'fr') {
  const l = PHRASES[cle];
  const p = l[((n % l.length) + l.length) % l.length];
  return T(lang, p[0], p[1]);
}

const NOMS = {
  p: ['ton pion', 'your pawn'], n: ['ton cavalier', 'your knight'], b: ['ton fou', 'your bishop'],
  r: ['ta tour', 'your rook'], q: ['ta dame', 'your queen'], k: ['ton roi', 'your king'],
};

// Indice vrai sur le bon coup : quelle pièce joue, et si elle prend ou fait échec (chess.js).
export function indiceCoup(fen, uci, lang = 'fr') {
  let mv = null;
  try {
    const c = new Chess(fen);
    mv = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || 'q' });
  } catch { return ''; }
  if (!mv) return '';
  const nom = T(lang, ...NOMS[mv.piece]);
  if (mv.flags.includes('k') || mv.flags.includes('q')) return T(lang, 'Indice : c’est le moment de roquer.', 'Hint: it’s time to castle.');
  if (/#$/.test(mv.san)) return T(lang, `Indice : ${nom} peut faire échec et mat.`, `Hint: ${nom} can deliver checkmate.`);
  if (mv.captured) return T(lang, `Indice : c’est une prise avec ${nom}.`, `Hint: it’s a capture with ${nom}.`);
  if (/\+$/.test(mv.san)) return T(lang, `Indice : ${nom} peut faire échec.`, `Hint: ${nom} can give check.`);
  return T(lang, `Indice : c’est un coup de ${nom}.`, `Hint: it’s a move by ${nom}.`);
}

// Série de bons coups du premier coup : un mot d'encouragement à 3, 5, 10, puis tous les 10.
export function messageSerie(n, lang = 'fr') {
  if (n === 3) return T(lang, '3 d’affilée !', '3 in a row!');
  if (n === 5) return T(lang, '5 d’affilée, tu es lancé !', '5 in a row, you’re on a roll!');
  if (n >= 10 && n % 10 === 0) return T(lang, `${n} d’affilée, impressionnant !`, `${n} in a row, impressive!`);
  return '';
}
