import test from 'node:test';
import assert from 'node:assert/strict';
import { compteOuverture } from '../../site/js/progress.js';

test('compteurs d’une ouverture : leçons faites, pièges vus (leçon faite ou punition réussie), finie', () => {
  const entries = [
    { id: 'a', rep: 'x', punition: {}, piege: {} },
    { id: 'b', rep: 'x', punition: {} },
    { id: 'c', rep: 'x' },
    { id: 'd', rep: 'y', piege: {} },
  ];
  const p = { cours: { a: 1 }, drills: { b: { ok: 1, ko: 0 }, d: { ok: 0, ko: 2 } } };
  assert.deepEqual(compteOuverture(entries, 'x', p), { lecons: 1, leconsTotal: 3, pieges: 3, piegesTotal: 3, fini: false });
  assert.deepEqual(compteOuverture(entries, 'y', p), { lecons: 0, leconsTotal: 1, pieges: 0, piegesTotal: 1, fini: false });
  assert.equal(compteOuverture(entries, 'y', { cours: { d: 1 } }).fini, true);
  assert.equal(compteOuverture(entries, 'z', {}).fini, false);
});
