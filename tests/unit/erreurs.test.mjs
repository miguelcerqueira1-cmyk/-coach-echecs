import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extraire, noterPartie, compte, marquer, aFaire, verdict, entreeRevanche, aAnalyser, cpPour } from '../../site/js/erreurs-core.js';
import { analyseGame } from '../../site/js/games-core.js';

// Partie de Légal : je joue les Blancs ; l'adversaire gaffe 4…g6 ? et je réponds 5.h3 (cadeau manqué) ;
// puis je gaffe moi-même 6.Bxf7+ ?? (évaluations fictives fournies, comme celles de Stockfish).
const game = { id: 'li-test', color: 'w', white: 'Moi', black: 'Adv', speed: 'Blitz', date: '2026-12-12T10:00:00Z', url: 'https://lichess.org/test',
  san: ['e4', 'e5', 'Nf3', 'd6', 'Bc4', 'Bg4', 'Nc3', 'g6', 'h3', 'Bxf3'] };
const evals = [
  { cp: 30, best: 'e2e4' }, { cp: 30, best: 'e7e5' }, { cp: 30, best: 'g1f3' }, { cp: 40, best: 'd7d6' }, { cp: 40, best: 'f1c4' },
  { cp: 40, best: 'g8f6' }, { cp: 60, best: 'b1c3' }, { cp: 60, best: 'g8f6' }, { cp: 250, best: 'f3e5' }, { cp: 20, best: 'g4f3' }, { cp: 20, best: null },
];

test('extraire : cadeau manqué (gaffe adverse, mon coup suivant en perd l’essentiel), avec le contexte de la partie', () => {
  const ex = extraire(game, analyseGame(game, evals));
  const c = ex.find((e) => e.type === 'cadeau');
  assert.ok(c, JSON.stringify(ex.map((e) => [e.i, e.type])));
  assert.equal(c.i, 8);
  assert.equal(c.best, 'f3e5');
  assert.equal(c.joue, 'h3');
  assert.equal(c.dernier, 'g7g6');
  assert.equal(c.ctx.adv, 'Adv');
  assert.equal(c.ctx.url, 'https://lichess.org/test#9');
  assert.equal(c.ctx.coup, '5.');
});

test('noterPartie : une fois par partie ; compte, marquer et Ta revanche', () => {
  let d = { ex: [], faites: {}, parties: [] };
  d = noterPartie(d, game, analyseGame(game, evals));
  const n = d.ex.length;
  assert.ok(n >= 1);
  d = noterPartie(d, game, analyseGame(game, evals));
  assert.equal(d.ex.length, n);
  assert.equal(compte(d).total, n);
  const e = aFaire(d)[0];
  d = marquer(d, e.id, false);
  assert.equal(compte(d).total, n - 1);
  const r = entreeRevanche(e, 1300);
  assert.deepEqual(r, [`e:${e.id}`, e.fenAvant, `${e.dernier} ${e.best}`, 1300]);
});

test('verdict : meilleur coup, coup de la partie, autre coup jugé par Stockfish (à 0,5 pion près)', () => {
  const e = extraire(game, analyseGame(game, evals)).find((x) => x.type === 'cadeau');
  assert.equal(verdict(e, 'f3e5'), 'meilleur');
  assert.equal(verdict(e, 'h2h3'), 'partie');
  assert.equal(verdict(e, 'd2d3'), 'non'); // sans calcul de Stockfish : refusé
  // Après d3, Noirs au trait : score -230 pour les Noirs = +230 pour moi (avant : +250) → accepté.
  assert.equal(verdict(e, 'd2d3', { type: 'cp', value: -230 }), 'aussi');
  assert.equal(verdict(e, 'd2d3', { type: 'cp', value: -100 }), 'non');
  assert.equal(cpPour({ type: 'mate', value: 3 }, 'b', 'w'), -1000);
});

test('aAnalyser : les 10 dernières parties, celles sans analyse complète', () => {
  const games = Array.from({ length: 12 }, (_, k) => ({ id: `g${k}`, san: ['e4', 'e5'] }));
  const cache = { g0: { evals: [{}, {}, {}] }, g1: { evals: [{}] } };
  const a = aAnalyser(games, cache);
  assert.equal(a.dernieres.length, 10);
  assert.equal(a.restantes.length, 9);
});
