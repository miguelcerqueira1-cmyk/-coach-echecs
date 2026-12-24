import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from '../../site/vendor/chess.js';
import * as M from '../../site/js/mondes-core.js';

test('Mondes : 5 mondes, 11 cours dans le monde 1 (dont « Installer les pièces »), textes FR + EN', () => {
  assert.equal(M.MONDES.length, 5);
  assert.equal(M.COURS[1].length, 11);
  assert.equal(new Set(M.COURS[1].map((c) => c.id)).size, 11);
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
  const qs = [0, 1, 2, 3, 4, 5, 6].flatMap((g) => M.exercicesDe(2, 'roque', g).filter((e) => e.type === 'choix'));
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

test('Monde 2 (le roi) : 11 cours, exercices vérifiés par chess.js', () => {
  assert.equal(M.COURS[2].length, 11);
  assert.ok(M.disponible(2) && M.disponible(3));
  for (const c of M.COURS[2]) {
    for (const t of [c.titre, c.sous, ...c.explication.map((e) => e.texte), ...c.memo]) { assert.equal(t.length, 2); assert.ok(t[0] && t[1]); }
    for (const e of c.explication) new Chess(e.fen); // positions d'explication légales
    for (const g of [0, 1, 2]) {
      const ex = M.exercicesDe(2, c.id, g);
      assert.ok(ex.length >= 5 && ex.length <= 7, `${c.id} : ${ex.length}`);
      for (const e of ex) {
        if (e.type === 'coup') {
          const flag = { roque: /[kq]/, passant: /e/ }[e.special];
          const bons = new Chess(e.fen).moves({ verbose: true }).filter((m) => (flag ? flag.test(m.flags) : M.coupConvient(e.special, e.fen, m)));
          assert.ok(bons.length >= 1, `${c.id} ${e.special} ${e.fen}`);
        }
        if (e.type === 'choix' && e.fen) assert.ok(e.bonne >= 0 && e.bonne < e.options.length);
        if (e.type === 'toutes') assert.deepEqual([...e.cases].sort(), M.destinations(e.fen, e.from).sort());
      }
    }
  }
  // Les réponses « mat / échec / pas d'échec » correspondent à chess.js.
  const ex = M.exercicesDe(2, 'mat', 4);
  for (const e of ex) {
    const c = new Chess(e.fen);
    const vrai = c.isCheckmate() ? 0 : c.inCheck() ? 1 : 2;
    assert.equal(e.bonne, vrai);
  }
});

test('Épreuve du monde 2 : roi et dame contre roi seul', () => {
  assert.equal(M.issueDame(M.DAME_FEN, 0), null);
  assert.equal(M.issueDame('4k3/4Q3/4K3/8/8/8/8/8 b - - 0 1', 3), 'v');
  assert.equal(M.issueDame('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1', 3), 'n'); // pat
  assert.equal(M.issueDame(M.DAME_FEN, M.DAME_COUPS_MAX), 'n');
  // Le roi seul prend la dame si elle n'est pas protégée.
  const m = M.coupRoiSeul('8/8/8/3k4/3Q4/8/8/4K3 b - - 0 1', () => 0);
  assert.equal(m.to, 'd4');
  // Sinon il joue un coup légal.
  const fen = '8/8/8/3k4/8/8/8/3QK3 b - - 0 1';
  const r = M.coupRoiSeul(fen, () => 0.3);
  assert.ok(new Chess(fen).move({ from: r.from, to: r.to }));
});

test('Monde 3 (ne rien donner) : 6 cours, réponses justes d’après chess.js', () => {
  assert.equal(M.COURS[3].length, 6);
  assert.deepEqual(M.pendues('4k3/8/8/8/r2B4/8/8/4K3 w - - 0 1', 'w'), ['d4']);
  assert.deepEqual(M.pendues('4k3/8/8/8/8/2N5/1P6/4K3 w - - 0 1', 'w'), []);
  for (const c of M.COURS[3]) {
    for (const t of [c.titre, c.sous, ...c.explication.map((e) => e.texte), ...c.memo]) { assert.equal(t.length, 2); assert.ok(t[0] && t[1]); }
    for (const e of c.explication) new Chess(e.fen);
    for (const g of [0, 1, 2]) {
      const ex = M.exercicesDe(3, c.id, g);
      assert.ok(ex.length >= 5 && ex.length <= 7, `${c.id} : ${ex.length}`);
      for (const e of ex) {
        if (e.type === 'marquer') assert.deepEqual([...e.cases].sort(), M.attaquees(e.fen, 'w').sort());
        if (e.type === 'coup') assert.ok(new Chess(e.fen).moves({ verbose: true }).some((m) => M.coupConvient(e.special, e.fen, m)));
        if (e.type === 'choix' && e.cible) assert.equal(e.bonne, M.defendue(e.fen, e.cible) ? 0 : 1);
      }
    }
  }
});

test('Épreuve du monde 3 : 12 coups sans rien donner', () => {
  assert.equal(M.issueRien(M.RIEN_FEN, 0), null);
  assert.equal(M.bilanRien(M.RIEN_FEN), 0);
  assert.equal(M.issueRien(M.RIEN_FEN, M.RIEN_COUPS), 'v');
  assert.equal(M.issueRien(M.RIEN_FEN.replace('R1BQK2R', 'R1B1K2R'), 3), 'd'); // dame perdue
  // L'ordinateur prend une pièce gratuite.
  const m = M.coupRien('4k3/8/8/8/2r5/8/3N4/4K3 b - - 0 1'.replace('3N4', '2N5'), () => 0.9);
  assert.equal(m.to, 'c2');
});

test('Mondes 4 et 5 : cours complets, réponses vérifiées par chess.js', () => {
  assert.equal(M.COURS[4].length, 5);
  assert.equal(M.COURS[5].length, 5);
  for (const n of [4, 5]) {
    for (const c of M.COURS[n]) {
      for (const t of [c.titre, c.sous, ...c.explication.map((e) => e.texte), ...c.memo]) { assert.equal(t.length, 2); assert.ok(t[0] && t[1]); }
      for (const e of c.explication) new Chess(e.fen);
      for (const g of [0, 1]) {
        const ex = M.exercicesDe(n, c.id, g);
        assert.ok(ex.length >= 5 && ex.length <= 7, `${c.id} : ${ex.length}`);
        for (const e of ex) {
          if (e.type === 'coup') {
            const bons = new Chess(e.fen).moves({ verbose: true }).filter((m) => (e.special === 'roque' ? /[kq]/.test(m.flags) : M.coupConvient(e.special, e.fen, m)));
            assert.ok(bons.length >= 1, `${c.id} ${e.special} ${e.fen}`);
          }
          if (e.type === 'choix') assert.ok(e.bonne >= 0 && e.bonne < e.options.length, c.id);
        }
      }
    }
  }
  // Fourchette et clouage des explications, vus par chess.js.
  assert.ok(M.coupConvient('fourchette', 'r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1', { from: 'b5', to: 'c7', piece: 'n' }));
  assert.ok(M.coupConvient('cloue', 'r3k3/8/2n5/8/8/8/8/4KB2 w - - 0 1', { from: 'f1', to: 'b5', piece: 'b' }));
  assert.ok(M.coupConvient('mat', '6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', { from: 'a1', to: 'a8', piece: 'r' }));
});

test('Épreuves des mondes 4 et 5', () => {
  const debut = new Chess().fen();
  assert.deepEqual(M.etatDebut(debut), { cavaliers: 0, fous: 0, roque: false });
  const bon = (() => { const c = new Chess(); for (const m of 'e4 e5 Nf3 Nc6 Bc4 Bc5 Nc3 Nf6 d3 d6 Bg5 h6 O-O'.split(' ')) c.move(m); c.move('a6'); return c.fen(); })();
  assert.deepEqual(M.etatDebut(bon), { cavaliers: 2, fous: 2, roque: true });
  assert.equal(M.issueDebut(bon, 7), 'v');
  assert.equal(M.issueDebut(debut, M.DEBUT_COUPS), 'd');
  assert.equal(M.issueEscalier(M.ESCALIER_FEN, 0), null);
  assert.equal(M.issueEscalier('R2k4/1R6/8/8/8/8/8/6K1 b - - 0 1', 5), 'v');
  assert.equal(M.issueEscalier(M.ESCALIER_FEN, M.ESCALIER_COUPS), 'n');
});

test('Ordre des cours : roque et prise en passant au monde 2 (après l’échec), progression gardée', () => {
  assert.deepEqual(M.COURS[2].slice(0, 5).map((c) => c.id), ['echec', 'sortir', 'interdit', 'roque', 'passant']);
  const store = { v: JSON.stringify({ actif: true, cours: { '1:roque': { etoiles: 2 }, '1:tour': { etoiles: 3 } }, examens: {} }), getItem() { return this.v; } };
  const d = M.lire(store);
  assert.ok(d.cours['2:roque'] && !d.cours['1:roque'] && d.cours['1:tour']);
  // Mat du berger : le faire (Blancs) ou l'empêcher (Noirs), d'après chess.js.
  const ex = M.exercicesDe(4, 'berger', 3);
  assert.ok(ex.some((e) => e.special === 'mat') && ex.some((e) => e.special === 'parer'));
  for (const e of ex) assert.ok(new Chess(e.fen).moves({ verbose: true }).some((m) => M.coupConvient(e.special, e.fen, m)));
});

test('Monde N sans faute : un monde par jour dans la routine, jusqu’aux 5 réussis', async () => {
  const R = await import('../../site/js/routine-core.js');
  assert.equal(M.mondeSansFaute({ fini: false }, '2026-12-19'), null);
  assert.equal(R.blocMonde({ fini: false }, '2026-12-19'), null);
  let d = { ...M.vide(), fini: true };
  assert.deepEqual(M.mondeSansFaute(d, '2026-12-19'), { monde: 1, fait: false });
  assert.equal(R.blocMonde(d, '2026-12-19').titre, 'Monde 1 sans faute');
  // Raté : rien ne change, le monde 1 revient.
  assert.deepEqual(M.noterSansFaute(d, 1, false, '2026-12-19'), d);
  d = M.noterSansFaute(d, 1, true, '2026-12-19');
  assert.deepEqual(M.mondeSansFaute(d, '2026-12-19'), { monde: 1, fait: true });
  assert.equal(R.blocMonde(d, '2026-12-19').monde, 1);
  assert.deepEqual(M.mondeSansFaute(d, '2026-12-20'), { monde: 2, fait: false });
  assert.equal(R.blocMonde(d, '2026-12-20').monde, 2);
  for (const n of [2, 3, 4, 5]) d = M.noterSansFaute(d, n, true, '2026-12-20');
  assert.equal(M.mondeSansFaute(d, '2026-12-21'), null);
  assert.equal(R.blocMonde(d, '2026-12-21'), null);
  // En tête de la routine du jour.
  const blocs = R.blocsDuJour('2026-12-19', null, { fini: true }).blocs;
  assert.equal(blocs[0].id, 'monde');
  assert.equal(R.blocsDuJour('2026-12-19', null, null).blocs[0].id === 'monde', false);
  // 10 exercices par monde, sans trou.
  for (const m of [1, 2, 3, 4, 5]) assert.equal(M.sansFauteDe(m, 3).length, M.SANS_FAUTE_TAILLE);
});

// Retours du testeur (20 déc.)
test('Épreuves : aucune position de départ avec un roi déjà en échec (bug du mat avec la dame)', () => {
  for (const fen of [M.DAME_FEN, M.ESCALIER_FEN, M.RIEN_FEN]) {
    const c = new Chess(fen);
    assert.equal(c.inCheck(), false, fen);
    const autre = new Chess(fen.replace(' w ', ' b '));
    assert.equal(autre.inCheck(), false, fen);
  }
});

test('Aide du mat avec la dame : en suivant l’aide, on fait mat avant la limite', () => {
  for (let s = 1; s <= 8; s++) {
    let r = s; const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
    let fen = M.DAME_FEN; let n = 0; let issue = null;
    while (!issue) {
      const c = new Chess(fen); c.move(M.aideMat(fen)); fen = c.fen(); n++;
      issue = M.issueDame(fen, n); if (issue) break;
      const c2 = new Chess(fen); c2.move(M.coupRoiSeul(fen, rnd)); fen = c2.fen(); issue = M.issueDame(fen, n);
    }
    assert.equal(issue, 'v', `graine ${s}`);
  }
});

test('Sortir de l’échec : toutes les façons sont justes ; pion et cavalier plus simples', () => {
  for (let g = 0; g < 10; g++) {
    for (const e of M.exercicesDe(2, 'sortir', g)) {
      assert.equal(e.special, 'sortir');
      const c = new Chess(e.fen);
      assert.ok(c.inCheck());
      for (const m of c.moves({ verbose: true })) assert.ok(M.coupConvient('sortir', e.fen, m));
    }
    for (const e of M.exercicesDe(1, 'cavalier', g).filter((x) => x.type === 'etoiles')) {
      assert.ok(e.optimum <= e.etoiles.length + 1);
      assert.equal(Object.keys(e).includes('from') && new Chess(e.fen, { skipValidation: true }).board().flat().filter(Boolean).length, 1);
    }
    for (const e of M.exercicesDe(1, 'pion', g).filter((x) => x.type === 'toutes')) assert.deepEqual([...e.cases].sort(), M.destinations(e.fen, e.from).sort());
    for (const e of M.exercicesDe(2, 'dame', g).filter((x) => x.aide === 'face')) assert.ok(new Chess(e.fen).moves({ verbose: true }).some((m) => { const x = new Chess(e.fen); x.move(m); return x.isCheckmate(); }));
  }
  assert.equal(M.rappelDe(1, 3).length, 6);
});

test('Animation des cours du monde 1 : quelques cases à montrer, toutes atteignables', () => {
  for (const [t, de] of [['R', 'd4'], ['B', 'd4'], ['Q', 'd4'], ['K', 'e1'], ['N', 'd4'], ['P', 'e2']]) {
    const pts = M.destinations(M.fenDe({ [de]: t }), de);
    const v = M.casesDemo(de, pts);
    assert.ok(v.length >= 2 && v.every((x) => pts.includes(x)), t);
    if (t !== 'N') assert.ok(v.length <= 4);
  }
  assert.equal(M.casesDemo('d4', M.destinations(M.fenDe({ d4: 'N' }), 'd4')).length, 8);
});

// Retours du testeur, mondes 3 à 5 (21 déc.).
test('abri : prendre l’attaquant même s’il est repris (échange égal) est accepté ; perdre du matériel est refusé', () => {
  // Échange égal : la tour blanche prend la tour qui attaque, le fou noir reprend : bilan 0, donc accepté.
  const echange = '4k3/8/8/1b6/r2B4/8/8/R3K3 w - - 0 1';
  assert.equal(M.gainCoup(echange, { from: 'a1', to: 'a4' }), 0);
  assert.equal(M.coupConvient('abri', echange, { from: 'a1', to: 'a4' }), true);
  assert.equal(M.coupConvient('abri', echange, { from: 'e1', to: 'd2' }), false); // le fou reste en prise
});

test('bonne affaire : le vrai bilan compte les échanges en entier (fou défendu par la tour)', () => {
  // Position du testeur : Fxe4 ; si Rxe4, Txc5 gagne la dame. Mais la tour d5 était déjà attaquée : position écartée.
  const fen = '3K4/8/8/2qR4/4pk2/3B4/p7/8 w - - 0 1';
  assert.ok(M.gainCoup(fen, { from: 'd3', to: 'e4' }) > 0);
  for (let g = 0; g < 12; g++) for (const e of M.exercicesDe(3, 'echange', g).slice(1)) {
    const gain = M.gainCoup(e.fen, e.fleche);
    assert.ok(gain !== 0, e.fen);
    assert.equal(gain > 0, e.bonne === 0, e.fen);
  }
});

test('clouage : une vraie pièce noire coincée entre la pièce blanche et le roi, jamais un simple échec', () => {
  for (let g = 0; g < 10; g++) for (const e of M.exercicesDe(5, 'clouage', g)) {
    if (e.type !== 'coup') continue;
    const c = new Chess(e.fen);
    const bons = c.moves({ verbose: true }).filter((m) => M.coupConvient('cloue', e.fen, m));
    assert.ok(bons.length >= 1, e.fen);
    for (const m of bons) {
      const x = new Chess(e.fen); x.move(m);
      assert.equal(x.inCheck(), false, `${e.fen} ${m.san}`);
      const sq = M.clouage(x, m.to);
      assert.ok(sq && ['n', 'b', 'r'].includes(x.get(sq).type) && x.get(sq).color === 'b', `${e.fen} ${m.san}`);
    }
  }
  // Échec avec la tour : pas un clouage.
  assert.equal(M.coupConvient('cloue', '8/8/8/8/1k6/8/8/R5K1 w - - 0 1', { from: 'a1', to: 'b1' }), false);
});

test('mat de l’escalier : une tour garde la rangée voisine du roi, l’autre (autre rangée, autre colonne) fait mat', () => {
  for (let g = 0; g < 10; g++) for (const e of M.exercicesDe(5, 'escalier', g)) {
    const c = new Chess(e.fen);
    const tours = c.board().flat().filter((p) => p && p.type === 'r').map((p) => p.square);
    assert.equal(tours.length, 2);
    assert.notEqual(tours[0][0], tours[1][0], e.fen);
    assert.notEqual(tours[0][1], tours[1][1], e.fen);
    const mats = c.moves({ verbose: true }).filter((m) => M.coupConvient('mat', e.fen, m));
    assert.equal(mats.length, 1, e.fen);
    assert.equal(mats[0].piece, 'r');
  }
});

test('bon début : une pièce échangée compte comme sortie ; le cavalier au bord n’est pas un « bon » coup', () => {
  // Fou f1 échangé (absent), cavaliers c3 / f3, fou c1 en f4, roque fait.
  assert.deepEqual(M.etatDebut('r1bqk2r/pppp1ppp/2n2n2/4p3/4P3/2N2N2/PPPPBPPP/R1BQ1RK1 w kq - 0 1').fous, 1);
  assert.deepEqual(M.etatDebut('r1bqk2r/pppp1ppp/2n2n2/4p3/4PB2/2N2N2/PPPP1PPP/R2Q1RK1 w kq - 0 1'), { cavaliers: 2, fous: 2, roque: true });
  const depart = new Chess().fen();
  assert.equal(M.coupConvient('developpe', depart, { from: 'b1', to: 'a3', piece: 'n' }), false);
  assert.equal(M.coupConvient('developpe', depart, { from: 'b1', to: 'c3', piece: 'n' }), true);
});

test('audit 24 déc. : reprise exacte et bataille de pions bloquée', async () => {
  const M = await import('../../site/js/mondes-core.js');
  // Cavalier c3 défendu par le pion b2, attaqué par le fou a5 : les Blancs reprennent.
  assert.equal(M.reprise('4k3/8/8/b7/8/2N5/1P6/4K3 w - - 0 1', 'c3'), true);
  // Cavalier seul attaqué : personne ne reprend.
  assert.equal(M.reprise('4k3/8/8/b7/8/2N5/8/4K3 w - - 0 1', 'c3'), false);
  // Blancs bloqués, Noirs peuvent encore avancer : défaite, pas nulle.
  assert.equal(M.issueBataille('8/p7/8/8/8/8/4p3/4P3 w - - 0 1'), 'd');
});
