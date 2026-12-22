// Amis en personnages (amis-core.js) : Dimitry joue ses ouvertures (Gambit dame, Sicilienne), puis laisse Stockfish.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AMIS, amiDe, coupLivre, phraseAmi, annonceAmi } from '../../site/js/amis-core.js';
import { profSvg, persoExiste } from '../../site/js/prof.js';

test('Dimitry : Gambit dame avec les Blancs', () => {
  const d = amiDe('dimitry');
  assert.equal(coupLivre(d, []), 'd4');
  assert.equal(coupLivre(d, ['d4', 'd5']), 'c4');
  assert.equal(coupLivre(d, ['d4', 'd5', 'c4', 'dxc4'], () => 0), 'e3'); // son coup le plus joué
  assert.ok(['e3', 'e4'].includes(coupLivre(d, ['d4', 'd5', 'c4', 'dxc4'], () => 0.99)));
  assert.equal(coupLivre(d, ['d4', 'h5', 'Nf3', 'h4']), null); // sorti du livre : Stockfish joue
  for (let i = 0; i < 20; i++) assert.equal(coupLivre(d, [], () => i / 20), 'd4'); // toujours 1.d4
});

test('Dimitry : Sicilienne avec les Noirs', () => {
  const d = amiDe('dimitry');
  assert.equal(coupLivre(d, ['e4']), 'c5');
  for (let i = 0; i < 20; i++) assert.equal(coupLivre(d, ['e4'], () => i / 20), 'c5'); // toujours 1…c5
  assert.equal(coupLivre(d, ['e4', 'c5', 'Nf3'], () => 0), 'Nc6');
  assert.ok(coupLivre(d, ['d4'])); // contre 1.d4 : ses vraies réponses
});

test('chaque coup du livre est légal, chaque ami a son dessin et ses phrases', () => {
  for (const a of AMIS) {
    assert.ok(persoExiste(a.perso));
    assert.match(profSvg('clin', { perso: a.perso }), new RegExp(`data-perso="${a.perso}"`));
    for (const camp of ['w', 'b']) for (const [k, lot] of Object.entries(a.livre[camp])) for (let j = 0; j < lot.length; j++) {
      const h = k ? k.split(' ') : [];
      assert.equal(h.length % 2 ? 'b' : 'w', camp, k);
      assert.ok(coupLivre(a, h, () => (j + 0.5) / lot.length * 0.999), k);
    }
    for (const m of ['debut', 'jePrends', 'tuPrends', 'echec', 'gagne', 'perd', 'nulle']) assert.ok(phraseAmi(a, m).length > 0, m);
  }
});

test('Dimitry annonce son ouverture en la jouant, pas avant', () => {
  const d = amiDe('dimitry');
  assert.equal(annonceAmi(d, ['d4', 'd5']), 'Ok, moi je joue le Gambit dame !');
  assert.equal(annonceAmi(d, ['e4']), 'Ok, moi je joue la Sicilienne !');
  assert.equal(annonceAmi(d, []), '');
  for (let i = 0; i < 20; i++) assert.doesNotMatch(phraseAmi(d, 'debut', () => i / 20), /Gambit|Sicilienne/);
  assert.ok(d.hasard > 0.5);
});

test('Vincent : ses vrais premiers coups (1.d4 / 1.e4 ; 1…e5 contre 1.e4), rien d’imposé', () => {
  const v = amiDe('vincent');
  assert.equal(coupLivre(v, [], () => 0), 'd4');
  assert.equal(coupLivre(v, [], () => 0.99), 'e4');
  assert.equal(coupLivre(v, ['e4']), 'e5');
  assert.ok(['Nc6', 'Nf6'].includes(coupLivre(v, ['e4', 'e5', 'Nf3'])));
  assert.match(profSvg('content', { perso: 'vincent' }), /data-perso="vincent"/);
});
