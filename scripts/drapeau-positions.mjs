// « Avant le drapeau » : positions très gagnantes, tirées de la base de problèmes Lichess (CC0) :
// - « Avantage décisif » (crushing) : position après la solution, puis meilleure défense adverse (Stockfish) ;
// - « Mat en 3 » et « Mat en 4 et plus » : position après le premier coup adverse du problème.
// Gardée seulement si Stockfish trouve pour le joueur un mat en 2 à 10 coups (profondeur 18).
// Écrit site/data/drapeau.json : [id, fen, matEn]. Usage : node scripts/drapeau-positions.mjs [--max 80]
import { readFileSync, writeFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { NodeEngine } from './uci-node.mjs';

const MAX = Number(process.argv[process.argv.indexOf('--max') + 1]) || 80;
const banque = (t) => JSON.parse(readFileSync(new URL(`../site/data/problemes/${t}.json`, import.meta.url))).problemes;
const coup = (c, m) => c.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] });
const eng = await new NodeEngine().init();
const out = [];
const garder = async (id, c, profTri) => {
  if (profTri) {
    const tri = await eng.evaluate(c.fen(), profTri);
    if (tri.score?.type !== 'mate' || tri.score.value < 2 || tri.score.value > 12) return;
  }
  const r = await eng.evaluate(c.fen(), 18);
  if (r.score?.type === 'mate' && r.score.value >= 2 && r.score.value <= 10) {
    out.push([id, c.fen(), r.score.value]);
    process.stdout.write(`${out.length} ${id} mat en ${r.score.value}\n`);
  }
};
// 1) Avantage décisif (rare : environ 1 sur 90 finit par un mat court).
for (const [id, fen, sol] of banque('crushing')) {
  const c = new Chess(fen);
  try { for (const m of sol.split(' ')) coup(c, m); } catch { continue; }
  if (c.isGameOver()) continue;
  const def = await eng.evaluate(c.fen(), 12);
  if (!def.bestmove || def.bestmove === '(none)') continue;
  coup(c, def.bestmove);
  if (!c.isGameOver()) await garder(id, c, 12);
}
// 2) Mats en 3 puis en 4 et plus, en alternance, jusqu'à MAX positions.
const m3 = banque('mateIn3');
const m4 = banque('mateIn4');
for (let k = 0; out.length < MAX && (k < m3.length || k < m4.length); k++) {
  for (const b of [m4, m3]) {
    if (out.length >= MAX || k >= b.length) continue;
    const [id, fen, sol] = b[k];
    const c = new Chess(fen);
    try { coup(c, sol.split(' ')[0]); } catch { continue; }
    await garder(id, c, 0);
  }
}
eng.quit();
out.sort((a, b) => a[2] - b[2]);
writeFileSync(new URL('../site/data/drapeau.json', import.meta.url), JSON.stringify({ source: 'Base de problèmes Lichess (database.lichess.org) : Avantage décisif, Mat en 3, Mat en 4 et plus', licence: 'CC0', verification: 'Stockfish profondeur 18 (mat en 2 à 10)', positions: out }) + '\n');
console.log(`${out.length} positions`);
