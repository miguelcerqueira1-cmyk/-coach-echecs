// Amis en personnages (amis-core.js) : Dimitry joue ses ouvertures (Gambit dame, Sicilienne), puis laisse Stockfish.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AMIS, amiDe, coupLivre, phraseAmi } from '../../site/js/amis-core.js';
import { profSvg, persoExiste } from '../../site/js/prof.js';

test('Dimitry : Gambit dame avec les Blancs', () => {
  const d = amiDe('dimitry');
  assert.equal(coupLivre(d, []), 'd4');
  assert.equal(coupLivre(d, ['d4', 'd5']), 'c4');
  assert.equal(coupLivre(d, ['d4', 'd5', 'c4', 'e6']), 'Nc3');
  assert.equal(coupLivre(d, ['d4', 'Nf6']), null); // sorti du livre : Stockfish joue
});

test('Dimitry : Sicilienne avec les Noirs', () => {
  const d = amiDe('dimitry');
  assert.equal(coupLivre(d, ['e4']), 'c5');
  assert.equal(coupLivre(d, ['e4', 'c5', 'Nf3']), 'd6');
  assert.equal(coupLivre(d, ['d4']), null);
});

test('chaque coup du livre est légal, chaque ami a son dessin et ses phrases', () => {
  for (const a of AMIS) {
    assert.ok(persoExiste(a.perso));
    assert.match(profSvg('clin', { perso: a.perso }), new RegExp(`data-perso="${a.perso}"`));
    for (const k of Object.keys(a.livre)) assert.ok(coupLivre(a, k ? k.split(' ') : []), k);
    for (const m of ['debut', 'jePrends', 'tuPrends', 'echec', 'gagne', 'perd', 'nulle']) assert.ok(phraseAmi(a, m).length > 0, m);
  }
});
