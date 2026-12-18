// Banque locale de problèmes (2026-12-03) : extraite de la base de problèmes Lichess (licence CC0,
// https://database.lichess.org/#puzzles), pour que les problèmes marchent sans l'API Lichess
// (refus « trop de requêtes », réseau coupé, hors connexion). Rien n'est inventé : position, coups
// et difficulté viennent tels quels de la base ; chaque problème est rejoué avec chess.js.
// Lancé par .github/workflows/problemes.yml (la base fait ≈ 300 Mo compressés) :
//   curl -sL https://database.lichess.org/lichess_db_puzzle.csv.zst | zstd -dc |
//     node scripts/problemes-locaux.mjs --out site/data/problemes
// Sortie : un fichier par thème, <thème>.json = { source, licence, genere, problemes: [[id, fen, coups, difficulté]] }
// (fen = position AVANT le coup adverse ; coups = coup adverse puis solution, en UCI).
import { createInterface } from 'node:readline';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Chess } from 'chess.js';

const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const OUT = arg('--out', 'site/data/problemes');

// Thèmes de l'appli (site/js/problemes-core.js, parcours débutant, routine) ; « mix » = tous.
export const THEMES = ['hangingPiece', 'mateIn1', 'mateIn2', 'mateIn3', 'backRankMate', 'fork', 'pin', 'skewer',
  'discoveredAttack', 'doubleCheck', 'xRayAttack', 'trappedPiece', 'deflection', 'attraction', 'capturingDefender',
  'intermezzo', 'sacrifice', 'quietMove', 'defensiveMove', 'kingsideAttack', 'exposedKing', 'opening', 'middlegame',
  'endgame', 'promotion',
  // 2026-12-18 : mats célèbres, mats longs (mateIn4 reçoit aussi les mats en 5), avantage décisif.
  'smotheredMate', 'anastasiaMate', 'arabianMate', 'bodenMate', 'mateIn4', 'crushing'];
// Étiquettes Lichess rangées dans un thème de l'appli : « Mat en 4 et plus » = mateIn4 + mateIn5.
const ALIAS = { mateIn5: 'mateIn4' };
// Thèmes du parcours débutant : plus de problèmes très faciles.
const PARCOURS = new Set(['hangingPiece', 'mateIn1', 'backRankMate', 'fork', 'pin', 'skewer', 'mateIn2']);
// Tranches de difficulté = paramètre `difficulty` de l'API Lichess (sans compte : relatif à 1500).
export const TRANCHES = [['easiest', 400, 950], ['easier', 950, 1300], ['normal', 1300, 1650], ['harder', 1650, 1950], ['hardest', 1950, 2400]];
// 2026-12-05 : 25 → 100 par tranche (avec 25, la tranche était épuisée en 2 ou 3 jours de routine).
const PAR_TRANCHE = 100;
const PAR_TRANCHE_PARCOURS = 200;

const quota = (t, tranche) => (tranche === 'easiest' && PARCOURS.has(t) ? PAR_TRANCHE_PARCOURS : PAR_TRANCHE);
const tranche = (r) => TRANCHES.find(([, a, b]) => r >= a && r < b)?.[0] || null;

function valide(fen, coups) {
  try {
    const c = new Chess(fen);
    for (const u of coups) c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
    return true;
  } catch { return false; }
}

const banque = Object.fromEntries([...THEMES, 'mix'].map((t) => [t, Object.fromEntries(TRANCHES.map(([n]) => [n, []]))]));
let lus = 0;
let gardes = 0;
const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
for await (const ligne of rl) {
  lus++;
  if (lus === 1 && ligne.startsWith('PuzzleId')) continue;
  // PuzzleId,FEN,Moves,Rating,RatingDeviation,Popularity,NbPlays,Themes,GameUrl,OpeningTags
  const [id, fen, moves, rating, dev, pop, plays, themes] = ligne.split(',');
  const r = Number(rating);
  // Problèmes sûrs : difficulté stable, bien notés, beaucoup joués.
  if (!(Number(dev) <= 90 && Number(pop) >= 85 && Number(plays) >= 300)) continue;
  const tr = tranche(r);
  if (!tr) continue;
  const coups = moves.split(' ');
  if (coups.length < 2) continue;
  const ths = [...new Set(themes.split(' ').map((t) => ALIAS[t] || t))];
  const cibles = ['mix', ...ths.filter((t) => banque[t])].filter((t) => banque[t][tr].length < quota(t, tr));
  if (!cibles.length) continue;
  if (!valide(fen, coups)) continue;
  for (const t of cibles) banque[t][tr].push([id, fen, moves, r]);
  gardes++;
}

mkdirSync(OUT, { recursive: true });
const genere = new Date().toISOString().slice(0, 10);
let total = 0;
for (const [t, parTranche] of Object.entries(banque)) {
  const problemes = TRANCHES.flatMap(([n]) => parTranche[n]);
  total += problemes.length;
  const manque = TRANCHES.filter(([n]) => parTranche[n].length < quota(t, n)).map(([n]) => `${n} ${parTranche[n].length}`);
  if (manque.length) console.log(`  ${t} : tranches incomplètes (${manque.join(', ')})`);
  writeFileSync(join(OUT, `${t}.json`), JSON.stringify({
    source: 'Base de problèmes Lichess (database.lichess.org)', licence: 'CC0', genere, problemes,
  }) + '\n');
}
console.log(`problemes-locaux : ${lus} lignes lues, ${gardes} problèmes gardés, ${total} entrées dans ${Object.keys(banque).length} fichiers → ${OUT}`);
