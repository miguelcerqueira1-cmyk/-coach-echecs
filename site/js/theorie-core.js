// « Coup de théorie » (retour du 7 déc.) : un coup d'ouverture CONNU que Stockfish trouve un peu moins bon n'est
// pas présenté comme une imprécision ou une erreur. Rien d'inventé, trois sources vérifiables :
// - base ECO CC0 (lichess-org/chess-openings) et lignes principales des fiches (data/ouvertures.json) : la position
//   atteinte y figure, et elle n'est pas répertoriée comme erreur connue (clé « err ») ;
// - données Élite (parties de très forts joueurs, data/elite.json) : coup joué au moins 10 fois et dans au moins
//   5 % des parties depuis cette position (fréquence observée, pas une évaluation).
// Une vraie gaffe (perte nette) n'est jamais excusée : seule l'étiquette « imprécision » ou « erreur » est remplacée.
import { cle } from './ouverture-core.js';

const fenKey = (fen) => String(fen).split(' ').slice(0, 4).join(' ');

/**
 * @param {{ ouv?: object|null, elite?: object|null, fenAvant: string, fenApres: string, san: string }} p
 * @returns {{ source: 'eco'|'fiche'|'elite', eco?: string, nom?: string|null, parties?: number } | null}
 */
export function coupDeTheorie({ ouv = null, elite = null, fenAvant, fenApres, san }) {
  if (ouv?.eco) {
    const k = cle(fenApres);
    if (!ouv.err?.[k]) {
      if (ouv.eco[k]) return { source: 'eco', eco: ouv.eco[k][0], nom: ouv.eco[k][1] };
      if (ouv.pos?.[k]) return { source: 'fiche', nom: null };
    }
  }
  const p = elite?.positions?.[fenKey(fenAvant)];
  if (p?.m?.length) {
    const n = (r) => (r[1] || 0) + (r[2] || 0) + (r[3] || 0);
    const row = p.m.find((r) => r[0] === san);
    const total = p.m.reduce((s, r) => s + n(r), 0);
    if (row && n(row) >= 10 && n(row) / total >= 0.05) return { source: 'elite', parties: n(row) };
  }
  return null;
}

// « Théorie voisine » (retour du 7 déc.) : le coup joué n'est pas de la théorie ici, mais il l'est dans une ligne
// presque identique, où UN seul coup précédent diffère (ex. Slave 3…c6 au lieu du Gambit Dame refusé 3…e6 : 4.Fg5).
// Recherche locale dans la base ECO : on remplace un des coups précédents par chaque autre coup légal, on rejoue la
// suite, et la position après le coup doit être une position nommée de la base (et pas une erreur connue).
// sans : coups SAN joués depuis startFen, le dernier étant le coup jugé. Limité aux 20 premiers demi-coups.
// Renvoie { ply, orig, alt, nom, eco } (ply = indice du coup remplacé) ou null.
import { Chess } from '../vendor/chess.js';

export function theorieVoisine({ ouv, sans, startFen = undefined }) {
  if (!ouv?.eco || !sans?.length || sans.length > 20) return null;
  const n = sans.length - 1;
  const depart = new Chess(startFen);
  const fens = [depart.fen()];
  for (const s of sans) { try { depart.move(s); } catch { return null; } fens.push(depart.fen()); }
  const kf = cle(fens.at(-1));
  if (ouv.eco[kf] || ouv.pos?.[kf]) return null; // déjà de la théorie : rien à dire
  // D'abord les coups de l'ADVERSAIRE (« ici, avec …c6 »), puis les miens ; du plus récent au plus ancien.
  const ordre = [];
  for (let i = n - 1; i >= 0; i -= 2) ordre.push(i);
  for (let i = n - 2; i >= 0; i -= 2) ordre.push(i);
  for (const i of ordre) {
    const c0 = new Chess(fens[i]);
    for (const alt of c0.moves()) {
      if (alt === sans[i]) continue;
      const c = new Chess(fens[i]);
      c.move(alt);
      let ok = true;
      for (let j = i + 1; j <= n && ok; j++) { try { c.move(sans[j]); } catch { ok = false; } }
      if (!ok) continue;
      const k = cle(c.fen());
      const e = ouv.eco[k];
      if (e && !ouv.err?.[k]) return { ply: i, orig: sans[i], alt, nom: e[1], eco: e[0], blanc: fens[i].split(' ')[1] === 'w' };
    }
  }
  return null;
}
