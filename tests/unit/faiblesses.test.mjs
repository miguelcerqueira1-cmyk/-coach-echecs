import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resumePartie, pointsFaibles, besoinsDe } from '../../site/js/faiblesses-core.js';

const cls = (id) => ({ id });
test('resumePartie : compte mes fautes graves, les pièces en prise, les cadeaux manqués, le temps', () => {
  const game = { color: 'w', finTemps: 'moi' };
  const plies = [
    { i: 0, mover: 'w', cls: cls('gaffe'), hanging: [{ square: 'e4' }], phase: 'ouverture', loss: 400 },
    { i: 1, mover: 'b', cls: cls('erreur'), phase: 'ouverture', loss: 200 },
    { i: 2, mover: 'w', cls: cls('imprecision'), phase: 'ouverture', loss: 180 },
    { i: 3, mover: 'b', cls: null, phase: 'finale', loss: 0 },
    { i: 4, mover: 'w', cls: cls('erreur'), hanging: [], phase: 'finale', loss: 250 },
  ];
  const r = resumePartie(game, plies, { who: 'moi' });
  assert.deepEqual({ ...r, v: undefined }, { v: undefined, pieces: 1, occasions: 1, matsRates: 0, ouverture: 1, milieu: 0, finale: 1, horsRepertoire: 1, temps: 1, graves: 2 });
});

test('resumePartie : mat raté (mat forcé avant mon coup, plus après) ; un mat joué ou plus lent ne compte pas', () => {
  const game = { color: 'b' };
  const plies = [
    { i: 1, mover: 'b', san: 'Qd4', bestSan: 'Qh4#', mateBefore: -1, mateAfter: null, cls: null, phase: 'milieu de partie' },
    { i: 3, mover: 'b', san: 'Qe5', bestSan: 'Qh2+', mateBefore: -3, mateAfter: -4, cls: null, phase: 'milieu de partie' },
    { i: 5, mover: 'b', san: 'Qh4#', bestSan: null, mateBefore: -1, mateAfter: null, cls: null, phase: 'milieu de partie' },
  ];
  assert.equal(resumePartie(game, plies).matsRates, 1);
});

test('pointsFaibles : triés par parties touchées ; besoins de la routine sans doublon', () => {
  const z = { pieces: 0, occasions: 0, ouverture: 0, milieu: 0, finale: 0, horsRepertoire: 0, temps: 0 };
  const r = [{ ...z, temps: 1, pieces: 2 }, { ...z, temps: 1, occasions: 1 }, { ...z }];
  const p = pointsFaibles(r);
  assert.deepEqual(p.map((x) => [x.id, x.n, x.total]), [['temps', 2, 3], ['pieces', 1, 3], ['occasions', 1, 3]]);
  assert.match(p[0].phrase, /2 parties perdues au temps sur 3/);
  assert.deepEqual(besoinsDe(p), ['temps', 'pieces']);
  assert.deepEqual(pointsFaibles([]), []);
});
