import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from '../../site/vendor/chess.js';
import * as M from '../../site/js/mondes-core.js';

test('Mondes : 5 mondes, 12 cours dans le monde 1, textes FR + EN', () => {
  assert.equal(M.MONDES.length, 5);
  assert.equal(M.COURS[1].length, 12);
  assert.equal(new Set(M.COURS[1].map((c) => c.id)).size, 12);
  for (const c of M.COURS[1]) {
    for (const t of [c.titre, c.sous, ...c.explication.map((e) => e.texte), ...c.memo]) { assert.equal(t.length, 2); assert.ok(t[0] && t[1]); }
    assert.ok(c.explication.length >= 1 && c.memo.length === 3);
  }
});

test('Marche du pion : 2e rangée au départ, double pas, Dame après 5 mondes', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(M.rangeePion), [2, 4, 5, 6, 7, 8]);
});

test('Exercices : 5 à 7 par cours, justes d’après chess.js', () => {
  for (const c of M.COURS[1]) {
    const ex = M.exercicesDe(1, c.id, 1);
    assert.ok(ex.length >= 5 && ex.length <= 7, c.id);
    for (const e of ex) {
      if (e.type === 'etoiles') {
        assert.ok(Number.isFinite(e.optimum) && e.optimum >= e.etoiles.length);
        assert.ok(!e.etoiles.includes(e.from));
      }
      if (e.type === 'ouinon') assert.equal(M.destinations(e.fen, e.from).includes(e.cible), e.reponse);
      if (e.type === 'prendre') assert.ok(M.partie(e.fen).moves({ square: e.from, verbose: true }).some((m) => m.captured));
      if (e.type === 'mieux') {
        const prises = M.partie(e.fen).moves({ square: e.from, verbose: true }).filter((m) => m.captured);
        const best = prises.find((m) => m.to === e.bonne);
        assert.ok(prises.every((m) => M.VALEURS[m.captured] <= M.VALEURS[best.captured]));
      }
      if (e.type === 'coup') {
        const flag = { roque: /[kq]/, passant: /e/, promotion: /p/ }[e.special];
        assert.ok(new Chess(e.fen).moves({ verbose: true }).some((m) => flag.test(m.flags)), `${c.id} ${e.fen}`);
      }
      if (e.type === 'choix') assert.ok(e.bonne >= 0 && e.bonne < e.options.length);
      if (e.type === 'toutes') assert.deepEqual([...e.cases].sort(), M.destinations(e.fen, e.from).sort());
      // Jamais de pion sur la 1re ou la 8e rangée (chess.js plante sur une telle position).
      if (e.fen) { const r = e.fen.split(' ')[0].split('/'); assert.doesNotMatch(r[0] + r[7], /[pP]/, `${c.id} ${e.fen}`); }
    }
  }
});

test('Roque : la réponse « peux-tu roquer ? » vient de chess.js', () => {
  const qs = [0, 1, 2, 3, 4, 5, 6].flatMap((g) => M.exercicesDe(1, 'roque', g).filter((e) => e.type === 'choix'));
  for (const q of qs) assert.equal(q.bonne === 0, new Chess(q.fen).moves({ verbose: true }).some((m) => m.flags.includes('k')));
  assert.ok(qs.some((q) => q.bonne === 0) && qs.some((q) => q.bonne === 1));
});

test('Étoiles, révisions conseillées, maîtrise', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 9].map(M.etoilesDe), [3, 3, 2, 2, 1, 1]);
  let d = M.vide();
  assert.ok(M.coursOuvert(d, 1, 0) && !M.coursOuvert(d, 1, 1));
  ({ d } = M.finirCours(d, 1, 'echiquier', 3, '2026-12-19'));
  assert.equal(M.etatCours(d, 1, 'echiquier').prochaine, '2026-12-22');
  assert.ok(M.coursOuvert(d, 1, 1));
  assert.deepEqual(M.aRevoir(d, '2026-12-21'), []);
  assert.deepEqual(M.aRevoir(d, '2026-12-22'), [{ monde: 1, id: 'echiquier' }]);
  const rev = M.revisionDuJour(d, '2026-12-22');
  assert.ok(rev.length >= 1 && rev.length <= 5 && rev.every((e) => e.cours.id === 'echiquier'));
  d = M.noterRevision(d, rev.map((e) => ({ ...e, ok: true })), '2026-12-22');
  assert.equal(M.etatCours(d, 1, 'echiquier').reussites, 1);
  assert.deepEqual(M.aRevoir(d, '2026-12-22'), []); // déjà revu aujourd'hui
  d = M.noterRevision(d, [{ cours: { monde: 1, id: 'echiquier' }, ok: false }], '2026-12-28');
  assert.equal(M.etatCours(d, 1, 'echiquier').prochaine, '2026-12-29');
  d = M.noterRevision(d, [{ cours: { monde: 1, id: 'echiquier' }, ok: true }], '2026-12-29');
  assert.ok(M.estMaitrise(M.etatCours(d, 1, 'echiquier')));
  assert.deepEqual(M.aRevoir(d, '2027-03-01'), []); // maîtrisé : plus de révision
});

test('Examen : 20 exercices de tout le monde, 80 % demandé, puis le monde est fini', () => {
  const ex = M.examenDe(1, 2);
  assert.equal(ex.length, M.EXAMEN_TAILLE);
  assert.ok(M.examenReussi(16) && !M.examenReussi(15));
  let d = M.noterExamenExercices(M.vide(), 1, 17);
  assert.ok(M.exercicesExamenOk(d, 1));
  assert.ok(!M.mondeOuvert(d, 2));
  d = M.finirMonde(d, 1);
  assert.ok(M.mondeOuvert(d, 2) && M.mondesFinis(d) === 1 && !d.fini);
});

test('Bataille de pions : fin de partie et coups de l’ordinateur légaux', () => {
  assert.equal(M.issueBataille(M.BATAILLE_FEN), null);
  assert.equal(M.issueBataille('4P3/pppp1ppp/8/8/8/8/8/8 b - - 0 1'), 'v');
  assert.equal(M.issueBataille('8/8/8/8/8/8/PPPPPPP1/7q w - - 0 1'), 'd');
  const fen = 'rnbqkbnr/8/8/8/8/8/8/8 b - - 0 1'.replace('rnbqkbnr', '8');
  assert.equal(M.coupBataille(fen), null);
  // L'ordinateur prend quand il peut.
  const m = M.coupBataille('8/8/8/3p4/4P3/8/8/8 b - - 0 1', () => 0);
  assert.ok(m.captured);
});
