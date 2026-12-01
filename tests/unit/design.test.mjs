import { test } from 'node:test';
import assert from 'node:assert/strict';
import { migrerDesign, DEFAULT_SETTINGS } from '../../site/js/storage.js';
import { EMOJIS, svgIcone, aIcone } from '../../site/js/icones.js';
import { THEMES, BOARDS, themeAttr } from '../../site/js/theme.js';

test('refonte : anciens réglages → thème Forêt une fois, puis le choix est respecté', () => {
  assert.equal(DEFAULT_SETTINGS.theme, 'foret');
  const vieux = migrerDesign({ theme: 'neon', board: 'noyer', accent: '#9d8cff', sons: false });
  assert.deepEqual([vieux.theme, vieux.board, vieux.accent, vieux.design, vieux.sons], ['foret', 'auto', '', 2, false]);
  const choisi = migrerDesign({ theme: 'neon', board: 'noyer', design: 2 });
  assert.equal(choisi.theme, 'neon');
  assert.equal(choisi.board, 'noyer');
});

test('thèmes : Forêt et Vert nuit d’abord, anciens thèmes gardés, échiquier assorti existant', () => {
  assert.deepEqual(Object.keys(THEMES).slice(0, 2), ['foret', 'nuit']);
  for (const k of ['neon', 'sombre', 'clair']) assert.ok(THEMES[k], k);
  assert.ok(BOARDS.foret);
  assert.equal(themeAttr('sombre'), 'dark');
  assert.equal(themeAttr('nuit'), 'nuit');
});

test('icônes : chaque émoji connu a un dessin, les symboles typographiques restent du texte', () => {
  for (const [e, nom] of Object.entries(EMOJIS)) assert.match(svgIcone(nom), /^<svg class="ico-svg"/, `${e} → ${nom}`);
  assert.ok(aIcone('📖 Leçons'));
  assert.ok(aIcone('⚠️ Attention'));
  assert.ok(!aIcone('Suivant → ✔ ★'));
});

test('refonte : loadSettings migre des réglages enregistrés sans « design »', async () => {
  const mem = new Map([['coach-echecs:reglages:v1', JSON.stringify({ theme: 'neon', board: 'noyer', sons: false })]]);
  globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k) };
  const { loadSettings } = await import('../../site/js/storage.js');
  const s = loadSettings();
  assert.deepEqual([s.theme, s.board, s.sons, s.design], ['foret', 'auto', false, 2]);
  mem.set('coach-echecs:reglages:v1', JSON.stringify({ theme: 'neon', design: 2 }));
  assert.equal(loadSettings().theme, 'neon');
  delete globalThis.localStorage;
});

test('leçons ludiques : 3 choix dont le coup de la ligne, ordre stable ; étoiles', async () => {
  const { choixDevinette } = await import('../../site/js/lesson-core.js');
  const { etoilesPour, recordEtoiles } = await import('../../site/js/progress.js');
  const fen = 'rnbqkbnr/ppp1pppp/8/3p4/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 0 2';
  const c = choixDevinette(fen, 'c2c4');
  assert.equal(c.length, 3);
  assert.equal(c.filter((x) => x.bon).length, 1);
  assert.equal(new Set(c.map((x) => x.uci)).size, 3);
  assert.deepEqual(choixDevinette(fen, 'c2c4'), c);
  assert.deepEqual([etoilesPour(8, 8), etoilesPour(5, 8), etoilesPour(1, 8), etoilesPour(0, 0)], [3, 2, 1, 0]);
  const p = recordEtoiles(recordEtoiles({}, 'x', 3), 'x', 1);
  assert.equal(p.etoiles.x, 3);
});
