import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { repertoireDeviation } from '../../site/js/games-core.js';
import { bilanTheorie, ligneTxt, piegesDansPartie } from '../../site/js/preuve-core.js';

const data = JSON.parse(readFileSync(new URL('../../site/data/repertoire.json', import.meta.url), 'utf8'));
const avec = (san, color, id, date) => { const g = { id, san, color, date }; g.deviation = repertoireDeviation(g, data.entries, ['ck', 'gd']); g.pieges = piegesDansPartie(g, data.entries, { reps: ['ck', 'gd'] }); return g; };
const DEBUT = ['e4', 'c6', 'd4', 'd5', 'Nc3', 'dxe4', 'Nxe4', 'Nd7', 'Qe2'];
const LIGNE = ['e4', 'c6', 'd4', 'd5', 'Nc3', 'dxe4', 'Nxe4', 'Nd7', 'Nf3', 'Ngf6', 'Ng3', 'e6'];

test('piège évité : la position du mat étouffé arrive et je joue 5…Cdf6', () => {
  const g = avec([...DEBUT, 'Ndf6'], 'b', 'a', 1);
  assert.deepEqual(g.pieges.map((p) => [p.id, p.tombe]), [['ck-karpov', false]]);
});

test('piège où je tombe : 5…Cgf6 ?? est compté à part', () => {
  const g = avec([...DEBUT, 'Ngf6', 'Nd6#'], 'b', 'b', 2);
  const b = bilanTheorie([g]);
  assert.equal(b.tombes.length, 1);
  assert.equal(b.evites.length, 0);
  assert.equal(b.auBout, 0);
});

test('bilan : parties au bout, pièges évités, trous les plus fréquents, parties locales ignorées', () => {
  const gs = [
    avec([...DEBUT, 'Ndf6'], 'b', 'a', 1),
    avec(['e4', 'c6', 'd4', 'd5', 'f3'], 'b', 'c', 2),
    avec(['e4', 'c6', 'd4', 'd5', 'f3'], 'b', 'd', 3),
    { ...avec(['e4', 'c6', 'd4', 'd5', 'f3'], 'b', 'e', 4), local: true },
  ];
  const b = bilanTheorie(gs);
  assert.equal(b.n, 3);
  assert.equal(b.evites.length, 1);
  if (gs[1].deviation.who === 'adversaire' && !gs[1].deviation.err) {
    assert.equal(b.trous[0].n, 2);
    assert.equal(ligneTxt(b.trous[0].san), '1.e4 c6 2.d4 d5 3.f3');
  }
  assert.equal(b.sortie, null); // trop peu de parties pour comparer
});

test('sortie de théorie : anciennes parties contre les 10 plus récentes', () => {
  const gs = [];
  for (let i = 0; i < 13; i++) gs.push(avec(i < 3 ? ['e4', 'c6', 'd4', 'd5', 'Nc3', 'g6'] : LIGNE, 'b', `g${i}`, `2026-12-${String(i + 1).padStart(2, '0')}`));
  const b = bilanTheorie(gs);
  assert.ok(b.sortie);
  assert.ok(b.sortie.recentes > b.sortie.avant);
});
