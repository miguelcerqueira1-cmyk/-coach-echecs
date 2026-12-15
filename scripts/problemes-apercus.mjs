// Aperçu de chaque thème de problèmes (tuiles de S'entraîner › Problèmes) : un vrai problème de la banque
// locale (site/data/problemes/<thème>.json, base Lichess CC0), le plus facile, montré après le coup de
// l'adversaire, avec le bon coup (1er coup de la solution). Rien d'inventé : positions et coups tels quels.
// Usage : node scripts/problemes-apercus.mjs  → site/data/problemes-apercus.json (à relancer si la banque change).
import { readFileSync, writeFileSync } from 'node:fs';
import { Chess } from '../site/vendor/chess.js';
import { THEMES_PROBLEMES } from '../site/js/problemes-core.js';

const racine = new URL('../site/data/', import.meta.url);
const sortie = {};
for (const t of THEMES_PROBLEMES) {
  let banque;
  try { banque = JSON.parse(readFileSync(new URL(`problemes/${t.id}.json`, racine), 'utf8')).problemes; } catch { continue; }
  const p = [...banque].sort((a, b) => a[3] - b[3])[0];
  if (!p) continue;
  const [id, fen, coups] = p;
  const [adv, bon] = coups.split(' ');
  const c = new Chess(fen);
  c.move({ from: adv.slice(0, 2), to: adv.slice(2, 4), promotion: adv[4] });
  if (!c.move({ from: bon.slice(0, 2), to: bon.slice(2, 4), promotion: bon[4] })) throw new Error(`coup illégal ${t.id}`);
  c.undo();
  sortie[t.id] = { id, fen: c.fen(), de: bon.slice(0, 2), vers: bon.slice(2, 4), noir: c.turn() === 'b' };
}
writeFileSync(new URL('problemes-apercus.json', racine), JSON.stringify(sortie) + '\n');
console.log(`${Object.keys(sortie).length} aperçus écrits.`);
