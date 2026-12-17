import test from 'node:test';
import assert from 'node:assert/strict';
import { ajouter, duJour, marquerFait, nettoyer, enAttente, MAX_AJOUTS, demain } from '../../site/js/ajouts-core.js';

const it = (k, extra = {}) => ({ cle: k, type: 'fiche', id: k, titre: [k, k], tag: ['T', 'T'], ...extra });

test('ajouter : sans doublon, 5 en attente au plus', () => {
  let l = [];
  for (let i = 0; i < MAX_AJOUTS; i++) l = ajouter(l, it(`f${i}`), { des: '2026-12-17' }).liste;
  assert.equal(enAttente(l).length, MAX_AJOUTS);
  assert.equal(ajouter(l, it('f0')).deja, true);
  const r = ajouter(l, it('autre'));
  assert.equal(r.ok, false);
  assert.equal(r.plein, true);
});

test('duJour : visibles à partir de leur date, cochés le jour lancé, partis le lendemain', () => {
  let l = ajouter([], it('a'), { des: '2026-12-17' }).liste;
  l = ajouter(l, it('b'), { des: '2026-12-18' }).liste; // « demain »
  assert.deepEqual(duJour(l, '2026-12-17').map((x) => x.cle), ['a']);
  l = marquerFait(l, 'a', '2026-12-17');
  assert.equal(duJour(l, '2026-12-17')[0].fait, '2026-12-17');
  assert.deepEqual(duJour(nettoyer(l, '2026-12-18'), '2026-12-18').map((x) => x.cle), ['b']);
  assert.equal(demain(new Date(2026, 11, 31, 10)), '2027-01-01');
});
