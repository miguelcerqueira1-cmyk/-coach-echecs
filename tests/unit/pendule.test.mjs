// Pendule de la partie contre l'ordinateur (pendule-core.js) : décompte, incrément, chute, affichage, bilan.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Pendule, formatPendule, bilanTemps, cadenceDe } from '../../site/js/pendule-core.js';

test('pendule : décompte, incrément après le coup, chute du drapeau', () => {
  let t = 0;
  const p = new Pendule(cadenceDe('3+2'), () => t);
  p.demarrer('w');
  t = 10_000;
  assert.equal(p.restant('w'), 170_000);
  assert.equal(p.arreter(), 10);
  assert.equal(p.reste.w, 172_000, '+2 s d’incrément');
  p.demarrer('b');
  t += 200_000;
  assert.equal(p.tombe('b'), true);
  p.arreter();
  assert.equal(p.reste.b, 0, 'pas d’incrément après la chute');
});

test('pendule : affichage m:ss puis au dixième sous 10 s ; bilan de mes coups', () => {
  assert.equal(formatPendule(178_000), '2:58');
  assert.equal(formatPendule(7_480), '7.4');
  assert.equal(formatPendule(-5), '0.0');
  const b = bilanTemps([{ n: 1, san: 'e4', s: 1 }, { n: 2, san: 'Cf3', s: 24 }, { n: 3, san: 'Fc4', s: 5 }]);
  assert.equal(b.total, 30);
  assert.equal(b.longs[0].san, 'Cf3');
  assert.equal(b.rapides, 1);
  assert.equal(bilanTemps([]), null);
});
