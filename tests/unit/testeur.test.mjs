// Page Testeur (testeur.js) : états de départ cohérents avec mondes-core et debutant-core.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { etatMondes, etatDebutant } from '../../site/js/testeur.js';
import { mondeOuvert, tousFaits, mondesFinis } from '../../site/js/mondes-core.js';
import { etat, enCours, tempsSuivant } from '../../site/js/debutant-core.js';

test('mondes : monde N ouvert, ceux d’avant réussis ; « tous les cours » ouvre l’examen', () => {
  const d = etatMondes(4);
  assert.ok(mondeOuvert(d, 4)); assert.ok(!mondeOuvert(d, 5)); assert.equal(mondesFinis(d), 3); assert.ok(!tousFaits(d, 4));
  assert.ok(tousFaits(etatMondes(4, { tousCours: true }), 4));
  assert.ok(etatMondes(6, { fini: true }).fini);
});

test('parcours : étape visée en cours, au bon temps', () => {
  for (const t of ['idee', 'pb', 'match']) {
    const cur = enCours(etat(etatDebutant('tour', t)));
    assert.equal(cur.id, 'tour'); assert.equal(tempsSuivant(cur), t);
  }
  assert.ok(etat(etatDebutant('fini')).every((e) => e.fait));
});
