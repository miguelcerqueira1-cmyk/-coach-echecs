import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import * as M from '../../site/js/maitre-core.js';

const data = JSON.parse(readFileSync('site/data/maitre.json', 'utf8'));

test('maitre : 40 positions, 5 par thème, coup du maître légal et du bon thème, plans faux présents dans la position', () => {
  assert.equal(data.positions.length, 40);
  assert.equal(new Set(data.positions.map((p) => p.id)).size, 40);
  for (const th of M.ORDRE_THEMES) assert.equal(data.positions.filter((p) => p.theme === th).length, 5, th);
  for (const p of data.positions) {
    assert.match(p.source, /^https:\/\/lichess\.org\/study\//);
    const mv = new Chess(p.fen).move(p.joue);
    assert.equal(M.themeDuCoup(mv, p.ply), p.bon);
    const parTheme = M.coupsParTheme(p.fen, p.ply);
    assert.equal(p.faux.length, 2);
    for (const f of p.faux) {
      assert.notEqual(f, p.bon);
      assert.ok(parTheme[f]?.includes(p.exemples[f]), `${p.id} : exemple du plan ${f}`);
    }
    assert.deepEqual([...M.plansAffiches(p)].sort(), [p.bon, ...p.faux].sort());
    for (const th of [p.bon, ...p.faux]) assert.ok(M.THEMES[th].fr && M.THEMES[th].en && M.THEMES[th].pourquoi.length === 2);
  }
});

test('maitre : thèmes reconnus par chess.js', () => {
  const c = new Chess('6k1/8/8/3P4/8/8/8/6K1 w - - 0 40');
  assert.equal(M.themeDuCoup(c.move('d6'), 60), 'passe');
  const r = new Chess('r5k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 30');
  assert.equal(M.themeDuCoup(r.move('Rd7'), 50), null); // même colonne : pas « prendre la colonne »
  const r2 = new Chess('r5k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 30');
  assert.equal(M.themeDuCoup(r2.move('Rc1'), 50), 'colonne');
  const k = new Chess('8/5k2/8/8/8/8/5K2/8 w - - 0 50');
  assert.equal(M.themeDuCoup(k.move('Ke3'), 90), 'roi');
  const e = M.noter(M.noter({ faites: {} }, 'x', true), 'x', false);
  assert.equal(e.faites.x.ok, true);
});
