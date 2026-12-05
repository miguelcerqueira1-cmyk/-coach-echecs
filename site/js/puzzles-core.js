// Problèmes Lichess dans l'application (logique pure). Source : API publique Lichess
// GET /api/puzzle/next?angle=<thème> (base de problèmes Lichess, licence CC0) ; rien n'est inventé :
// la position, le dernier coup adverse et la solution viennent tels quels de Lichess.
import { Chess } from '../vendor/chess.js';

export const PUZZLE_URL = 'https://lichess.org/api/puzzle/next';
export const N_PROBLEMES = 10;

export const urlProbleme = (theme, difficulty = 'easier') =>
  `${PUZZLE_URL}?angle=${encodeURIComponent(theme)}&difficulty=${encodeURIComponent(difficulty)}`;

// Réponse Lichess → problème utilisable, ou null si la réponse est incomplète ou incohérente.
export function lireProbleme(json) {
  const p = json?.puzzle;
  const g = json?.game;
  if (!p?.id || !Array.isArray(p.solution) || !p.solution.length) return null;
  const sans = String(g?.pgn || '').split(/\s+/).filter(Boolean);
  // Position du problème : on rejoue la partie (le dernier coup est le coup adverse à observer).
  const c = new Chess();
  const coups = [];
  try { for (const s of sans) coups.push(c.move(s)); } catch { return null; }
  const last = coups.at(-1) || null;
  if (!last) return null;
  const fen = c.fen();
  if (p.fen && p.fen.split(' ')[0] !== fen.split(' ')[0]) return null;
  // La solution doit être jouable de bout en bout.
  const v = new Chess(fen);
  try { for (const u of p.solution) v.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); } catch { return null; }
  c.undo();
  return {
    id: String(p.id),
    rating: p.rating ?? null,
    themes: p.themes || [],
    fenAvant: c.fen(), // position avant le dernier coup adverse
    dernier: { from: last.from, to: last.to, promotion: last.promotion, san: last.san, lan: last.lan },
    fen,
    solution: p.solution.map(String),
    url: `https://lichess.org/training/${encodeURIComponent(p.id)}`,
  };
}

// Coup de l'utilisateur au demi-coup `i` de la solution. Règle Lichess : le coup attendu, ou
// n'importe quel coup qui fait mat. Retour : 'ok' | 'mat' | 'ko'.
export function verdict(fen, uci, solution, i) {
  if (uci === solution[i]) return 'ok';
  const c = new Chess(fen);
  try { c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }); } catch { return 'ko'; }
  return c.isCheckmate() ? 'mat' : 'ko';
}

// Réussi = résolu sans erreur ni solution affichée.
export function bilan(resultats) {
  const total = resultats.length;
  const ok = resultats.filter((r) => r.reussi).length;
  return { total, ok };
}

// ---------- Banque locale (site/data/problemes/<thème>.json, extraite de la base Lichess CC0) ----------
// Utilisée d'abord (aucune requête réseau, marche hors connexion) ; l'API Lichess ne sert plus que
// quand tous les problèmes de la tranche ont déjà été vus.
// Tranches = paramètre `difficulty` de l'API (même découpage que scripts/problemes-locaux.mjs).
export const TRANCHES = [['easiest', 400, 950], ['easier', 950, 1300], ['normal', 1300, 1650], ['harder', 1650, 1950], ['hardest', 1950, 2400]];
const trancheDe = (r) => TRANCHES.findIndex(([, a, b]) => r >= a && r < b);

// Entrée [id, fen avant le coup adverse, coups UCI (coup adverse puis solution), difficulté] → problème.
export function lireLocal(entree) {
  if (!Array.isArray(entree)) return null;
  const [id, fenAvant, coups, rating] = entree;
  const ucis = String(coups || '').split(' ').filter(Boolean);
  if (!id || !fenAvant || ucis.length < 2) return null;
  let c;
  try { c = new Chess(fenAvant); } catch { return null; }
  const toObj = (u) => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
  let last;
  try { last = c.move(toObj(ucis[0])); } catch { return null; }
  const fen = c.fen();
  const v = new Chess(fen);
  try { for (const u of ucis.slice(1)) v.move(toObj(u)); } catch { return null; }
  return {
    id: String(id),
    rating: Number(rating) || null,
    themes: [],
    fenAvant,
    dernier: { from: last.from, to: last.to, promotion: last.promotion, san: last.san, lan: last.lan },
    fen,
    solution: ucis.slice(1),
    url: `https://lichess.org/training/${encodeURIComponent(id)}`,
  };
}

// Un problème de la banque pour cette difficulté, pas dans `exclus` (ids). Tranche demandée d'abord,
// puis (si `voisines`) les tranches voisines, la plus proche d'abord. null si tout a été vu.
// Audit du 2026-12-05 : servir les tranches voisines dès le 2e jour faisait dériver le niveau (un débutant
// recevait des problèmes à 1800 au bout de 20 jours) ; PuzzleRunner.charger n'y recourt plus qu'en dernier.
export function choisirLocal(problemes, difficulty = 'easiest', exclus = new Set(), rnd = Math.random, voisines = true) {
  if (!Array.isArray(problemes) || !problemes.length) return null;
  const cible = Math.max(0, TRANCHES.findIndex(([n]) => n === difficulty));
  const ordre = voisines ? TRANCHES.map((_, i) => i).sort((a, b) => Math.abs(a - cible) - Math.abs(b - cible) || a - b) : [cible];
  for (const t of ordre) {
    const libres = problemes.filter((e) => Array.isArray(e) && trancheDe(Number(e[3])) === t && !exclus.has(String(e[0])));
    if (libres.length) {
      // Le moins vu d'abord n'a pas de sens ici (tous libres) : tirage au hasard dans la tranche.
      for (let essai = 0; essai < 5; essai++) {
        const p = lireLocal(libres[Math.floor(rnd() * libres.length)]);
        if (p) return p;
      }
    }
  }
  return null;
}
