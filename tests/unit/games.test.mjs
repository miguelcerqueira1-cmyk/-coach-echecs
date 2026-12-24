import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  parseLichessGame, parseChessComGame, repertoireDeviation, analyseGame, bilan, whiteCp, classify, moveNo,
} from '../../site/js/games-core.js';

const data = JSON.parse(readFileSync(new URL('../../site/data/repertoire.json', import.meta.url), 'utf8'));

test('lecture d’une partie Lichess (NDJSON)', () => {
  const g = parseLichessGame({
    id: 'abcd1234', rated: true, variant: 'standard', speed: 'blitz', createdAt: 1760000000000, status: 'mate', winner: 'white',
    players: { white: { user: { name: 'LeugiMC' }, rating: 985 }, black: { user: { name: 'Adv' }, rating: 1010 } },
    opening: { eco: 'D06', name: 'Queen\'s Gambit' }, moves: 'd4 d5 c4 Bf5',
  }, 'leugimc');
  assert.equal(g.color, 'w');
  assert.equal(g.outcome, 'victoire');
  assert.equal(g.speed, 'Blitz');
  assert.deepEqual(g.san, ['d4', 'd5', 'c4', 'Bf5']);
  assert.equal(g.url, 'https://lichess.org/abcd1234');
  assert.equal(parseLichessGame({ variant: 'chess960', players: {} }, 'x'), null);
});

test('lecture d’une partie Chess.com (archive mensuelle)', () => {
  const g = parseChessComGame({
    url: 'https://www.chess.com/game/live/123', rules: 'chess', time_class: 'blitz', rated: true, end_time: 1760000000,
    white: { username: 'Adv', rating: 900, result: 'win' }, black: { username: 'QG_Miguel', rating: 880, result: 'checkmated' },
    pgn: '[Event "Live Chess"]\n[White "Adv"]\n[Black "QG_Miguel"]\n[Result "1-0"]\n[ECO "B12"]\n[ECOUrl "https://www.chess.com/openings/Caro-Kann-Defense-Advance-Variation"]\n\n1. e4 c6 2. d4 d5 3. e5 Bf5 1-0',
  }, 'qg_miguel');
  assert.equal(g.color, 'b');
  assert.equal(g.outcome, 'défaite');
  assert.equal(g.site, 'Chess.com');
  assert.match(g.opening, /^B12 Caro Kann Defense Advance Variation$/);
  assert.equal(g.san.length, 6);
});

const game = (san, color) => ({ san, color });

test('sortie du répertoire par le joueur, avec la fiche attendue', () => {
  const d = repertoireDeviation(game(['d4', 'd5', 'Nf3'], 'w'), data.entries);
  assert.equal(d.rep, 'gd');
  assert.equal(d.who, 'moi');
  assert.equal(moveNo(d.ply), '2.');
  assert.deepEqual(d.expected, ['c4']);
});

test('interversion de coups : même position que dans une fiche, pas de faux reproche de sortie (audit 24 déc.)', () => {
  for (const san of [['d4', 'Nf6', 'c4', 'e6', 'Nc3', 'd5', 'Bg5'], ['d4', 'e6', 'c4', 'd5', 'Nc3', 'Nf6', 'Bg5']]) {
    const d = repertoireDeviation(game(san, 'w'), data.entries);
    assert.equal(d.rep, 'gd', san.join(' '));
    assert.notEqual(d.who, 'moi', san.join(' '));
  }
});

test('erreur adverse connue non punie (2…Fg4 ? 3.cxd5 au lieu de Db3)', () => {
  const d = repertoireDeviation(game(['d4', 'd5', 'c4', 'Bg4', 'cxd5'], 'w'), data.entries);
  assert.equal(d.who, 'adversaire-erreur');
  assert.equal(d.err.id, 'gd-fg4');
  assert.equal(d.punished, false);
  assert.deepEqual(d.expected, ['Qb3']);
});

test('Caro-Kann : 1…e5 contre 1.e4 est une sortie du répertoire ; 1.d4 d5 avec les Noirs relève du GD refusé ; contre 1.c4, hors répertoire (sauf « Contre l’Anglaise »)', () => {
  // Joueur Caro-Kann (choix d'origine) : 1…e5 sort de SON répertoire, même si « 1…e5 (Noirs) » existe.
  assert.equal(repertoireDeviation(game(['e4', 'e5'], 'b'), data.entries, ['gd', 'ck', 'gdr-noirs']).who, 'moi');
  assert.equal(repertoireDeviation(game(['e4', 'e5'], 'b'), data.entries, ['e5-noirs']).rep, 'e5-noirs');
  assert.equal(repertoireDeviation(game(['d4', 'd5'], 'b'), data.entries).rep, 'gdr-noirs');
  assert.equal(repertoireDeviation(game(['c4', 'e5'], 'b'), data.entries, ['gd', 'ck']).rep, null);
  assert.equal(repertoireDeviation(game(['c4', 'e5'], 'b'), data.entries).rep, 'contre-anglaise');
});

test('analyse : gaffe détectée par la perte d’évaluation, bilan factuel', () => {
  // 1.e4 e5 2.Dh5 Cc6 3.Fc4 Cf6?? 4.Dxf7# — nous avons les Noirs.
  const g = game(['e4', 'e5', 'Qh5', 'Nc6', 'Bc4', 'Nf6', 'Qxf7#'], 'b');
  const evals = [
    { cp: 30, best: 'e2e4' }, { cp: 30, best: 'e7e5' }, { cp: 30, best: 'g1f3' }, { cp: 0, best: 'b8c6' },
    { cp: 0, best: 'f1c4' }, { cp: 0, best: 'g7g6' }, { cp: 1000, best: 'h5f7' }, { cp: 1000, best: null },
  ];
  const plies = analyseGame(g, evals);
  const nf6 = plies[5];
  assert.equal(nf6.san, 'Nf6');
  assert.equal(nf6.cls.id, 'gaffe');
  assert.equal(nf6.bestSan, 'g6');
  assert.equal(plies[6].cls, null, 'le coup joué est le meilleur : pas de faute');
  const b = bilan(g, plies, { who: 'aucun' });
  assert.equal(b.counts.gaffe, 1);
  assert.equal(b.errors[0].san, 'Nf6');
  assert.ok(b.pistes.every((x) => !/\b(N|B|R|Q|K)[a-h]?[1-8]?x?[a-h][1-8]/.test(x.text)), 'notation française dans les pistes');
  assert.ok(b.pistes.length >= 1 && b.pistes.length <= 3);
  assert.ok(b.decisive.some((p) => p.san === 'Nf6'));
});

test('conversions et seuils', () => {
  assert.equal(whiteCp({ type: 'cp', value: 50 }, 'b'), -50);
  assert.equal(whiteCp({ type: 'mate', value: 3 }, 'w'), 1000);
  assert.equal(whiteCp({ type: 'mate', value: 0 }, 'w'), -1000);
  assert.equal(classify(30, -10, 'w'), null);
  assert.equal(classify(30, -50, 'w').id, 'imprecision');
  assert.equal(classify(30, -150, 'w').id, 'erreur');
  assert.equal(classify(30, -400, 'w').id, 'gaffe');
  assert.equal(classify(-600, -350, 'b').id, 'imprecision', 'reste gagnant : jamais plus qu’une imprécision');
});

import { rapport, motifs, lineSan, lineText, pourVous } from '../../site/js/games-core.js';

test('rapport détaillé : erreur expliquée (mat du berger), variante et bon coup, points à retenir', () => {
  const game = { color: 'b', outcome: 'défaite', san: ['e4', 'e5', 'Bc4', 'Nc6', 'Qh5', 'Nf6', 'Qxf7#'] };
  const evals = [30, 30, 30, 30, 30, 30, 1000, 1000].map((cp, i) => ({ cp, best: i === 5 ? 'g7g6' : null }));
  const plies = analyseGame(game, evals);
  const b = bilan(game, plies, null);
  const deep = { 5: { best: { pv: ['g7g6', 'h5f3', 'g8f6'], cp: 30 }, played: { pv: ['h5f7'], cp: 1000 } } };
  const r = rapport(game, plies, b, null, deep);
  assert.equal(r.erreurs.length, 1);
  const e = r.erreurs[0];
  assert.equal(e.coup, '3… Cf6');
  assert.equal(e.meilleurCoup, 'g6');
  assert.match(e.pourquoi.join(' '), /maté/);
  assert.equal(e.refutation, '4. Dxf7#');
  assert.equal(e.meilleureLigne, '3… g6 4. Df3 Cf6');
  assert.equal(e.apres, 'perdant (mat en vue)');
  assert.ok(r.aRetenir.some((x) => /échecs adverses/.test(x)));
  assert.equal(r.exercices[0].i, 5);
  assert.match(r.synthese, /Tu as perdu/);
});

test('motifs tactiques : fourchette de Cavalier et matériel', () => {
  // Cavalier en c7 : fourchette Roi e8 + Tour a8.
  const fen = 'r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1';
  const m = motifs(fen, lineSan(fen, ['b5c7', 'e8d7', 'c7a8']), 'w');
  assert.ok(m.some((x) => x.id === 'fourchette' && x.qui === 'moi'));
  assert.ok(m.some((x) => x.id === 'materiel-gagne' && x.n === 5));
  assert.equal(lineText(fen, ['Nc7+', 'Kd7']), '1. Cc7+ Rd7');
  assert.equal(pourVous(-120, 'b'), '+1,2');
});

test('vraies erreurs : position à retravailler (sortie, punition manquée), enregistrement et validation', async () => {
  const { positionARevoir } = await import('../../site/js/games-core.js');
  const { recordSortie, vraiesErreurs, markCorrige, dashboard } = await import('../../site/js/progress.js');
  // Sortie : 2.Cf3 au lieu de 2.c4 → position après 1.d4 d5, attendu c2c4.
  const g1 = { ...game(['d4', 'd5', 'Nf3', 'Nf6'], 'w'), id: 'li-a', date: '2026-10-20T10:00:00Z' };
  const p1 = positionARevoir(g1, repertoireDeviation(g1, data.entries));
  assert.deepEqual(p1, { kind: 'sortie', moves: ['d2d4', 'd7d5'], expected: ['c2c4'], played: 'Nf3', ply: 2, color: 'w', texte: null, ficheNom: p1.ficheNom });
  // Punition manquée : après 2…Fg4 ?, attendu Db3 (1er coup de la punition vérifiée).
  const g2 = { ...game(['d4', 'd5', 'c4', 'Bg4', 'cxd5'], 'w'), id: 'li-b', date: '2026-10-21T10:00:00Z' };
  const p2 = positionARevoir(g2, repertoireDeviation(g2, data.entries));
  assert.equal(p2.kind, 'punition');
  assert.deepEqual(p2.moves, ['d2d4', 'd7d5', 'c2c4', 'c8g4']);
  assert.deepEqual(p2.expected, ['d1b3']);
  assert.equal(p2.played, 'cxd5');
  assert.ok(p2.texte);
  // Caro-Kann : 1…e5 → attendu c7c6.
  const g3 = game(['e4', 'e5'], 'b');
  assert.deepEqual(positionARevoir(g3, repertoireDeviation(g3, data.entries, ['gd', 'ck'])).expected, ['c7c6']);
  // Rien à retravailler quand la partie suit les fiches.
  const g4 = game(['d4', 'd5', 'c4'], 'w');
  assert.equal(positionARevoir(g4, repertoireDeviation(g4, data.entries)), null);

  let p = { lignes: {}, drills: {}, jours: [], sorties: [{ gameId: 'li-a', ficheId: 'gd-orthodoxe', rep: 'gd', ply: 2, date: g1.date }], cours: {} };
  p = recordSortie(p, { gameId: 'li-a', ficheId: 'gd-orthodoxe', rep: 'gd', ply: 2, date: g1.date, pos: p1, opp: 'Adv' });
  p = recordSortie(p, { gameId: 'li-b', ficheId: 'gd-fg4', rep: 'gd', ply: 3, date: g2.date, pos: p2 });
  p = recordSortie(p, { gameId: 'li-b', ficheId: 'gd-fg4', rep: 'gd', ply: 3, date: g2.date, pos: p2 });
  assert.deepEqual(vraiesErreurs(p).map((x) => x.gameId), ['li-b', 'li-a'], 'une fois par partie, plus récente d’abord ; ancien enregistrement complété');
  assert.equal(p.sorties.length, 2);
  // Une punition manquée n'est pas comptée comme « sortie » dans le tableau de bord.
  const rev = { gd: {}, ck: {} };
  assert.equal(dashboard(data, rev, p).fiches.find((f) => f.id === 'gd-fg4').sorties, 0);
  p = markCorrige(p, 'li-b', Date.UTC(2026, 9, 25));
  assert.deepEqual(vraiesErreurs(p).map((x) => x.gameId), ['li-a']);
});

test('PGN collé : alerte de déviation (erreur adverse connue, sortie de théorie, hors répertoire)', async () => {
  const { alertePgn } = await import('../../site/js/games-core.js');
  const al = (san, color) => { const g = game(san, color); return alertePgn(g, repertoireDeviation(g, data.entries)); };
  const a1 = al(['d4', 'd5', 'c4', 'Bg4', 'cxd5'], 'w');
  assert.equal(a1.niveau, 'warn');
  assert.match(a1.texte, /^Au coup 2… Fg4, l’adversaire a joué une déviation connue \(leçon « .+ »\) ! Elle se punit/);
  assert.deepEqual(a1.ligne.slice(0, 5), ['d4', 'd5', 'c4', 'Bg4', 'Qb3']);
  const a2 = al(['d4', 'd5', 'Nf3'], 'w');
  assert.match(a2.texte, /^Au coup 2\. Cf3, tu sors de la théorie de tes leçons : le coup prévu était c4\./);
  assert.deepEqual(a2.ligne, ['d4', 'd5', 'c4']);
  assert.equal(al(['f4', 'e5'], 'w').niveau, 'info');
});

test('bilan par variante : variante jouée dans une partie, résultats, état « à revoir » / « solide »', async () => {
  const { ficheJouee } = await import('../../site/js/games-core.js');
  const { recordPartie, bilanFiches } = await import('../../site/js/progress.js');
  const orth = data.entries.find((e) => e.id === 'gd-orthodoxe');
  const g = { ...game(orth.san.slice(0, 10).concat(['a3']), 'w') };
  const fj = ficheJouee(g, data.entries, ['gd', 'ck']);
  assert.equal(fj.rep, 'gd');
  assert.ok(fj.ply >= 10);
  assert.equal(ficheJouee(game(['d4', 'd5'], 'w'), data.entries, ['gd']), null, 'moins de 4 demi-coups en commun');
  assert.equal(ficheJouee(g, data.entries, ['ck']), null, 'répertoire non choisi');
  let p = { lignes: {}, drills: {}, jours: [], sorties: [], cours: {} };
  p = recordPartie(p, { gameId: 'a', ficheId: 'x', rep: 'gd', outcome: 'victoire' });
  p = recordPartie(p, { gameId: 'b', ficheId: 'x', rep: 'gd', outcome: 'nulle' });
  p = recordPartie(p, { gameId: 'b', ficheId: 'x', rep: 'gd', outcome: 'victoire' });
  p = recordPartie(p, { gameId: 'c', ficheId: 'y', rep: 'gd', outcome: 'défaite' });
  p = recordPartie(p, { gameId: 'd', ficheId: 'y', rep: 'gd', outcome: 'défaite' });
  p = recordPartie(p, { gameId: 'e', ficheId: 'z', rep: 'gd', outcome: 'victoire', sortie: true });
  p = recordPartie(p, { gameId: 'f', ficheId: 'w', rep: 'gd', outcome: 'en cours' });
  p = recordPartie(p, { gameId: 'g', ficheId: 'v', rep: 'gd', outcome: 'victoire', san: Array(150).fill('e4'), color: 'w', opp: 'Adv', ecart: 3 });
  assert.deepEqual([p.parties.at(-1).san.length, p.parties.at(-1).opp, p.parties.at(-1).ecart], [120, 'Adv', 3], 'coups gardés pour la relecture (120 au plus)');
  const b = bilanFiches(p);
  assert.deepEqual([b.x.n, b.x.v, b.x.etat], [2, 2, 'solide'], 'réimport : mise à jour, pas de doublon');
  assert.equal(b.y.etat, 'revoir');
  assert.equal(b.z.etat, 'revoir', 'sortie de fiche');
  assert.equal(b.w, undefined, 'partie non terminée ignorée');
});

test('qui prend l’avantage : ampleur et moments clés (avantage donné, occasion manquée, cadeau adverse)', async () => {
  const { avantage, avantageTxt, evalTxt, momentsCles, positionMoment } = await import('../../site/js/games-core.js');
  assert.deepEqual(avantage(20), { camp: null, ampleur: 'equilibre' });
  assert.deepEqual(avantage(-120), { camp: 'b', ampleur: 'leger' });
  assert.deepEqual(avantage(250), { camp: 'w', ampleur: 'net' });
  assert.deepEqual(avantage(-1000), { camp: 'b', ampleur: 'decisif' });
  assert.equal(avantageTxt(-210), 'net avantage pour les Noirs');
  assert.equal(evalTxt(-210), '−2,1');
  assert.equal(evalTxt(30), '+0,3');
  const g = { color: 'w' };
  const P = (i, mover, cpBefore, cpAfter, extra = {}) => ({ i, san: 'e4', uci: 'e2e4', mover, cpBefore, cpAfter, loss: Math.max(0, (mover === 'w' ? 1 : -1) * (cpBefore - cpAfter)), cls: { id: 'erreur' }, bestSan: 'd4', bestUci: 'd2d4', ...extra });
  const plies = [
    P(0, 'w', 30, 20, { cls: null }),
    P(1, 'b', 20, 300), // gaffe adverse : cadeau
    P(2, 'w', 300, 120), // occasion manquée (j'avais +3, je retombe à +1,2)
    P(3, 'b', 120, 110, { cls: null }),
    P(4, 'w', 110, -200), // avantage donné
  ];
  const ms = momentsCles(g, plies);
  assert.deepEqual(ms.map((m) => m.type), ['cadeau', 'occasion', 'donne']);
  assert.equal(ms[0].saisi, false); // mon coup suivant perd 1,8 : cadeau pas exploité
  assert.equal(ms[1].apresCadeau, true);
  assert.match(ms[2].explication, /meilleur coup était d4/);
  const pos = positionMoment(g, plies, ms[2]);
  assert.equal(pos.kind, 'moment');
  assert.equal(pos.moves.length, 4);
  assert.deepEqual(pos.expected, ['d2d4']);
  assert.equal(positionMoment(g, plies, ms[0]), null); // coup adverse : rien à rejouer
});
