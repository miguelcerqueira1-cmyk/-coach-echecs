// « Pense comme un maître » (2026-12-24) : 40 positions (8 thèmes × 5) tirées des parties de championnats du monde
// (études Lichess, mêmes fichiers que les Parties légendaires). Rien d'inventé : position et coup du maître viennent
// de la partie ; le thème de chaque plan est reconnu par chess.js (site/js/maitre-core.js) ; Stockfish vérifie :
//   - coup du maître à moins de 0,4 pion du meilleur coup, position pas déjà jouée d'avance (meilleur ≤ 3 pions) ;
//   - pour chacun des 2 mauvais plans, le MEILLEUR coup de ce thème est au moins 1 pion moins bon que le meilleur coup.
// Tri rapide à la profondeur 12, puis confirmation à la profondeur 18.
//   node scripts/maitre.mjs --choisir <dossier des .pgn>  → data/maitre/positions.json (positions retenues + source)
//   node scripts/maitre.mjs                               → revérifie à la profondeur 18 et écrit site/data/maitre.json
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { Chess } from 'chess.js';
import { NodeEngine } from './uci-node.mjs';
import { themeDuCoup, coupsParTheme, ORDRE_THEMES } from '../site/js/maitre-core.js';

const SOURCE = 'data/maitre/positions.json';
const OUT = 'site/data/maitre.json';
const PAR_THEME = 5;
const tete = (pgn, k) => (pgn.match(new RegExp(`\\[${k} "([^"]*)"\\]`)) || [])[1] || '';
const decouper = (txt) => txt.split(/\n\n(?=\[Event )/).map((s) => s.trim()).filter(Boolean);
const nom = (n) => { const [f, p] = n.split(',').map((s) => s.trim()); return p ? `${p.split(' ')[0]} ${f}` : f; };

// Valeur (camp au trait, centipions ; mat = ±100000) du meilleur coup parmi `coups` (tous les coups si vide).
async function valeur(e, fen, depth, coups = []) {
  e.lines = [];
  e.send('ucinewgame');
  e.send(`position fen ${fen}`);
  e.send(`go depth ${depth}${coups.length ? ` searchmoves ${coups.join(' ')}` : ''}`);
  await e.wait((l) => l.startsWith('bestmove'));
  const l = e.lines.filter((x) => x.startsWith('info depth') && / score /.test(x) && !x.includes('bound')).at(-1) || '';
  const s = l.match(/score (cp|mate) (-?\d+)/);
  if (!s) return null;
  return s[1] === 'cp' ? Number(s[2]) : (Number(s[2]) > 0 ? 100000 - Number(s[2]) : -100000 - Number(s[2]));
}
const uci = (fen, san) => { const m = new Chess(fen).move(san); return m.from + m.to + (m.promotion || ''); };

// Vérifie une position ; renvoie { faux: [thème, thème], exemples } ou null.
async function verifier(e, c, depth) {
  const best = await valeur(e, c.fen, depth);
  if (best == null || Math.abs(best) > 300) return null;
  const joue = await valeur(e, c.fen, depth, [uci(c.fen, c.joue)]);
  if (joue == null || best - joue > 40) return null;
  const faux = [], exemples = {};
  for (const th of c.autres) {
    const coups = c.parTheme[th];
    const v = await valeur(e, c.fen, depth, coups.map((s) => uci(c.fen, s)));
    if (v != null && best - v >= 100) {
      faux.push(th);
      const l = e.lines.filter((x) => x.startsWith('info depth') && x.includes(' pv ')).at(-1) || '';
      const u = (l.split(' pv ')[1] || '').split(' ')[0];
      exemples[th] = coups.find((s) => uci(c.fen, s) === u) || coups[0];
    }
    if (faux.length === 2) break;
  }
  return faux.length === 2 ? { faux, exemples } : null;
}

// Mélange stable (pas de hasard d'une exécution à l'autre).
const melange = (t) => t.map((x, i) => [((i * 2654435761) >>> 0) % 1000003, x]).sort((a, b) => a[0] - b[0]).map(([, x]) => x);

async function choisir(dossier) {
  const cands = Object.fromEntries(ORDRE_THEMES.map((t) => [t, []]));
  for (const f of readdirSync(dossier).filter((x) => x.endsWith('.pgn'))) {
    for (const pgn of decouper(readFileSync(`${dossier}/${f}`, 'utf8'))) {
      const res = tete(pgn, 'Result');
      const camp = res === '1-0' ? 'w' : res === '0-1' ? 'b' : null;
      if (!camp) continue;
      let c; try { c = new Chess(); c.loadPgn(pgn); } catch { continue; }
      const coups = c.history({ verbose: true });
      for (let i = 20; i < Math.min(coups.length, 100); i++) {
        const mv = coups[i];
        if (mv.color !== camp) continue;
        const th = themeDuCoup(mv, i);
        if (!th) continue;
        const parTheme = coupsParTheme(mv.before, i);
        const autres = ORDRE_THEMES.filter((t) => t !== th && parTheme[t]?.length);
        if (autres.length < 2) continue;
        cands[th].push({ pgn, ply: i, fen: mv.before, joue: mv.san, theme: th, parTheme, autres });
      }
    }
  }
  for (const t of ORDRE_THEMES) console.log(t, cands[t].length, 'candidats');
  const e = await new NodeEngine().init();
  const pris = [];
  const parties = new Set();
  for (const t of ORDRE_THEMES) {
    let n = 0, essais = 0;
    for (const c of melange(cands[t])) {
      const src = tete(c.pgn, 'ChapterURL');
      if (parties.has(src) || essais > 150) continue;
      essais++;
      if (!(await verifier(e, c, 12))) continue;
      const v = await verifier(e, c, 18);
      if (!v) continue;
      parties.add(src);
      pris.push({ src, pgn: c.pgn, ply: c.ply, theme: t });
      if (++n === PAR_THEME) break;
    }
    console.log(t, n, 'retenues', `(${essais} essais)`);
  }
  e.quit();
  mkdirSync('data/maitre', { recursive: true });
  writeFileSync(SOURCE, JSON.stringify(pris.map(({ pgn, ply, theme }) => ({ ply, theme, pgn })), null, 1) + '\n');
}

async function construire() {
  const e = await new NodeEngine().init();
  const positions = [];
  for (const { pgn, ply, theme } of JSON.parse(readFileSync(SOURCE, 'utf8'))) {
    const c = new Chess(); c.loadPgn(pgn);
    const mv = c.history({ verbose: true })[ply];
    if (themeDuCoup(mv, ply) !== theme) throw new Error(`thème changé : ${tete(pgn, 'ChapterURL')} ${ply}`);
    const parTheme = coupsParTheme(mv.before, ply);
    const autres = ORDRE_THEMES.filter((t) => t !== theme && parTheme[t]?.length);
    const v = await verifier(e, { fen: mv.before, joue: mv.san, parTheme, autres }, 18);
    if (!v) { console.log('ÉCARTÉE', tete(pgn, 'ChapterURL'), ply); continue; }
    const prec = ply ? c.history({ verbose: true })[ply - 1] : null;
    const url = tete(pgn, 'ChapterURL');
    positions.push({
      id: `${url.split('/').slice(-2).join('-')}-${ply}`, theme, fen: mv.before, joue: mv.san,
      dernier: prec ? { from: prec.from, to: prec.to } : null,
      bon: theme, faux: v.faux, exemples: v.exemples,
      blancs: nom(tete(pgn, 'White')), noirs: nom(tete(pgn, 'Black')), annee: Number(tete(pgn, 'Date').slice(0, 4)),
      evenement: tete(pgn, 'Event'), ronde: tete(pgn, 'Round'), source: url, ply,
    });
    console.log(theme, positions.at(-1).annee, positions.at(-1).joue, v.faux.join(','));
  }
  e.quit();
  writeFileSync(OUT, JSON.stringify({ source: 'Études Lichess des championnats du monde (lichess.org/@/Lichess)', profondeur: 18, positions }) + '\n');
  console.log(positions.length, 'positions →', OUT);
}

const i = process.argv.indexOf('--choisir');
if (i > 0) await choisir(process.argv[i + 1]);
else await construire();
