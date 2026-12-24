// « Pourquoi je ne peux pas jouer ce coup ? » (débutants, 20 déc.) : un coup refusé par l'échiquier est expliqué
// en une phrase simple, tirée de la position (chess.js) : marche de la pièce, chemin bloqué, propre pièce, Roi en
// échec, pièce qui protège le Roi, roque impossible. Rien n'est inventé : chaque cas est calculé sur la position.
import { Chess } from '../vendor/chess.js';
import { langue } from './i18n.js';
const L = (fr, en) => (langue() === 'en' ? en : fr);

const col = (sq) => sq.charCodeAt(0) - 97;
const rang = (sq) => Number(sq[1]) - 1;
const nomSq = (c, r) => String.fromCharCode(97 + c) + (r + 1);

const MARCHE = {
  p: () => L('Le pion avance tout droit d’une case (deux à son premier coup) et prend en diagonale.', 'The pawn moves straight ahead one square (two on its first move) and captures diagonally.'),
  n: () => L('Le Cavalier saute en « L » : deux cases tout droit, puis une sur le côté.', 'The knight jumps in an “L”: two squares straight, then one to the side.'),
  b: () => L('Le Fou se déplace seulement en diagonale.', 'The bishop only moves diagonally.'),
  r: () => L('La Tour se déplace seulement tout droit : en ligne ou en colonne.', 'The rook only moves straight: along a row or a column.'),
  q: () => L('La Dame se déplace tout droit ou en diagonale, sans sauter par-dessus les pièces.', 'The queen moves straight or diagonally, without jumping over pieces.'),
  k: () => L('Le Roi avance d’une seule case, dans n’importe quel sens.', 'The king moves one square only, in any direction.'),
};

// La pièce peut-elle aller de « from » à « to » selon sa marche (sans regarder l'échec) ? → null si oui, sinon raison.
function marche(c, p, from, to) {
  const dx = col(to) - col(from), dy = rang(to) - rang(from);
  const ax = Math.abs(dx), ay = Math.abs(dy);
  const cible = c.get(to);
  if (p.type === 'n') return (ax === 1 && ay === 2) || (ax === 2 && ay === 1) ? null : 'marche';
  if (p.type === 'k') return Math.max(ax, ay) === 1 ? null : (ay === 0 && ax === 2 ? 'roque' : 'marche');
  if (p.type === 'p') {
    const sens = p.color === 'w' ? 1 : -1;
    if (dx === 0 && dy === sens) return cible ? 'pion-devant' : null;
    if (dx === 0 && dy === 2 * sens) {
      if (rang(from) !== (p.color === 'w' ? 1 : 6)) return 'pion-deux';
      return c.get(nomSq(col(from), rang(from) + sens)) || cible ? 'pion-devant' : null;
    }
    if (ax === 1 && dy === sens) return cible || c.fen().split(' ')[3] === to ? null : 'pion-diag';
    return dy * sens < 0 ? 'pion-recul' : 'marche';
  }
  const droit = dx === 0 || dy === 0, diag = ax === ay;
  if ((p.type === 'b' && !diag) || (p.type === 'r' && !droit) || (p.type === 'q' && !droit && !diag)) return 'marche';
  const sx = Math.sign(dx), sy = Math.sign(dy);
  for (let i = 1; i < Math.max(ax, ay); i++) if (c.get(nomSq(col(from) + i * sx, rang(from) + i * sy))) return 'bloque';
  return null;
}

// Explication d'un coup refusé, ou null si le coup est légal / la case de départ n'est pas une pièce du camp au trait.
export function pourquoiInterdit(fen, from, to) {
  let c;
  // Positions sans roi des premiers exercices (monde 1) : chess.js sans contrôle (audit 24 déc.).
  try { c = new Chess(fen); } catch { try { c = new Chess(fen, { skipValidation: true }); } catch { return null; } }
  const sansRoi = !c.board().flat().some((x) => x && x.type === 'k' && x.color === c.turn());
  const p = c.get(from);
  const trait = c.turn();
  if (!p) return null;
  if (p.color !== trait) return L('Ce n’est pas ta pièce : attends ton tour.', 'That is not your piece: wait for your turn.');
  if (!to || to === from) {
    // Pièce touchée qui n'a aucun coup possible.
    if (c.moves({ square: from }).length) return null;
    if (c.inCheck()) return L('Ton Roi est en échec : joue un coup qui le protège.', 'Your king is in check: play a move that protects it.');
    if (sansRoi) return L('Cette pièce ne peut pas bouger pour l’instant : elle est bloquée.', 'This piece cannot move right now: it is blocked.');
    return L('Cette pièce ne peut pas bouger pour l’instant : elle est bloquée ou elle protège ton Roi.', 'This piece cannot move right now: it is blocked or it is protecting your king.');
  }
  if (c.moves({ square: from, verbose: true }).some((m) => m.to === to)) return null;
  const cible = c.get(to);
  if (cible && cible.color === trait) return L('Tu ne peux pas prendre tes propres pièces.', 'You cannot capture your own pieces.');
  const raison = marche(c, p, from, to);
  if (raison === 'marche') return MARCHE[p.type]();
  if (raison === 'bloque') return L('Une pièce bloque le chemin : seul le Cavalier peut sauter par-dessus.', 'A piece is in the way: only the knight can jump over pieces.');
  if (raison === 'pion-devant') return L('Le pion ne prend jamais tout droit : une pièce le bloque devant lui.', 'A pawn never captures straight ahead: a piece is blocking it.');
  if (raison === 'pion-deux') return L('Le pion avance de deux cases seulement à son tout premier coup.', 'A pawn moves two squares only on its very first move.');
  if (raison === 'pion-diag') return L('Le pion va en diagonale seulement pour prendre une pièce adverse.', 'A pawn moves diagonally only to capture an enemy piece.');
  if (raison === 'pion-recul') return L('Le pion ne recule jamais.', 'A pawn never moves backwards.');
  if (raison === 'roque') {
    if (c.inCheck()) return L('On ne peut pas roquer quand son Roi est en échec.', 'You cannot castle while your king is in check.');
    return L('Pour roquer, le Roi et la Tour ne doivent jamais avoir bougé, les cases entre eux doivent être vides, et le Roi ne doit pas passer par une case attaquée.', 'To castle, the king and rook must never have moved, the squares between them must be empty, and the king must not cross an attacked square.');
  }
  // La marche est bonne : le coup est refusé à cause de l'échec.
  if (sansRoi) return null;
  if (p.type === 'k') return L('Ton Roi serait en échec sur cette case : une pièce adverse l’attaque.', 'Your king would be in check on that square: an enemy piece attacks it.');
  if (c.inCheck()) return L('Ton Roi est en échec : ce coup ne le protège pas.', 'Your king is in check: this move does not protect it.');
  return L('Cette pièce protège ton Roi : si elle bouge, ton Roi serait en échec.', 'This piece is shielding your king: if it moves, your king would be in check.');
}
