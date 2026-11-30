// Pages publiques par ouverture : 29 FR + 29 EN + 2 index, fiches gratuites en entier,
// aucun texte de fiche Pro, liens internes valides, sitemap complet.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { genererPages, SITE_URL, urlPage } from '../../scripts/pages-publiques.mjs';
import { REPERTOIRES } from '../../site/data/repertoires/meta.js';

const dist = mkdtempSync(join(tmpdir(), 'pages-'));
cpSync('site/data/repertoire.json', join(dist, 'data/repertoire.json'));
const urls = genererPages(dist);
const data = JSON.parse(readFileSync('site/data/repertoire.json', 'utf8'));
const lire = (u) => readFileSync(join(dist, u.slice(SITE_URL.length), 'index.html'), 'utf8');

test('une page par ouverture et par langue, plus les deux index, toutes dans le sitemap', () => {
  const n = Object.keys(REPERTOIRES).length;
  assert.equal(urls.length, 1 + 2 * (n + 1));
  const sitemap = readFileSync(join(dist, 'sitemap.xml'), 'utf8');
  for (const u of urls) assert.ok(sitemap.includes(`<loc>${u}</loc>`), u);
  assert.equal(new Set(urls).size, urls.length);
});

test('fiches gratuites en entier, fiches Pro par leur nom seulement (FR et EN)', () => {
  for (const u of urls.slice(1)) {
    const html = lire(u);
    assert.match(html, /<title>[^<]+\| BlitzRefute<\/title>/);
    assert.match(html, /<link rel="canonical" href="https:\/\//);
  }
  for (const rep of Object.values(REPERTOIRES)) {
    const fr = lire(urlPage(rep.id, 'fr'));
    const en = lire(urlPage(rep.id, 'en'));
    const fiches = data.entries.filter((e) => e.rep === rep.id);
    for (const e of fiches) {
      const gratuite = rep.gratuites.includes(e.id);
      assert.equal(fr.includes(`id="${e.id}"`), gratuite, `${e.id} ${gratuite ? 'gratuite absente' : 'Pro détaillée'}`);
      const plan = e.plan.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
      assert.equal(fr.includes(plan), gratuite, `plan de ${e.id}`);
      assert.equal(en.includes(`id="${e.id}"`), gratuite, `${e.id} (EN)`);
    }
  }
});

test('liens internes : chaque lien relatif d’une page mène à une page générée', () => {
  for (const u of urls.slice(1)) {
    const dir = join(dist, u.slice(SITE_URL.length));
    for (const [, href] of lire(u).matchAll(/href="(\.\.\/[^"#?]*)"/g)) {
      if (!href.endsWith('/') || /\/\.\.\/$/.test(href) || href.split('/').every((x) => x === '..' || x === '')) continue;
      assert.ok(existsSync(join(dir, href, 'index.html')), `${u} → ${href}`);
    }
  }
});
