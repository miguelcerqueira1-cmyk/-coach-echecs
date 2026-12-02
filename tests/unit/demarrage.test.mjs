import { test } from 'node:test';
import assert from 'node:assert/strict';
import { etat, commencer, marquer, lire, listeHtml, PAS } from '../../site/js/demarrage-core.js';

const memoire = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };

test('premiers pas : seulement pour les nouveaux joueurs, 5 pas dans l’ordre', () => {
  assert.deepEqual(PAS.map((p) => p.id), ['lecon1', 'lecon2', 'partie', 'lecon3', 'memoire']);
  // Joueur d'avant (pas de début) : pas de programme.
  assert.equal(etat({}, { lecons: 0 }).actif, false);
  const st = memoire();
  commencer(st, 1000);
  const d = lire(st);
  assert.equal(d.debut, 1000);
  let e = etat(d, { lecons: 0 });
  assert.equal(e.cur.id, 'lecon1');
  assert.equal(e.faits, 0);
  e = etat(d, { lecons: 2 });
  assert.equal(e.cur.id, 'partie');
  e = etat(d, { lecons: 2, parties: 1 });
  assert.equal(e.cur.id, 'lecon3');
  e = etat(d, { lecons: 3, parties: 1 });
  assert.equal(e.cur.id, 'memoire');
  marquer('memoire', st, 2000);
  e = etat(lire(st), { lecons: 3, parties: 1 });
  assert.equal(e.fini, true);
  assert.equal(e.faits, 5);
  // Plus de leçon ouverte à voir : les pas « leçon » sont sautés.
  assert.equal(etat(d, { lecons: 1, leconDispo: false }).cur.id, 'partie');
  // marquer sans programme commencé : rien.
  const st2 = memoire();
  marquer('memoire', st2);
  assert.deepEqual(lire(st2), {});
});

test('premiers pas : liste repliable, pas en cours repéré', () => {
  const h = listeHtml(etat({ debut: 1 }, { lecons: 1 }));
  assert.match(h, /Tes premiers pas/);
  assert.match(h, /1 \/ 5/);
  assert.match(h, /data-pas="lecon2"[^>]*>|class="cur" data-pas="lecon2"/);
  assert.match(listeHtml(etat({ debut: 1, memoire: 2 }, { lecons: 3, parties: 1 })), /Premiers pas terminés/);
});

test('conseillé pour débuter : règles du conseiller (niveau 0, le moins de théorie) ; niveaux simples de l’ordinateur', async () => {
  const { conseillesDebut } = await import('../../site/js/conseiller-core.js');
  const c = conseillesDebut();
  assert.ok(c.has('londres'));
  assert.ok(c.has('scandinave'));
  assert.ok(!c.has('espagnole'));
  assert.ok(!c.has('sicilienne'));
  const { nomSimple, NIVEAUX_SIMPLES } = await import('../../site/js/partie-stockfish-core.js');
  assert.deepEqual(NIVEAUX_SIMPLES.map(nomSimple), ['Facile', 'Moyen', 'Difficile']);
  assert.equal(nomSimple(10), 'Pleine force');
});
