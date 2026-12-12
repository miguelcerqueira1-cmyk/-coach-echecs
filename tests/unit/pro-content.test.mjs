// Verrou Pro : le site publié ne contient pas le contenu des fiches Pro, et la fusion avec le contenu
// servi par le Worker redonne exactement le répertoire complet.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { separer, fusionner, CHAMPS_PRO } from '../../scripts/pro-content.mjs';
import { FICHES_GRATUITES } from '../../site/data/repertoires/meta.js';

const complet = JSON.parse(readFileSync(new URL('../../site/data/repertoire.json', import.meta.url), 'utf8'));

test('verrou Pro : aperçu sans contenu réservé, fiches gratuites intactes, fusion identique', () => {
  const { publicData, proData } = separer(complet);
  const libres = new Set(FICHES_GRATUITES);
  for (const e of publicData.entries) {
    if (libres.has(e.id)) { assert.ok(!e.pro); continue; }
    assert.equal(e.pro, true, e.id);
    for (const k of CHAMPS_PRO) if (k !== 'en') assert.equal(e[k], undefined, `${e.id}.${k}`);
    assert.deepEqual(Object.keys(e.en || {}).sort(), e.en ? ['famille', 'nom'].filter((k) => k in e.en).sort() : []);
    assert.ok(Array.isArray(e.san) && e.san.length, `${e.id} garde ses coups`);
  }
  // Aucun texte de plan Pro ne traîne dans le fichier public.
  const texte = JSON.stringify(publicData);
  for (const [id, c] of Object.entries(proData.fiches)) if (c.plan) assert.ok(!texte.includes(c.plan), id);
  assert.equal(publicData.proVersion, proData.version);
  assert.deepEqual(fusionner(publicData, proData).entries, complet.entries);
});
