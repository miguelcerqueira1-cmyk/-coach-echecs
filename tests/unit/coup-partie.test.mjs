import { test } from 'node:test';
import assert from 'node:assert/strict';
import { expliquerCoup, bilanCoups } from '../../site/js/coup-partie-core.js';

const DEPART = 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3';

test('coup de la partie : meilleur coup, avec un fait chess.js comme raison', () => {
  const v = expliquerCoup({ fenAvant: DEPART, uci: 'f1b5', avant: { type: 'cp', value: 30 }, apres: { type: 'cp', value: 30 }, meilleur: 'f1b5' });
  assert.equal(v.id, 'meilleur');
  assert.equal(v.san, 'Fb5');
  assert.equal(v.mieux, null);
});

test('coup de la partie : bon coup (pas le meilleur, perte faible)', () => {
  const v = expliquerCoup({ fenAvant: DEPART, uci: 'b1c3', avant: { type: 'cp', value: 30 }, apres: { type: 'cp', value: 10 }, meilleur: 'f1b5' });
  assert.equal(v.id, 'bon');
  assert.match(v.pourquoi, /développe une pièce mineure/);
});

test('coup de la partie : gaffe expliquée par la meilleure réponse de Stockfish (prise), et le meilleur coup', () => {
  const v = expliquerCoup({ fenAvant: DEPART, uci: 'f1a6', avant: { type: 'cp', value: 30 }, apres: { type: 'cp', value: -300 }, meilleur: 'f1b5', reponse: 'b7a6' });
  assert.equal(v.id, 'gaffe');
  assert.match(v.pourquoi, /L’ordinateur peut répondre bxa6 et prendre ton Fou en a6, sans que tu puisses reprendre\./);
  assert.equal(v.mieux, 'Fb5');
  assert.deepEqual(bilanCoups([v, { id: 'meilleur' }, { id: 'bon' }, { id: 'bon' }]), { meilleur: 1, bon: 2, imprecision: 0, erreur: 0, gaffe: 1 });
});

test('coup de la partie : coup illégal ou score absent → rien', () => {
  assert.equal(expliquerCoup({ fenAvant: DEPART, uci: 'e1e5', avant: { type: 'cp', value: 0 }, apres: { type: 'cp', value: 0 } }), null);
  assert.equal(expliquerCoup({ fenAvant: DEPART, uci: 'f1b5', avant: null, apres: { type: 'cp', value: 0 } }), null);
});

test('coup de la partie : la réponse adverse qui attaque une pièce est décrite (fait chess.js)', () => {
  const v = expliquerCoup({ fenAvant: DEPART, uci: 'd2d3', avant: { type: 'cp', value: 30 }, apres: { type: 'cp', value: -120 }, meilleur: 'f1b5', reponse: 'c6d4' });
  assert.equal(v.id, 'erreur');
  assert.match(v.pourquoi, /L’ordinateur peut répondre Cd4, qui attaque ton Cavalier en f3\./);
});
