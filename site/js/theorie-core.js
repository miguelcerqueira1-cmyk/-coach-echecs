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
