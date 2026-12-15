import test from 'node:test';
import assert from 'node:assert/strict';
import { phrase, indiceCoup, messageSerie, PHRASES } from '../../site/js/ton-core.js';

const DEPART = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

test('ton : les phrases tournent et existent en FR et EN', () => {
  for (const [cle, l] of Object.entries(PHRASES)) {
    assert.ok(l.length >= 2, cle);
    for (const [fr, en] of l) assert.ok(fr && en && fr !== en);
    assert.notEqual(phrase(cle, 0), phrase(cle, 1));
  }
  assert.equal(phrase('erreur', 1, 'en'), PHRASES.erreur[1][1]);
});

test('ton : l’indice dit vraiment quelle pièce joue (chess.js)', () => {
  assert.equal(indiceCoup(DEPART, 'g1f3'), 'Indice : c’est un coup de ton cavalier.');
  assert.equal(indiceCoup(DEPART, 'e2e4', 'en'), 'Hint: it’s a move by your pawn.');
  // Prise : 1.e4 d5 2.exd5
  assert.equal(indiceCoup('rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 2', 'e4d5'), 'Indice : c’est une prise avec ton pion.');
  // Roque
  assert.equal(indiceCoup('r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', 'e1g1'), 'Indice : c’est le moment de roquer.');
  // Mat du berger : Dxf7#
  assert.equal(indiceCoup('r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', 'h5f7'), 'Indice : ta dame peut faire échec et mat.');
  assert.equal(indiceCoup(DEPART, 'e2e5'), '');
});

test('ton : séries à 3, 5 et tous les 10', () => {
  assert.equal(messageSerie(2), '');
  assert.ok(messageSerie(3));
  assert.ok(messageSerie(5));
  assert.equal(messageSerie(7), '');
  assert.ok(messageSerie(20).includes('20'));
});
