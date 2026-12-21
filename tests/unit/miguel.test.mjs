// Miguel adversaire (miguel-core.js) : 6 versions, déblocage, pièces données, phrases jamais vides.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VERSIONS, versionDe, debloquee, niveauxOuverts, noterTenue, perteCoup, estDonnee, phrase, noterPartie, MAX_PARTIES } from '../../site/js/miguel-core.js';

test('6 versions couvrent les niveaux 0 à 10 sans trou', () => {
  assert.equal(VERSIONS.length, 6);
  const tous = VERSIONS.flatMap((v) => v.niveaux).sort((a, b) => a - b);
  assert.deepEqual(tous, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.equal(versionDe(0).id, 'tranquille');
  assert.equal(versionDe(10).id, 'afond');
});

test('déblocage : la 1re ouverte, la suivante quand la précédente est tenue (ou déjà jouée à ce niveau)', () => {
  let d = { tenues: {} };
  assert.deepEqual(niveauxOuverts(d), [0, 1]);
  assert.equal(debloquee(d, 'joueur'), false);
  d = noterTenue(d, 'tranquille', '2026-12-21');
  assert.equal(debloquee(d, 'joueur'), true);
  assert.equal(debloquee(d, 'serieux'), false);
  // Qui jouait déjà au niveau 5 garde ses niveaux.
  assert.equal(debloquee({ tenues: {} }, 'serieux', { 5: { v: 1, n: 0, d: 0 } }), true);
});

test('pièce donnée : laisser la dame en prise compte, un échange égal non', () => {
  // Après 1.e4 d6 : Dg4 ? laisse la dame au fou c8 (la diagonale est ouverte).
  const fen = 'rnbqkbnr/ppp1pppp/3p4/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2';
  assert.ok(estDonnee(fen, { from: 'd1', to: 'h5' }) === false, 'Dh5 ne donne rien');
  assert.ok(estDonnee(fen, { from: 'd1', to: 'g4' }), 'Dg4 laisse la dame au fou c8');
  // Échange égal : 1.e4 d5 2.exd5 Dxd5 — prendre d5 ne donne rien.
  assert.equal(perteCoup('rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', { from: 'e4', to: 'd5' }), 0);
});

test('phrases : toujours une phrase, pour chaque moment et chaque version', () => {
  for (const v of VERSIONS) for (const m of ['debut', 'jePrends', 'tuPrends', 'echec', 'gagne', 'perd', 'nulle']) {
    assert.ok(phrase(m, v.id, () => 0).length > 3, `${m} ${v.id}`);
  }
});

test('pièces données : une partie notée seulement après quelques coups, liste bornée', () => {
  let d = { tenues: {} };
  d = noterPartie(d, { donnees: 2, coups: 3, date: '2026-12-21' });
  assert.equal(d.parties, undefined);
  d = noterPartie(d, { donnees: 1, coups: 20, date: '2026-12-21' });
  assert.deepEqual(d.parties, [{ d: '2026-12-21', n: 1, c: 20 }]);
  for (let i = 0; i < MAX_PARTIES + 5; i++) d = noterPartie(d, { donnees: 0, coups: 12, date: 'x' });
  assert.equal(d.parties.length, MAX_PARTIES);
});
