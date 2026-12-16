import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from '../../site/vendor/chess.js';
import { pourquoiMauvais } from '../../site/js/ton-core.js';

const c = new Chess(); c.move('d4'); c.move('e5');
const fen = c.fen(); // Blancs au trait

test('pièce perdue : la réponse calculée et la perte, en notation française', () => {
  assert.equal(pourquoiMauvais({ fen, uci: 'c1g5', pv: ['d8g5', 'g1f3'], ecart: 320 }), 'Après Fg5, l’adversaire répond Dxg5 et gagne une pièce.');
  assert.equal(pourquoiMauvais({ fen, uci: 'c1g5', pv: ['d8g5', 'g1f3'], ecart: 320, lang: 'en' }), 'After Bg5, your opponent plays Qxg5 and wins a piece.');
});

test('écart faible : « se joue aussi » ; écart inconnu ou ligne illégale : rien', () => {
  assert.match(pourquoiMauvais({ fen, uci: 'g1f3', pv: ['e5e4'], ecart: 30 }), /se joue aussi/);
  assert.equal(pourquoiMauvais({ fen, uci: 'g1f3', pv: ['e5e4'], ecart: null }), '');
  assert.equal(pourquoiMauvais({ fen, uci: 'g1f3', pv: ['a1a8'], ecart: 400 }), '');
  assert.equal(pourquoiMauvais({ fen, uci: 'a1a5', pv: ['e5e4'], ecart: 400 }), '');
});

test('pas de matériel perdu : avantage ou position moins bonne ; mat annoncé', () => {
  assert.equal(pourquoiMauvais({ fen, uci: 'g1f3', pv: ['e5e4', 'f3d2'], ecart: 200 }), 'Après Cf3, l’adversaire répond e4 et prend l’avantage.');
  assert.match(pourquoiMauvais({ fen, uci: 'g1f3', pv: ['e5e4', 'f3d2'], ecart: 90 }), /devient moins bonne/);
  assert.match(pourquoiMauvais({ fen, uci: 'g1f3', pv: ['e5e4'], ecart: 900, mat: true }), /mat forcé/);
});

test('pion gagné : un échange équilibré ne compte pas comme une perte', () => {
  // 2.dxe5 Cc6 3.Cf3 : pion gagné par les Blancs, pas perdu → pas de « gagne un pion »
  assert.doesNotMatch(pourquoiMauvais({ fen, uci: 'd4e5', pv: ['b8c6', 'g1f3'], ecart: 100 }), /gagne/);
});

test('révisions : au plus 10 par jour, remis à zéro le lendemain', async () => {
  const { revisionsReste, noterRevisionJour, PLAFOND_REVISION } = await import('../../site/js/training-core.js');
  const auj = new Date(2026, 11, 16, 10);
  let j = null;
  assert.equal(revisionsReste(j, auj), PLAFOND_REVISION);
  for (let i = 0; i < 12; i++) j = noterRevisionJour(j, auj);
  assert.equal(revisionsReste(j, auj), 0);
  assert.equal(revisionsReste(j, new Date(2026, 11, 17, 8)), PLAFOND_REVISION);
  assert.deepEqual(noterRevisionJour(j, new Date(2026, 11, 17, 8)), { d: '2026-12-17', n: 1 });
});
