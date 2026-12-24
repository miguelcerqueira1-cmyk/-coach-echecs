import { test } from 'node:test';
import assert from 'node:assert/strict';

test('Entraîne-toi en solo : nom découpé en ouverture + variante, dernier nom connu de la ligne', async () => {
  globalThis.window ??= { addEventListener() {} };
  const { decouperNom, dernierNom } = await import('../../site/js/seul.js');
  assert.deepEqual(decouperNom('Italian Game: Giuoco Piano'), { famille: 'Italian Game', variante: 'Giuoco Piano' });
  assert.deepEqual(decouperNom('Caro-Kann Defense'), { famille: 'Caro-Kann Defense', variante: '' });
  assert.equal(decouperNom(''), null);
  const { Chess } = await import('../../site/vendor/chess.js');
  const { cle } = await import('../../site/js/ouverture-core.js');
  const c = new Chess();
  c.move('e4');
  const ouv = { eco: { [cle(c.fen())]: ['B00', 'King\'s Pawn Game'] } };
  // Après 1.e4 a6 (hors base), le nom reste le dernier connu.
  assert.deepEqual(dernierNom(ouv, ['e4', 'a6']), { eco: 'B00', name: 'King\'s Pawn Game' });
  assert.equal(dernierNom(ouv, []), null);
});
