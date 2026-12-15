import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planDuJour } from '../../site/js/plan-core.js';

const blocs = [{ id: 'theorie', titre: '1 leçon' }, { id: 'tactique', n: 5, titre: '5 problèmes' }, { id: 'rapide', titre: '1 partie' }];

test('plan du jour : rien de fait le matin', () => {
  const p = planDuJour(blocs, [], 0);
  assert.equal(p.pct, 0);
  assert.equal(p.prochaine.id, 'theorie');
  assert.equal(p.fini, false);
  assert.deepEqual(p.etapes.map((e) => e.total), [1, 5, 1]);
});

test('plan du jour : leçon cochée et 3 problèmes faits → 4 sur 7, prochaine = problèmes', () => {
  const p = planDuJour(blocs, ['theorie'], 3);
  assert.equal(p.etapes[1].fait, 3);
  assert.equal(p.pct, 57);
  assert.equal(p.prochaine.id, 'tactique');
});

test('plan du jour : les problèmes ne comptent comme faits qu’une fois le bloc coché', () => {
  assert.equal(planDuJour(blocs, ['theorie'], 12).etapes[1].fait, 4);
  const fin = planDuJour(blocs, ['theorie', 'tactique', 'rapide'], 0);
  assert.equal(fin.pct, 100);
  assert.equal(fin.fini, true);
  assert.equal(fin.prochaine, null);
});
