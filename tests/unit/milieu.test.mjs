import { test } from 'node:test';
import assert from 'node:assert/strict';
import { departMilieu, casesCles, suiteMoteur, fichesMilieu, noterMilieu } from '../../site/js/milieu-core.js';

const e = { id: 'x', plan: 'p', san: ['e4', 'e5', 'Nf3'], suite: { san: ['Nc6', 'Bb5', 'a6'] }, cases: 'd4 et e4 (centre), c5/e5' };
test('milieu : départ au bout de la ligne ; le coup adverse vient de la suite de Stockfish', () => {
  const b = departMilieu(e, 'b');
  assert.equal(b.adverse, null);
  assert.equal(b.aMoi, true);
  const w = departMilieu(e, 'w');
  assert.equal(w.adverse, 'Nc6');
  assert.equal(w.aMoi, true);
  assert.deepEqual(suiteMoteur(e, true), ['Bb5', 'a6']);
  assert.deepEqual(suiteMoteur(e, false, 2), ['Nc6', 'Bb5']);
});

test('milieu : cases clés lues dans la fiche, fiches utilisables, progression', () => {
  assert.deepEqual(casesCles(e.cases), ['d4', 'e4', 'c5', 'e5']);
  assert.deepEqual(fichesMilieu([e, { id: 'y', san: [] }]).map((x) => x.id), ['x']);
  const p = noterMilieu(noterMilieu({}, 'x', 'bon'), 'x', 'gaffe');
  assert.deepEqual({ essais: p.x.essais, bons: p.x.bons, dernier: p.x.dernier }, { essais: 2, bons: 1, dernier: 'gaffe' });
});
