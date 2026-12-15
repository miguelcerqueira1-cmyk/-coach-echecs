// Prolonge les fiches « théorie » trop courtes jusqu'à ce que les grands principes de l'ouverture soient faits
// (règle voulue par l'utilisatrice le 15 déc. 2026) : pour CHAQUE camp, au plus une pièce mineure encore sur sa
// case de départ ET Roi déplacé (roque). Plafond : 12e coup (24 demi-coups), +2 demi-coups pour finir un échange.
// On ne raccourcit jamais une fiche ; les fiches qui sont le début d'une autre fiche ne bougent pas.
//
// Chaque coup ajouté, dans cet ordre (rien d'inventé) :
//   1. coup le plus joué dans les données Élite (≥ 5 parties dans la position) ;
//   2. sinon suite d'une ligne nommée de la base ECO (même ordre de coups) ;
//   3. sinon meilleur coup de Stockfish.
// Un candidat 1 ou 2 n'est gardé que s'il perd ≤ 40 cp par rapport au meilleur coup (Stockfish) ; sinon 3.
//
//   node scripts/outils-fiches/developpement.mjs <elite.json> <sortie.json> [n° de tranche] [nb de tranches]
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Chess } from '../../site/vendor/chess.js';
import { NodeEngine } from '../uci-node.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
export const PLAFOND = 24;
const MIN_PARTIES = 5;
const PERTE_MAX = 40;

const INIT = { w: { b1: 'n', g1: 'n', c1: 'b', f1: 'b' }, b: { b8: 'n', g8: 'n', c8: 'b', f8: 'b' } };
export function principesFaits(c, col) {
  let maison = 0;
  for (const [sq, t] of Object.entries(INIT[col])) {
    const p = c.get(sq);
    if (p && p.type === t && p.color === col) maison++;
  }
  return maison <= 1 && c.history({ verbose: true }).some((m) => m.color === col && m.piece === 'k');
}
export const fini = (c) => principesFaits(c, 'w') && principesFaits(c, 'b');

if (import.meta.url === `file://${process.argv[1]}`) {
  const [eliteF, out, tranche = '0', nb = '1'] = process.argv.slice(2);
  const data = JSON.parse(readFileSync(join(root, 'site/data/repertoire.json'), 'utf8'));
  const elite = JSON.parse(readFileSync(eliteF, 'utf8'));
  const eco = [];
  for (const f of ['a', 'b', 'c', 'd', 'e']) {
    for (const l of readFileSync(join(root, `data/chess-openings/${f}.tsv`), 'utf8').split('\n').slice(1)) {
      const pgn = l.split('\t')[2];
      if (pgn) eco.push(pgn.split(/\s+/).filter((t) => t && !/^\d+\.$/.test(t)));
    }
  }
  const E = data.entries;
  const fiches = E.filter((a) => a.badge === 'theorie' && !E.some((b) => b !== a && b.rep === a.rep
    && b.uci.length > a.uci.length && b.uci.join(' ').startsWith(a.uci.join(' ') + ' ')))
    .filter((_, i) => i % Number(nb) === Number(tranche));
  const res = existsSync(out) ? JSON.parse(readFileSync(out, 'utf8')) : {};
  const eng = await new NodeEngine().init();
  const cp = (s) => (!s ? 0 : s.type === 'mate' ? (s.value > 0 ? 10000 : -10000) : s.value);
  for (const e of fiches) {
    if (res[e.id]) continue;
    const c = new Chess();
    e.san.forEach((s) => c.move(s));
    const ajout = [];
    while (!fini(c) && !c.isGameOver()) {
      const n = c.history().length;
      const der = c.history({ verbose: true }).at(-1);
      const r = await eng.evaluate(c.fen(), 16);
      if (!r.bestmove || r.bestmove === '(none)') break;
      if (n >= PLAFOND) {
        // au-delà du plafond : seulement pour reprendre une pièce (fin d'échange), 2 demi-coups au plus
        if (n >= PLAFOND + 2 || !der?.captured || r.bestmove.slice(2, 4) !== der.to) break;
      }
      const cands = [];
      const pos = elite.positions[c.fen().split(' ').slice(0, 4).join(' ')];
      const top = pos?.m?.slice().sort((a, b) => (b[1] + b[2] + b[3]) - (a[1] + a[2] + a[3]))[0];
      if (top && top[1] + top[2] + top[3] >= MIN_PARTIES) cands.push(['elite', top[0]]);
      const h = c.history();
      const suites = new Map();
      for (const l of eco) if (l.length > h.length && h.every((s, i) => l[i] === s)) suites.set(l[h.length], (suites.get(l[h.length]) || 0) + 1);
      const ecoTop = [...suites].sort((a, b) => b[1] - a[1])[0];
      if (ecoTop) cands.push(['eco', ecoTop[0]]);
      let choix = null;
      for (const [src, san] of cands) {
        const t = new Chess(c.fen());
        let mv;
        try { mv = t.move(san); } catch { continue; }
        if (mv.lan === r.bestmove) { choix = [src, mv.san]; break; }
        const r2 = await eng.evaluate(t.fen(), 15);
        if (cp(r.score) - -cp(r2.score) <= PERTE_MAX) { choix = [src, mv.san]; break; }
      }
      if (!choix) {
        const mv = new Chess(c.fen()).move({ from: r.bestmove.slice(0, 2), to: r.bestmove.slice(2, 4), promotion: r.bestmove[4] });
        choix = ['stockfish', mv.san];
      }
      c.move(choix[1]);
      ajout.push(choix);
    }
    res[e.id] = { rep: e.rep, ajout, principes: fini(c) };
    writeFileSync(out, JSON.stringify(res, null, 1));
    console.log(`${e.id} +${ajout.length} ${ajout.map((a) => a[1]).join(' ')}`);
  }
  eng.quit();
}
