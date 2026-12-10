import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lireProbleme, verdict, bilan, urlProbleme, lireLocal, choisirLocal } from '../../site/js/puzzles-core.js';
import { planTheorie } from '../../site/js/progress.js';
import { niveauProblemes } from '../../site/js/routine-core.js';

const fx = (f) => JSON.parse(readFileSync(new URL(`../fixtures/${f}`, import.meta.url)));

test('problème Lichess : position rejouée, dernier coup adverse, solution jouable', () => {
  const j = fx('puzzle-hanging.json');
  const p = lireProbleme(j);
  assert.ok(p);
  assert.equal(p.fen.split(' ')[0], j.puzzle.fen.split(' ')[0]);
  assert.deepEqual(p.solution, j.puzzle.solution);
  assert.match(p.url, /^https:\/\/lichess\.org\/training\//);
  assert.equal(p.dernier.lan, j.puzzle.lastMove ?? p.dernier.lan);
});

test('problème Lichess : réponse incohérente → refusé', () => {
  assert.equal(lireProbleme(null), null);
  assert.equal(lireProbleme({ puzzle: { id: 'x', solution: [] }, game: { pgn: 'e4' } }), null);
  const j = fx('puzzle-hanging.json');
  assert.equal(lireProbleme({ ...j, puzzle: { ...j.puzzle, solution: ['a1a8'] } }), null);
  assert.equal(lireProbleme({ ...j, game: { ...j.game, pgn: 'e4 e5 Zz9' } }), null);
});

test('verdict : coup attendu, autre mat accepté (règle Lichess), sinon raté', () => {
  // Mat du couloir : Ta8# attendu ; Te8# (autre tour) aussi mat.
  const fen = '6k1/5ppp/8/8/8/8/5PPP/R3R1K1 w - - 0 1';
  assert.equal(verdict(fen, 'a1a8', ['a1a8'], 0), 'ok');
  assert.equal(verdict(fen, 'e1e8', ['a1a8'], 0), 'mat');
  assert.equal(verdict(fen, 'g1f1', ['a1a8'], 0), 'ko');
  assert.equal(verdict(fen, 'a1a9', ['a1a8'], 0), 'ko');
});

test('bilan et URL', () => {
  assert.deepEqual(bilan([{ reussi: true }, { reussi: false }, { reussi: true }]), { total: 3, ok: 2 });
  assert.equal(urlProbleme('hangingPiece'), 'https://lichess.org/api/puzzle/next?angle=hangingPiece&difficulty=easier');
});

test('théorie de la routine : seulement les variantes apprises, Blitz seulement si maîtrisées', () => {
  const f = (id, pct, extra = {}) => ({ id, pct, due: 0, sorties: 0, ...extra });
  const board = { fiches: [f('a', 0), f('b', 90), f('c', 85), f('d', 40, { due: 2 })] };
  assert.deepEqual(planTheorie(board, {}), { ids: [], apprises: 0, rapide: false });
  const p1 = planTheorie(board, { b: {}, c: {}, d: {} });
  assert.deepEqual(p1.ids.sort(), ['b', 'c', 'd']);
  assert.equal(p1.rapide, false); // d n'est pas maîtrisée
  const p2 = planTheorie(board, { b: {}, c: {} });
  assert.equal(p2.rapide, true);
  assert.deepEqual(planTheorie(board, { b: {}, c: {} }, { peut: (id) => id !== 'b' }).ids, ['c']);
});

test('niveau des problèmes : très facile par défaut, valeur inconnue ignorée', () => {
  assert.equal(niveauProblemes({}), 'easiest');
  assert.equal(niveauProblemes({ niveau: 'easier' }), 'easier');
  assert.equal(niveauProblemes({ niveau: 'expert' }), 'easiest');
});

test('banque locale : entrée de la base Lichess → problème (coup adverse puis solution)', () => {
  const e = ['00008', 'r6k/pp2r2p/4Rp1Q/3p4/8/1N1P2R1/PqP2bPP/7K b - - 0 24', 'f2g3 e6e7 b2b1 b3c1 b1c1 h6c1', 800];
  const p = lireLocal(e);
  assert.ok(p);
  assert.equal(p.dernier.lan, 'f2g3');
  assert.deepEqual(p.solution, ['e6e7', 'b2b1', 'b3c1', 'b1c1', 'h6c1']);
  assert.equal(p.rating, 800);
  assert.equal(lireLocal(['x', e[1], 'a1a8 b1b2', 800]), null);
  // Tranche demandée d'abord, puis la plus proche ; déjà vus exclus ; tout vu → null.
  const banque = [e, ['0000D', '5rk1/1p3ppp/pq3b2/8/8/1P1Q1N2/P4PPP/3R2K1 w - - 2 27', 'd3d6 f8d8 d6d8 f6d8', 1400]];
  assert.equal(choisirLocal(banque, 'normal').id, '0000D');
  assert.equal(choisirLocal(banque, 'easiest').id, '00008');
  assert.equal(choisirLocal(banque, 'easiest', new Set(['00008'])).id, '0000D');
  assert.equal(choisirLocal(banque, 'easiest', new Set(['00008', '0000D'])), null);
  assert.equal(choisirLocal([], 'easiest'), null);
  // Sans les tranches voisines (niveau tenu dans la durée) : tranche épuisée → null (l'appli passe alors par Lichess).
  assert.equal(choisirLocal(banque, 'easiest', new Set(['00008']), Math.random, false), null);
  assert.equal(choisirLocal(banque, 'normal', new Set(), Math.random, false).id, '0000D');
});

test('problèmes déjà vus : les 5000 derniers sont retenus (le plus ancien est oublié ensuite)', async () => {
  const { noterProbleme, VUS_MAX } = await import('../../site/js/problemes-core.js');
  assert.equal(VUS_MAX, 5000);
  let d = { classement: 1000, n: 0, histo: [], themes: {}, vus: Array.from({ length: VUS_MAX }, (_, i) => `p${i}`) };
  d = noterProbleme(d, { id: 'nouveau', theme: 'fork', difficulte: 1000, reussi: true }).data;
  assert.equal(d.vus.length, VUS_MAX);
  assert.equal(d.vus.at(-1), 'nouveau');
  assert.ok(!d.vus.includes('p0'));
  assert.ok(d.vus.includes('p1'));
});
