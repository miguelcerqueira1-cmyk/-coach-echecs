// Un coup écrit en mots pour les débutants (retour du 23 déc.) : « De7 (la dame va en e7) ». Pas de cours de
// notation : les mots sont toujours écrits à côté du coup abrégé. Entrée : SAN anglaise de chess.js (Nf3, exd5,
// O-O, e8=Q+…). Logique pure (node:test).
import { langue } from './i18n.js';
import { sanFr } from './analysis.js';

const NOMS = {
  fr: { p: 'le pion', n: 'le cavalier', b: 'le fou', r: 'la tour', q: 'la dame', k: 'le roi' },
  en: { p: 'the pawn', n: 'the knight', b: 'the bishop', r: 'the rook', q: 'the queen', k: 'the king' },
};
const PIECE = { N: 'n', B: 'b', R: 'r', Q: 'q', K: 'k' };

export function enMots(san, lang = langue() === 'en' ? 'en' : 'fr') {
  const s = String(san || '').trim();
  if (!s) return '';
  const fr = lang !== 'en';
  const fin = s.endsWith('#') ? (fr ? ', échec et mat' : ', checkmate') : s.endsWith('+') ? (fr ? ', échec' : ', check') : '';
  if (/^O-O-O/.test(s)) return (fr ? 'grand roque' : 'queenside castling') + fin;
  if (/^O-O/.test(s)) return (fr ? 'petit roque' : 'kingside castling') + fin;
  const type = PIECE[s[0]] || 'p';
  const cases = s.match(/[a-h][1-8]/g) || [];
  const vers = cases[cases.length - 1] || '';
  const prise = s.includes('x');
  const promo = (s.match(/=([QRBN])/) || [])[1];
  const nom = NOMS[fr ? 'fr' : 'en'][type];
  let t = fr ? `${nom} ${prise ? 'prend en' : 'va en'} ${vers}` : `${nom} ${prise ? 'takes on' : 'goes to'} ${vers}`;
  if (promo) t += fr ? ` et devient ${NOMS.fr[PIECE[promo]].replace(/^l[ae] /, 'QR'.includes(promo) ? 'une ' : 'un ')}` : ` and becomes ${NOMS.en[PIECE[promo]].replace(/^the /, 'a ')}`;
  return t + fin;
}

// « De7 (la dame va en e7) » : le coup abrégé (notation française) suivi des mots.
export const avecMots = (san, lang) => (san ? `${sanFr(san)} (${enMots(san, lang)})` : '');
