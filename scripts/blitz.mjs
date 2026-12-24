// « Gagner en Blitz » (2026-12-24) : positions des exercices, tirées des parties de championnats du monde (études
// Lichess, mêmes fichiers que les Parties légendaires). Rien d'inventé : Stockfish (tri à la profondeur 12, puis
// confirmation à la profondeur 18, 3 variantes) classe chaque position :
//   - « reflechis » : un seul bon coup (le meilleur a au moins 1,5 pion d'avance sur le 2e), position pas déjà jouée d'avance ;
//   - « vite »      : au moins 3 coups qui se valent (moins de 0,3 pion entre le 1er et le 3e), position équilibrée ;
//   - « sur »       : 1 coup sûr (à moins de 0,3 pion du meilleur) et 2 coups tentants (prise ou échec) qui perdent
//                     au moins 2 pions d'après Stockfish.
//   node scripts/blitz.mjs <dossier des .pgn>   → site/data/blitz.json
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { Chess } from 'chess.js';
import { NodeEngine } from './uci-node.mjs';

const OUT = 'site/data/blitz.json';
const VOULU = { reflechis: 24, vite: 24, sur: 20 };
const tete = (pgn, k) => (pgn.match(new RegExp(`\\[${k} "([^"]*)"\\]`)) || [])[1] || '';
const decouper = (txt) => txt.split(/\n\n(?=\[Event )/).map((s) => s.trim()).filter(Boolean);
const cp = (t, v) => (t === 'cp' ? v : v > 0 ? 100000 - v : -100000 - v);

async function analyse(e, fen, depth, { multipv = 3, coups = [] } = {}) {
  e.lines = [];
  e.send(`setoption name MultiPV value ${multipv}`);
  e.send('ucinewgame');
  e.send(`position fen ${fen}`);
  e.send(`go depth ${depth}${coups.length ? ` searchmoves ${coups.join(' ')}` : ''}`);
  await e.wait((l) => l.startsWith('bestmove'));
  const par = new Map();
  for (const l of e.lines) {
    if (!l.startsWith('info depth') || !l.includes(' pv ') || l.includes('bound')) continue;
    const m = l.match(/ multipv (\d+)/), s = l.match(/score (cp|mate) (-?\d+)/);
    if (m && s) par.set(Number(m[1]), { uci: l.split(' pv ')[1].split(' ')[0], v: cp(s[1], Number(s[2])) });
  }
  return [...par.entries()].sort((a, b) => a[0] - b[0]).map(([, x]) => x);
}
const san = (fen, u) => new Chess(fen).move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san;
const uciDe = (m) => m.from + m.to + (m.promotion || '');

async function classer(e, fen, depth) {
  const pv = await analyse(e, fen, depth);
  if (pv.length < 3) return null;
  const [a, b, c] = pv;
  if (a.v - b.v >= 150 && Math.abs(b.v) <= 250 && a.v < 50000) return { type: 'reflechis', bon: san(fen, a.uci) };
  if (a.v - c.v <= 30 && Math.abs(a.v) <= 150) return { type: 'vite', bons: [a, b, c].map((x) => san(fen, x.uci)) };
  // Coup sûr : 2 coups tentants (prise ou échec) qui perdent au moins 2 pions.
  if (Math.abs(a.v) > 200) return null;
  const tentants = new Chess(fen).moves({ verbose: true }).filter((m) => (m.captured || m.san.includes('+')) && uciDe(m) !== a.uci);
  const mauvais = [];
  for (const m of tentants.slice(0, 8)) {
    const [r] = await analyse(e, fen, depth, { multipv: 1, coups: [uciDe(m)] });
    if (r && a.v - r.v >= 200) mauvais.push(m.san);
    if (mauvais.length === 2) break;
  }
  return mauvais.length === 2 ? { type: 'sur', bon: san(fen, a.uci), mauvais } : null;
}

const dossier = process.argv[2];
const cands = [];
for (const f of readdirSync(dossier).filter((x) => x.endsWith('.pgn')).sort()) {
  for (const pgn of decouper(readFileSync(`${dossier}/${f}`, 'utf8'))) {
    let c; try { c = new Chess(); c.loadPgn(pgn); } catch { continue; }
    const h = c.history({ verbose: true });
    // Quelques positions par partie : ouverture (coups 5 à 10) et milieu de partie, Blancs OU Noirs au trait (audit 24 déc.).
    for (const ply of [10, 11, 14, 15, 18, 19, 26, 27, 34, 35, 42, 43]) if (h[ply]) cands.push({ pgn, ply, fen: h[ply].before, dernier: h[ply - 1] });
  }
}
const ordre = cands.map((x, i) => [((i * 2654435761) >>> 0) % 1000003, x]).sort((a, b) => a[0] - b[0]).map(([, x]) => x);
const e = await new NodeEngine().init();
const pris = { reflechis: [], vite: [], sur: [] };
const vues = new Set();
let n = 0;
for (const x of ordre) {
  if (Object.entries(VOULU).every(([k, v]) => pris[k].length >= v) || n > 3000) break;
  const src = tete(x.pgn, 'ChapterURL');
  if (vues.has(src)) continue;
  n++;
  const r1 = await classer(e, x.fen, 12);
  if (!r1 || pris[r1.type].length >= VOULU[r1.type]) continue;
  const r = await classer(e, x.fen, 18);
  if (!r || r.type !== r1.type) continue;
  vues.add(src);
  const nom = (s) => { const [fa, p] = s.split(',').map((t) => t.trim()); return p ? `${p.split(' ')[0]} ${fa}` : fa; };
  pris[r.type].push({ id: `${src.split('/').slice(-2).join('-')}-${x.ply}`, fen: x.fen, dernier: { from: x.dernier.from, to: x.dernier.to },
    blancs: nom(tete(x.pgn, 'White')), noirs: nom(tete(x.pgn, 'Black')), annee: Number(tete(x.pgn, 'Date').slice(0, 4)), source: src, ...r });
  console.log(r.type, pris[r.type].length, src, x.ply);
}
e.quit();
for (const k of Object.keys(VOULU)) console.log(k, pris[k].length);
writeFileSync(OUT, JSON.stringify({ source: 'Études Lichess des championnats du monde (lichess.org/@/Lichess)', profondeur: 18, ...pris }) + '\n');
