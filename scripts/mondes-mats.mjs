// Positions « mat en 1 » du monde 2 d'« Apprendre à jouer » : tirées de la banque Lichess CC0 (site/data/problemes/
// mateIn1.json), les plus faciles et avec peu de pièces ; position APRÈS le coup adverse (on joue le mat).
// Chaque position est contrôlée par chess.js (un coup qui fait mat existe). Écrit site/js/mondes-mats.js.
import { readFileSync, writeFileSync } from 'node:fs';
import { Chess } from '../site/vendor/chess.js';

const banque = JSON.parse(readFileSync('site/data/problemes/mateIn1.json', 'utf8')).problemes;
const out = [];
for (const [id, fen, coups, cote] of [...banque].sort((a, b) => a[3] - b[3])) {
  if (cote > 1200) continue;
  const c = new Chess(fen);
  const [a] = coups.split(' ');
  c.move({ from: a.slice(0, 2), to: a.slice(2, 4), promotion: a[4] });
  const pieces = c.board().flat().filter(Boolean).length;
  if (pieces > 16) continue;
  const mats = c.moves({ verbose: true }).filter((m) => { const x = new Chess(c.fen()); x.move(m); return x.isCheckmate(); });
  if (!mats.length) continue;
  out.push([id, c.fen()]);
  if (out.length >= 40) break;
}
writeFileSync('site/js/mondes-mats.js', `// GÉNÉRÉ par scripts/mondes-mats.mjs — ne pas éditer à la main.
// Mats en 1 coup, banque de problèmes Lichess (database.lichess.org, CC0) : [identifiant Lichess, position].
export const MATS_EN_1 = ${JSON.stringify(out, null, 0).replace(/\],\[/g, '],\n  [').replace(/^\[\[/, '[\n  [').replace(/\]\]$/, '],\n]')};
`);
console.log(out.length, 'positions');
