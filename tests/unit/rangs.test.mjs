import test from 'node:test';
import assert from 'node:assert/strict';
import { rang, MARCHES, nomMarche, estimation, aFeter, moyenne7 } from '../../site/js/rangs-core.js';

test('rangs : 6 pièces × 3 marches, seuils croissants', () => {
  assert.equal(MARCHES.length, 18);
  for (let i = 1; i < MARCHES.length; i++) assert.ok(MARCHES[i].seuil > MARCHES[i - 1].seuil);
});

test('rang selon les points', () => {
  assert.equal(nomMarche(rang(0)), 'Pion I');
  assert.equal(nomMarche(rang(59)), 'Pion I');
  assert.equal(nomMarche(rang(60)), 'Pion II');
  assert.equal(nomMarche(rang(570)), 'Cavalier II');
  assert.equal(nomMarche(rang(800), 'en'), 'Bishop I');
  const r = rang(500);
  assert.equal(r.reste, 100);
  assert.equal(r.pct, 50);
  const max = rang(50000);
  assert.equal(nomMarche(max), 'Roi III');
  assert.equal(max.suivante, null);
  assert.equal(max.pct, 100);
});

test('fête une seule fois, pas pour un nouveau joueur', () => {
  assert.equal(aFeter(100, null).feter, false);
  assert.equal(aFeter(100, 0).feter, true);
  assert.equal(aFeter(100, 1).feter, false);
});

test('estimation du temps restant', () => {
  assert.equal(estimation(100, 0), '');
  assert.equal(estimation(100, 100), '≈ 1 jour');
  assert.equal(estimation(500, 100), '≈ 5 jours');
  assert.equal(estimation(3000, 100), '≈ 4 sem.');
  assert.equal(estimation(9000, 100), '≈ 3 mois');
  const now = new Date(2026, 11, 18);
  assert.equal(moyenne7({ '2026-12-18': 70, '2026-12-12': 70, '2026-12-11': 700 }, now), 20);
});
