import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import * as G from '../../site/js/legendes-core.js';

const data = JSON.parse(readFileSync('site/data/legendes.json', 'utf8'));

test('legendes : 30 parties de championnat du monde, sources Lichess, coups rejoués par chess.js', () => {
  assert.equal(data.parties.length, 30);
  assert.equal(new Set(data.parties.map((p) => p.id)).size, 30);
  for (const p of data.parties) {
    assert.match(p.source, /^https:\/\/lichess\.org\/study\/[A-Za-z0-9]{8}\/[A-Za-z0-9]{8}$/);
    assert.ok(['1-0', '0-1'].includes(p.resultat));
    assert.ok(p.annee >= 1858 && p.annee <= 2026);
    const c = new Chess();
    for (const s of p.coups) c.move(s);
    assert.ok(p.moments.length >= 3, `${p.id} : au moins 3 coups à deviner`);
    for (const m of p.moments) {
      assert.equal(p.coups[m.ply], m.san);
      const camp = G.fenAvant(p, m.ply).split(' ')[1];
      assert.equal(camp, G.campGagnant(p), 'on devine toujours un coup du gagnant');
      assert.equal(m.autres.length, 2);
      const x = new Chess(G.fenAvant(p, m.ply));
      for (const a of m.autres) { assert.notEqual(a, m.san); assert.ok(new Chess(x.fen()).move(a)); }
    }
  }
});

test('legendes : choix mélangés mais complets, étoiles, meilleur résultat gardé, partie du jour', () => {
  const m = { ply: 31, san: 'Qb8+', autres: ['Bxf6', 'Qxe6'] };
  assert.deepEqual([...G.choix(m)].sort(), ['Bxf6', 'Qb8+', 'Qxe6']);
  assert.notEqual(G.choix({ ...m, ply: 30 })[0], G.choix({ ...m, ply: 31 })[0]);
  assert.equal(G.etoiles(5, 6), 3);
  assert.equal(G.etoiles(3, 6), 2);
  assert.equal(G.etoiles(1, 6), 1);
  const e = G.noter(G.noter({ parties: {} }, 'a', 5, 6), 'a', 2, 6);
  assert.equal(e.parties.a.etoiles, 3);
  assert.equal(G.partieDuJour(data.parties, new Date(2026, 11, 24)), G.partieDuJour(data.parties, new Date(2026, 11, 24)));
  assert.notEqual(G.partieDuJour(data.parties, new Date(2026, 11, 24)).id, G.partieDuJour(data.parties, new Date(2026, 11, 25)).id);
  assert.equal(G.numeroCoup(0), '1.');
  assert.equal(G.numeroCoup(31), '16…');
});

test('legendes : nom de l’événement en clair', () => {
  assert.equal(G.evenementFr({ evenement: 'FIDE World Championship Match 1966', annee: 1966, ronde: '6' }), 'Championnat du monde 1966, partie 6');
  assert.equal(G.evenementFr({ evenement: "FIDE Women's World Championship Match 1991", annee: 1991, ronde: '2.1' }, true), "Women's World Championship 1991, game 2");
  assert.equal(G.evenementFr({ evenement: 'FIDE World Championship Match 2018 Rapid Tie-break', annee: 2018, ronde: '3' }), 'Championnat du monde 2018 (départage en rapide), partie 3');
  assert.equal(G.evenementFr({ evenement: 'Anderssen-Morphy Match 1858', annee: 1858, ronde: '6' }), 'Match Anderssen – Morphy 1858, partie 6');
});

test('legendes : tri par date, par joueur, filtre joueur', () => {
  const P = data.parties;
  const anc = G.trier(P, 'ancien'), rec = G.trier(P, 'recent');
  assert.ok(anc[0].annee <= anc.at(-1).annee);
  assert.equal(rec[0].annee, anc.at(-1).annee);
  const j = G.trier(P, 'joueur').map((p) => G.champion(p).split(' ').slice(-1)[0]);
  assert.deepEqual(j, [...j].sort((a, b) => a.localeCompare(b)));
  assert.ok(G.joueurs(P).includes('Garry Kasparov'));
  const nouv = G.trier(P, 'nouvelles', { parties: { [anc[0].id]: { etoiles: 3 } } });
  assert.equal(nouv.at(-1).id, anc[0].id);
});
