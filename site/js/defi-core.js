// Défi partagé (logique pure) : un lien #/defi/<id de fiche>/<p|g> ouvre la position juste après le coup
// fautif d'une punition (p) ou d'un piège (g) d'une fiche ; il faut trouver le coup qui punit l'erreur,
// c'est-à-dire le coup suivant de la ligne vérifiée par Stockfish (un autre coup qui donne mat compte aussi).
// Le lien ne contient que l'identifiant de la fiche : aucune donnée de l'appareil.
import { Chess } from '../vendor/chess.js';

export const GENRES = { p: 'punition', g: 'piege' };

export function lireLien(hash) {
  const m = /^#\/defi\/([a-z0-9-]+)\/([pg])\b/i.exec(hash || '');
  return m ? { id: m[1], genre: m[2].toLowerCase() } : null;
}

// Adresse à partager : la page de l'appli (sans ancre ni paramètres), langue de l'expéditeur.
export function lien({ origin, pathname, id, genre, langue = 'fr' }) {
  return `${origin}${pathname}${langue === 'en' ? '?lang=en' : ''}#/defi/${id}/${genre}`;
}

// Le défi d'une fiche (null si la fiche n'a pas ce genre de ligne).
export function defiDe(e, genre) {
  const t = e?.[GENRES[genre]];
  if (!t?.san?.length || !(t.marked >= 0) || t.marked + 1 >= t.san.length) return null;
  const c = new Chess();
  for (const m of t.san.slice(0, t.marked + 1)) c.move(m);
  const fen = c.fen();
  const attendu = new Chess(fen).move(t.san[t.marked + 1]);
  return {
    id: e.id, rep: e.rep, genre, fen, trait: c.turn(),
    erreur: { san: t.san[t.marked], ply: t.marked },
    attendu: { san: attendu.san, uci: attendu.lan, from: attendu.from, piece: attendu.piece },
    suite: t.san.slice(t.marked + 1),
    texte: t.texte,
  };
}

// Verdict d'un coup joué (uci) : 'ok' (coup de la ligne ou mat immédiat) ou 'ko'.
export function verdict(d, uci) {
  if (uci === d.attendu.uci) return 'ok';
  try {
    const c = new Chess(d.fen);
    c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    return c.isCheckmate() ? 'ok' : 'ko';
  } catch { return 'ko'; }
}

// Coup numéroté (« 6…Cxb5 » / « 7.Dxf7# ») ; fmt : notation (sanFr en français).
export const numerote = (san, ply, fmt = (x) => x) => `${Math.floor(ply / 2) + 1}${ply % 2 ? '…' : '.'}${fmt(san)}`;
