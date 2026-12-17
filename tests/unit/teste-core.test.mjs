import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTree } from '../../site/js/training-core.js';
import { coupsFiches, coupsLichess, favoriser, pourcent, etoilesTeste } from '../../site/js/teste-core.js';

const entries = [
  { id: 'a', rep: 'caro-kann', uci: ['e2e4', 'c7c6', 'd2d4', 'd7d5', 'e4e5'] },
  { id: 'b', rep: 'caro-kann', uci: ['e2e4', 'c7c6', 'd2d4', 'd7d5', 'b1c3'] },
  { id: 'c', rep: 'caro-kann', uci: ['e2e4', 'c7c6', 'd2d4', 'd7d5', 'b1c3'] },
];

test('coupsFiches : coups adverses des leçons, pondérés par les fréquences Élite', () => {
  const tree = buildTree(entries, 'caro-kann');
  const freq = { a: 10, b: 3, c: 2 };
  const m = coupsFiches(tree, ['e2e4', 'c7c6', 'd2d4', 'd7d5'], (id) => freq[id]);
  assert.deepEqual(m.map((x) => [x.uci, x.weight]).sort(), [['b1c3', 6], ['e4e5', 11]]);
  assert.deepEqual(coupsFiches(tree, ['e2e4', 'c7c6', 'd2d4', 'd7d5', 'e4e5']), []);
});

test('coupsLichess : seulement les coups des leçons, total de toute la position', () => {
  const r = coupsLichess([
    { uci: 'e4e5', white: 50, draws: 10, black: 40 },
    { uci: 'f2f3', white: 30, draws: 0, black: 20 },
    { uci: 'b1c3', white: 20, draws: 10, black: 20 },
  ], [{ uci: 'e4e5' }, { uci: 'b1c3' }]);
  assert.equal(r.total, 200);
  assert.deepEqual(r.moves, [{ uci: 'e4e5', weight: 100 }, { uci: 'b1c3', weight: 50 }]);
});

test('favoriser, pourcent, étoiles', () => {
  const m = favoriser([{ uci: 'x', weight: 1 }, { uci: 'y', weight: 5 }, { uci: 'z', weight: 3 }], 'x');
  assert.equal(m[0].weight, 8);
  assert.deepEqual(favoriser(m, 'absent'), m);
  assert.equal(pourcent(21, 100), '21');
  assert.equal(pourcent(1, 1000), '< 1');
  assert.equal(pourcent(1, 0), null);
  assert.equal(etoilesTeste(10, 10), 3);
  assert.equal(etoilesTeste(7, 10), 2);
  assert.equal(etoilesTeste(2, 10), 1);
});

import { noterPassage } from '../../site/js/progress.js';
import { texteLu } from '../../site/js/voix.js';

test('« Encore, jusqu’à la savoir » : 3 réussites sans faute d’affilée, une faute remet à 0', () => {
  const p = {};
  assert.equal(noterPassage(p, 'x', true), 1);
  assert.equal(noterPassage(p, 'x', true), 2);
  assert.equal(noterPassage(p, 'x', false), 0);
  [1, 2, 3].forEach((n) => assert.equal(noterPassage(p, 'x', true), n));
  assert.equal(noterPassage(p, 'x', true), 3);
});

test('Miguel lit sa bulle : texte sans émojis ni symboles', () => {
  assert.equal(texteLu('Bravo 🎉 !  ★★☆ Joue  c4 ▶'), 'Bravo ! Joue c4');
});
