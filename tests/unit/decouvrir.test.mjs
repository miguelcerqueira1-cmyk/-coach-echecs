import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { Chess } from '../../site/vendor/chess.js';
import { REPERTOIRES } from '../../site/data/repertoires/meta.js';
import { indexer, coupsExpliques, nomPosition, ouverturesDuSite, fichesPar } from '../../site/js/decouvrir-core.js';
import { nomFr } from '../../site/js/lesson-core.js';

const D = new URL('../../site/data/', import.meta.url);
const tables = Object.fromEntries(readdirSync(new URL('pourquoi/', D)).map((f) => [f.replace('.json', ''), JSON.parse(readFileSync(new URL(`pourquoi/${f}`, D)))]));
const idx = indexer(tables, Object.fromEntries(Object.values(REPERTOIRES).map((r) => [r.id, r.couleur])));
const ouv = JSON.parse(readFileSync(new URL('ouvertures.json', D)));
const apres = (...sans) => { const c = new Chess(); sans.forEach((m) => c.move(m)); return c.fen(); };

test('Je découvre : premiers coups expliqués, réponses à 1.e4, coup principal d’abord', () => {
  const debut = coupsExpliques(idx, apres());
  assert.ok(debut.some((c) => c.uci === 'e2e4') && debut.some((c) => c.uci === 'd2d4'));
  assert.ok(debut.every((c) => c.texte && !/\d/.test(c.texte.replace(/[a-h][1-8]|O-O/g, ''))), 'explications sans chiffre');
  const e4 = coupsExpliques(idx, apres('e4')).map((c) => c.uci);
  for (const u of ['e7e5', 'c7c5', 'c7c6']) assert.ok(e4.includes(u), u);
  const poids = (fen) => (uci) => { const x = new Chess(fen); x.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || 'q' }); return fichesPar(ouv, x.fen()); };
  const f = apres('e4', 'c6');
  assert.equal(coupsExpliques(idx, f, 'fr', poids(f))[0].uci, 'd2d4');
  assert.match(coupsExpliques(idx, apres(), 'en')[0].texte, /[a-z]/i);
});

test('Je découvre : nom officiel et ouvertures du site par couleur', () => {
  assert.equal(nomPosition(ouv, apres('e4', 'c6')).name, 'Caro-Kann Defense');
  assert.equal(nomFr('Caro-Kann Defense'), 'Défense Caro-Kann');
  assert.equal(nomFr('Scandinavian Defense'), 'Défense scandinave');
  assert.equal(nomPosition(ouv, apres()), null);
  assert.deepEqual(ouverturesDuSite(ouv, apres('e4', 'c6'), 'b'), ['ck']);
  assert.ok(ouverturesDuSite(ouv, apres('d4', 'd5', 'c4'), 'w').includes('gd'));
});

test('Je découvre : toutes les explications pointent vers un coup légal', () => {
  let n = 0;
  for (const [f, m] of idx) {
    const c = new Chess(`${f} 0 1`);
    for (const uci of m.keys()) { assert.ok(c.moves({ verbose: true }).some((x) => x.lan === uci), `${f} ${uci}`); n++; }
  }
  assert.ok(n > 3000);
});

test('Je découvre : l’adversaire varie ses coups (tirage pondéré, mes ouvertures comptent double)', async () => {
  const { tirerCoup } = await import('../../site/js/decouvrir-core.js');
  const cands = ['e2e4', 'd2d4', 'g1f3', 'c2c4', 'b2b3', 'f2f4'].map((uci) => ({ uci }));
  assert.equal(tirerCoup([], () => false), null);
  assert.equal(tirerCoup(cands, () => false, () => 0).uci, 'e2e4');
  assert.equal(tirerCoup(cands, () => false, () => 0.999).uci, 'c2c4');
  // 1 000 tirages : plusieurs coups différents, jamais au-delà des 4 premiers (sauf mes ouvertures).
  let n = 1;
  const rnd = () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
  const vus = new Set(Array.from({ length: 1000 }, () => tirerCoup(cands, (k) => k.uci === 'f2f4', rnd).uci));
  assert.deepEqual([...vus].sort(), ['c2c4', 'd2d4', 'e2e4', 'f2f4', 'g1f3']);
});
