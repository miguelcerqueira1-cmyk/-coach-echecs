// Parties légendaires (2026-12-24) : « Devine le coup du champion ».
// Source : les études publiques de Lichess sur les championnats du monde (compte « lichess », une étude par match,
// une partie par chapitre, adresse du chapitre gardée dans chaque partie). Rien n'est inventé :
//   - joueurs, date, lieu, résultat et coups viennent tels quels des en-têtes et du PGN de l'étude ;
//   - chaque coup est rejoué avec chess.js ;
//   - un « moment » est un coup du gagnant que Stockfish (profondeur 18) joue aussi ET qui est nettement meilleur
//     que la 2e et la 3e idée de Stockfish (ces deux coups-là sont les 2 autres choix proposés).
//
//   node scripts/legendes.mjs --choisir <dossier des .pgn>   → choisit 30 parties, écrit data/legendes/parties.pgn
//   node scripts/legendes.mjs                                → calcule les moments, écrit site/data/legendes.json
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { Chess } from 'chess.js';
import { NodeEngine } from './uci-node.mjs';

const SOURCE = 'data/legendes/parties.pgn';
const OUT = 'site/data/legendes.json';
// 30 études (24 championnats du monde, 6 championnats du monde féminins), de 1858 à 2020.
const ETUDES = process.env.ETUDES ? process.env.ETUDES.split(',') : ['TyYe7iYu', 'beM3pwZa', 'qyDrsjZ2', '0KNdpNQd', 'mUCqnOSS', 'G5ogxOsz', 'vNaOB23W', 'eA8PlINJ', 'YL4pmkIt',
  'wC9lnnUr', '5TfavKIP', 'hm6ViybN', 'Eyl4uwTZ', 'iQgHCyqA', 'b6q7gDGK', '4S5UuAGn', 'dXHewez0', 'dOfsx9Cq', 'HpQRsYHb',
  'XAbxnp53', 'HALtyMwL', 'nurfx2OL', 'edeMUtJW', 'np5U294M',
  '45nzR0lH', 'J9GGiLxm', 'a2qUVLj3', 'NA28aU3x', 'sabfoIzO', '8DC5cVBx'];
const ECART = 120; // le coup du champion doit valoir au moins 1,2 pion de plus que les 2 autres choix
const MAX_MOMENTS = 7;

const tete = (pgn, k) => (pgn.match(new RegExp(`\\[${k} "([^"]*)"\\]`)) || [])[1] || '';
const decouper = (txt) => txt.split(/\n\n(?=\[Event )/).map((s) => s.trim()).filter(Boolean);

function rejouer(pgn) {
  const c = new Chess();
  c.loadPgn(pgn);
  const sans = c.history();
  const d = new Chess();
  const fens = sans.map((s) => { const f = d.fen(); d.move(s); return f; });
  return { sans, fens };
}

// Stockfish, plusieurs variantes : [{ uci, cp }] du point de vue du camp au trait (mat = ±100000 − distance).
async function multipv(e, fen, depth, n = 3) {
  e.lines = [];
  e.send(`setoption name MultiPV value ${n}`);
  e.send('ucinewgame');
  e.send(`position fen ${fen}`);
  e.send(`go depth ${depth}`);
  await e.wait((l) => l.startsWith('bestmove'));
  const par = new Map();
  for (const l of e.lines) {
    if (!l.startsWith('info depth') || !l.includes(' pv ') || l.includes('bound')) continue;
    const m = l.match(/ multipv (\d+)/), s = l.match(/score (cp|mate) (-?\d+)/), d = Number(l.match(/ depth (\d+)/)[1]);
    if (!m || !s) continue;
    const cp = s[1] === 'cp' ? Number(s[2]) : (Number(s[2]) > 0 ? 100000 - Number(s[2]) : -100000 - Number(s[2]));
    par.set(Number(m[1]), { uci: l.split(' pv ')[1].split(' ')[0], cp, d });
  }
  return [...par.entries()].sort((a, b) => a[0] - b[0]).map(([, v]) => v);
}

const enSan = (fen, uci) => new Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }).san;

// Moments d'une partie : coups du gagnant, à partir du 10e coup, où le coup joué est le meilleur et bien devant les autres.
async function moments(e, pgn, depth, seuls = null, ecart = ECART) {
  const res = tete(pgn, 'Result');
  const camp = res === '1-0' ? 'w' : res === '0-1' ? 'b' : null;
  if (!camp) return [];
  const { sans, fens } = rejouer(pgn);
  const out = [];
  for (let i = 18; i < sans.length; i++) {
    if (fens[i].split(' ')[1] !== camp || (seuls && !seuls.has(i))) continue;
    const pv = await multipv(e, fens[i], depth);
    if (pv.length < 3) continue;
    const joue = new Chess(fens[i]).move(sans[i]);
    const uci = joue.from + joue.to + (joue.promotion || '');
    if (pv[0].uci !== uci) continue;
    // Simple reprise de la pièce qui vient de prendre (audit 24 déc.) : évidente, pas un vrai moment à deviner.
    const avant = i > 0 ? new Chess(fens[i - 1]).move(sans[i - 1]) : null;
    if (avant?.captured && joue.captured && joue.to === avant.to) continue;
    if (pv[0].cp - pv[1].cp < ecart || pv[0].cp - pv[2].cp < ecart) continue;
    if (pv[1].cp > 600) continue; // déjà tout gagné quoi qu'on joue : pas un vrai moment
    out.push({ ply: i, san: sans[i], autres: [enSan(fens[i], pv[1].uci), enSan(fens[i], pv[2].uci)], mat: pv[0].cp > 50000 });
  }
  return out;
}

async function choisir(dossier) {
  const e = await new NodeEngine().init();
  const pris = [];
  for (const id of ETUDES) {
    const parties = decouper(readFileSync(`${dossier}/${id}.pgn`, 'utf8'))
      .filter((p) => /^(1-0|0-1)$/.test(tete(p, 'Result')))
      .filter((p) => { try { const n = rejouer(p).sans.length; return n >= 40 && n <= 130; } catch { return false; } });
    let best = null;
    for (const p of parties) {
      const m = await moments(e, p, 11);
      if (!best || m.length > best.n) best = { p, n: m.length };
    }
    console.log(id, tete(best?.p || '', 'StudyName'), '·', tete(best?.p || '', 'White'), '-', tete(best?.p || '', 'Black'), '·', best?.n);
    if (best && best.n >= 3) pris.push(best.p);
  }
  e.quit();
  mkdirSync('data/legendes', { recursive: true });
  writeFileSync(SOURCE, pris.join('\n\n') + '\n');
  console.log(pris.length, 'parties →', SOURCE);
}

const nom = (n) => { const [f, p] = n.split(',').map((s) => s.trim()); return p ? `${p.split(' ')[0]} ${f}` : f; };

async function construire() {
  const e = await new NodeEngine().init();
  const parties = [];
  for (const p of decouper(readFileSync(SOURCE, 'utf8'))) {
    // Tri rapide (profondeur 12, écart plus large), puis confirmation de chaque moment à la profondeur 18.
    const candidats = new Set((await moments(e, p, 12, null, ECART * 0.6)).map((x) => x.ply));
    const m = (await moments(e, p, 18, candidats)).slice(0, MAX_MOMENTS);
    const { sans } = rejouer(p);
    const url = tete(p, 'ChapterURL');
    parties.push({
      id: url.split('/').slice(-2).join('-'),
      blancs: nom(tete(p, 'White')), noirs: nom(tete(p, 'Black')),
      annee: Number(tete(p, 'Date').slice(0, 4)), lieu: tete(p, 'Site'), evenement: tete(p, 'Event'),
      ronde: tete(p, 'Round'), resultat: tete(p, 'Result'), source: url,
      coups: sans, moments: m.map(({ ply, san, autres, mat }) => ({ ply, san, autres, ...(mat ? { mat: true } : {}) })),
    });
    console.log(parties.at(-1).annee, parties.at(-1).blancs, '-', parties.at(-1).noirs, m.length);
  }
  e.quit();
  parties.sort((a, b) => a.annee - b.annee);
  writeFileSync(OUT, JSON.stringify({ source: 'Études Lichess des championnats du monde (lichess.org/@/Lichess)', profondeur: 18, parties }) + '\n');
}

const i = process.argv.indexOf('--choisir');
if (i > 0) await choisir(process.argv[i + 1]);
else await construire();
