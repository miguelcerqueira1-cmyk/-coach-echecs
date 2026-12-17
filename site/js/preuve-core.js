// « Ta théorie dans tes vraies parties » (Mes parties) : la preuve que les leçons servent, comptée sur les parties
// chargées (Lichess, Chess.com, PGN collés) à partir de repertoireDeviation (games-core.js). Rien d'estimé :
// - auBout : parties où tu n'as jamais quitté tes fiches (et puni l'erreur adverse prévue s'il y en avait une) ;
// - evites / tombes : pièges de tes fiches arrivés sur l'échiquier (g.pieges = piegesDansPartie) ; punies ;
// - sortie : coup moyen où ta théorie s'arrête, parties anciennes contre les plus récentes ;
// - trous : coups adverses que tes fiches ne prévoient pas, les plus fréquents d'abord.
import { Chess } from '../vendor/chess.js';

const coupNo = (ply) => Math.floor(ply / 2) + 1;

// Pièges des fiches (de ma couleur, de mes répertoires) dont la position est arrivée dans la partie, coup pour coup
// depuis le début : evite = j'ai joué autre chose que le coup fautif ; tombe = j'ai joué le coup fautif.
export function piegesDansPartie(game, entries, { reps = null, couleurs = {} } = {}) {
  const uci = [];
  const c = new Chess();
  for (const s of game.san.slice(0, 40)) { try { uci.push(c.move(s).lan); } catch { break; } }
  const vus = new Map();
  for (const e of entries) {
    const p = e.piege;
    if (!p?.uci || p.marked == null || (reps && !reps.includes(e.rep))) continue;
    const m = p.marked;
    if ((m % 2 === 0 ? 'w' : 'b') !== game.color || (couleurs[e.rep] && couleurs[e.rep] !== game.color)) continue;
    if (uci.length <= m) continue;
    let k = 0;
    while (k < m && uci[k] === p.uci[k]) k++;
    if (k < m) continue;
    const cle = `${m}|${p.uci[m]}|${uci.slice(0, m).join(' ')}`;
    if (!vus.has(cle)) vus.set(cle, { id: e.id, nom: e.nom, ply: m, tombe: uci[m] === p.uci[m] });
  }
  return [...vus.values()];
}

export function bilanTheorie(games, { recentes = 10, maxTrous = 3 } = {}) {
  const dans = games.filter((g) => !g.local && g.deviation?.rep && !(g.color === 'b' && g.deviation.who === 'moi' && g.deviation.ply === 1));
  const out = { n: dans.length, auBout: 0, evites: [], punies: 0, tombes: [], sortie: null, trous: [] };
  if (!dans.length) return out;
  const trous = new Map();
  for (const g of dans) {
    const d = g.deviation;
    const tombe = (g.pieges || []).some((p) => p.tombe);
    if (!tombe && (['fin', 'aucun', 'adversaire'].includes(d.who) || (d.who === 'adversaire-erreur' && d.punished))) out.auBout++;
    if (d.who === 'adversaire-erreur' && d.punished) out.punies++;
    for (const p of g.pieges || []) (p.tombe ? out.tombes : out.evites).push({ id: p.id, nom: p.nom, gameId: g.id, date: g.date || null });
    if (d.who === 'adversaire' && !d.err) {
      const san = g.san.slice(0, d.ply + 1);
      const k = san.join(' ');
      const t = trous.get(k) || { san, n: 0, color: g.color, ply: d.ply };
      t.n++;
      trous.set(k, t);
    }
  }
  out.trous = [...trous.values()].sort((a, b) => b.n - a.n || a.ply - b.ply).slice(0, maxTrous);
  // Où ta théorie s'arrête : coup de la sortie (toi ou l'adversaire) ou fin de tes fiches.
  const parDate = [...dans].sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
  if (parDate.length >= recentes + 3) {
    const moy = (l) => coupNo(l.reduce((a, g) => a + g.deviation.ply, 0) / l.length);
    out.sortie = { avant: moy(parDate.slice(0, -recentes)), recentes: moy(parDate.slice(-recentes)), nRecentes: recentes };
  }
  return out;
}

// Coups d'un trou en notation lisible : « 1.e4 c6 2.Cc3 d5 3.f3 » (sanL : traduction des pièces).
export function ligneTxt(san, sanL = (s) => s) {
  return san.map((s, i) => (i % 2 === 0 ? `${i / 2 + 1}.` : '') + sanL(s)).join(' ').replace(/(\d+\.) /g, '$1');
}

// Le trou est-il une vraie position (coups légaux) ? Garde-fou pour les parties mal lues.
export function trouValide(t) {
  try { const c = new Chess(); for (const s of t.san) c.move(s); return true; } catch { return false; }
}
