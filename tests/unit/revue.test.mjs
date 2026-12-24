// Revue coup par coup de Mes parties (revue-core.js) : phrases tirées des évaluations Stockfish, rien d'inventé.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { notesRevue, compteMesCoups, prochaineFaute } from '../../site/js/revue-core.js';

const partie = { san: ['f3', 'e5', 'g4', 'Qh4#'], color: 'w' };
// Évaluations (Blancs) de chaque position et meilleur coup calculé.
const evals = [
  { cp: 20, best: 'e2e4' },
  { cp: -40, best: 'e7e5' },
  { cp: -60, best: 'g2g3' },
  { cp: -1000, best: 'd8h4' },
  { cp: -1000, best: null },
];

test('revue : ma gaffe expliquée avec la réponse adverse, le bon coup, et la faute retrouvée', () => {
  const n = notesRevue(partie, evals);
  assert.equal(n.length, 4);
  assert.equal(n[2].moi, true);
  assert.equal(n[2].id, 'gaffe');
  assert.match(n[2].phrase, /Ton adversaire pouvait faire échec et mat : Dh4#\./);
  assert.equal(n[2].mieux, 'g3');
  assert.equal(n[2].mieuxUci, 'g2g3');
  assert.equal(n[3].moi, false);
  assert.equal(n[3].label, 'Coup de ton adversaire');
  assert.equal(prochaineFaute(n), 2);
  assert.equal(prochaineFaute(n, 2), 2, 'après la dernière faute, on revient à la première');
  const c = compteMesCoups(n);
  assert.equal(c.gaffe, 1);
});

test('revue : faute adverse, avec ma meilleure réponse et si je l’ai jouée', () => {
  const p = { san: ['e4', 'f6', 'd4', 'g5', 'Qh5#'], color: 'w' };
  const ev = [
    { cp: 30, best: 'e2e4' }, { cp: 30, best: 'e7e5' }, { cp: 120, best: 'd2d4' },
    { cp: 150, best: 'e7e6' }, { cp: 1000, best: 'd1h5' }, { cp: 1000, best: null },
  ];
  const n = notesRevue(p, ev);
  assert.equal(n[3].adversaire, true);
  assert.match(n[3].label, /Faute de ton adversaire/);
  assert.match(n[3].phrase, /Tu pouvais en profiter avec Dh5#\. Tu l’as trouvé ✔/);
});
