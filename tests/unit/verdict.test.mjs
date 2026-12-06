import test from 'node:test';
import assert from 'node:assert/strict';
import { verdictCoup, niveau } from '../../site/js/verdict-core.js';

const cp = (v) => ({ type: 'cp', value: v });
const mat = (v) => ({ type: 'mate', value: v });

test('verdict : bon coup quand le coup joué est le meilleur ou perd peu', () => {
  assert.equal(verdictCoup({ avant: cp(30), apres: cp(30), joueur: 'w', joue: 'Cf3', meilleur: 'Cf3' }).id, 'bon');
  assert.equal(verdictCoup({ avant: cp(30), apres: cp(10), joueur: 'w', joue: 'd3', meilleur: 'Cf3' }).id, 'bon');
  assert.equal(verdictCoup({ avant: cp(30), apres: cp(30), joueur: 'w', joue: 'Cf3', meilleur: 'Cf3', lang: 'en' }).label, 'Good move');
});

test('verdict : qui prend l’avantage, en FR et EN, sans chiffre', () => {
  // 2…f6 ? : les Blancs passent de +0,4 à +1,6.
  const v = verdictCoup({ avant: cp(40), apres: cp(156), joueur: 'b', joue: '2…f6', meilleur: '2…Cc6' });
  assert.equal(v.id, 'imprecision');
  assert.equal(v.phrase, 'Les Blancs creusent l’écart.');
  const e = verdictCoup({ avant: cp(10), apres: cp(156), joueur: 'b', joue: 'f6', meilleur: 'Cc6' });
  assert.equal(e.id, 'erreur');
  assert.equal(e.phrase, 'Les Blancs prennent l’avantage.');
  assert.equal(e.mieux, 'Cc6');
  assert.equal(verdictCoup({ avant: cp(10), apres: cp(156), joueur: 'b', joue: 'f6', meilleur: 'Nc6', lang: 'en' }).phrase, 'White take the advantage.');
  assert.equal(verdictCoup({ avant: cp(20), apres: cp(-500), joueur: 'w', joue: 'x', meilleur: 'y' }).phrase, 'La partie bascule : les Noirs sont gagnants.');
  assert.equal(verdictCoup({ avant: cp(-150), apres: cp(0), joueur: 'b', joue: 'x', meilleur: 'y' }).phrase, 'Les Noirs laissent filer leur avantage : c’est l’égalité.');
  assert.equal(verdictCoup({ avant: cp(25), apres: cp(-25), joueur: 'w', joue: 'x', meilleur: 'y' }).phrase, 'L’égalité tient, mais il y avait plus précis.');
  assert.equal(verdictCoup({ avant: cp(500), apres: cp(150), joueur: 'w', joue: 'x', meilleur: 'y' }).phrase, 'Les Blancs gardent l’avantage, mais moins nettement.');
  for (const r of [v, e]) assert.doesNotMatch(r.phrase, /\d/);
});

test('verdict : mat manqué et mat donné', () => {
  const m = verdictCoup({ avant: mat(2), apres: cp(400), joueur: 'w', joue: 'x', meilleur: 'y' });
  assert.equal(m.id, 'gaffe');
  assert.match(m.phrase, /^Il y avait un mat en 2\. Les Blancs gardent l’avantage/);
  assert.equal(verdictCoup({ avant: mat(1), apres: mat(0), joueur: 'w', joue: 'Dh7#', meilleur: 'Dh7#' }).id, 'bon');
  assert.equal(verdictCoup({ avant: null, apres: cp(0), joueur: 'w', joue: 'x' }), null);
  assert.deepEqual(niveau(cp(-120)), { camp: 'b', palier: 2 });
});

test('verdict : la phrase suit la barre (léger avantage, score affiché)', () => {
  // Dh5 ?! : de +0,3 à −0,35 → « léger avantage », comme la barre.
  assert.equal(verdictCoup({ avant: cp(30), apres: cp(-35), joueur: 'w', joue: 'Dh5', meilleur: 'Cf3' }).phrase, 'Les Noirs prennent un léger avantage.');
  assert.equal(verdictCoup({ avant: cp(30), apres: cp(-35), joueur: 'w', joue: 'Dh5', meilleur: 'Cf3', lang: 'en' }).phrase, 'Black get a slight edge.');
  // La barre, après la réponse adverse, dit « Égalité » (−0,25) : la phrase dit la même chose ; la catégorie ne change pas.
  const v = verdictCoup({ avant: cp(30), apres: cp(-35), joueur: 'w', joue: 'Dh5', meilleur: 'Cf3', etat: cp(-25) });
  assert.equal(v.id, 'imprecision');
  assert.equal(v.phrase, 'Les Blancs laissent filer leur avantage : c’est l’égalité.');
});
