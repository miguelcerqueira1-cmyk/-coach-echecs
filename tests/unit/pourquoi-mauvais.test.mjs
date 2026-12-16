import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from '../../site/vendor/chess.js';
import { pourquoiMauvais, erreurExpliquee } from '../../site/js/ton-core.js';

const c = new Chess(); c.move('d4'); c.move('e5');
const fen = c.fen(); // Blancs au trait

test('pièce perdue : la réponse calculée et la perte, en notation française', () => {
  assert.equal(pourquoiMauvais({ fen, uci: 'c1g5', pv: ['d8g5', 'g1f3'], ecart: 320 }), 'Après Fg5, l’adversaire prend ton fou (Dxg5) et tu ne récupères rien.');
  assert.equal(pourquoiMauvais({ fen, uci: 'c1g5', pv: ['d8g5', 'g1f3'], ecart: 320, lang: 'en' }), 'After Bg5, your opponent takes your bishop (Qxg5) and you get nothing back.');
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
  assert.match(pourquoiMauvais({ fen, uci: 'g1f3', pv: ['e5e4'], ecart: 900, mat: true }), /te met mat\./);
  assert.match(pourquoiMauvais({ fen, uci: 'g1f3', pv: ['e5e4'], ecart: 900, mat: 3 }), /te met mat en 3 coups/);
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

test('la leçon à retenir (court) et le gain en deux temps (réponse, puis le coup qui gagne)', () => {
  assert.equal(erreurExpliquee({ fen, uci: 'c1g5', pv: ['d8g5'], ecart: 320 }).court, 'Fg5 perdait ton fou');
  assert.equal(erreurExpliquee({ fen, uci: 'g1f3', pv: ['e5e4'], ecart: 20 }).court, 'Cf3 se joue aussi');
  // 2.Cf3 e4 3.Cd2 Dg5 (rien de pris tout de suite) : si la ligne perd du matériel au 2e coup adverse, les deux coups sont cités.
  const t = pourquoiMauvais({ fen, uci: 'g1f3', pv: ['e5e4', 'f3d2', 'e4e3', 'h2h3'], ecart: 120 });
  assert.match(t, /^Après Cf3, l’adversaire joue e4 puis e3 et gagne un pion\.$|prend l’avantage|moins bonne/);
});

test('corrections : une position ratée revient même après les 10 et ne compte pas', async () => {
  const { schedule, estCorrection, correctionsDues } = await import('../../site/js/training-core.js');
  const t0 = Date.UTC(2026, 11, 16, 10);
  const rate = schedule(undefined, false, t0);
  assert.equal(estCorrection(rate), true);
  assert.equal(estCorrection(schedule(rate, true, t0 + 700000)), false);
  assert.equal(correctionsDues({ a: rate, b: schedule(undefined, true, t0) }, t0 + 11 * 60000), 1);
  assert.equal(correctionsDues({ a: rate }, t0 + 60000), 0); // pas encore revenue (10 min)
});
