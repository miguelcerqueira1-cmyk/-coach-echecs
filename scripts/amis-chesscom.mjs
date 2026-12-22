// Parties publiques Chess.com d'un ami (avec son accord) → ses coups d'ouverture réels (amis-core.js).
// Lancé par .github/workflows/amis.yml (api.chess.com n'est pas joignable depuis l'environnement de travail).
// Usage : node scripts/amis-chesscom.mjs <pseudo> <sortie.json>
import { writeFileSync } from 'node:fs';
import { Chess } from 'chess.js';

const [pseudo, sortie] = process.argv.slice(2);
if (!pseudo || !sortie) { console.error('usage : amis-chesscom.mjs <pseudo> <sortie.json>'); process.exit(2); }
const UA = { 'User-Agent': 'BlitzRefute opening stats (public games)' };
const get = async (url) => { const r = await fetch(url, { headers: UA }); if (!r.ok) throw new Error(`${r.status} ${url}`); return r.json(); };
const PLIES = 16;

const { archives = [] } = await get(`https://api.chess.com/pub/player/${pseudo.toLowerCase()}/games/archives`);
const parties = [];
for (const url of archives) {
  const { games = [] } = await get(url);
  for (const g of games) {
    if (g.rules !== 'chess' || !g.pgn) continue;
    const blanc = g.white?.username?.toLowerCase() === pseudo.toLowerCase();
    const c = new Chess();
    try { c.loadPgn(g.pgn); } catch { continue; }
    const san = c.history().slice(0, PLIES);
    const moi = blanc ? g.white : g.black;
    parties.push({ c: blanc ? 'w' : 'b', san, t: g.time_class, cote: moi?.rating ?? null, r: moi?.result ?? null, d: g.end_time ?? null });
  }
  await new Promise((ok) => setTimeout(ok, 300));
}
writeFileSync(sortie, JSON.stringify({ pseudo, recupere: new Date().toISOString(), parties }));
console.log(`${parties.length} parties, ${archives.length} mois`);
