// Puzzle Rush (2026-12-17, maquette https://claude.ai/artifact/CLtNz7vUEiqX533XJnRiJ4) : problèmes de la base
// Lichess CC0 (data/problemes-rush.json, scripts/problemes-rush.mjs), du plus facile au plus dur ; 3 erreurs = fin.
// Modes : 3 minutes, 5 minutes, Survie (sans chrono). Records et dernières parties sur l'appareil
// (clé `coach-echecs:puzzle-rush-v1`, exportée par « Mes données »). Formule gratuite : quota-core `puzzleRush`.
import { lireLocal } from './puzzles-core.js';

export const KEY = 'coach-echecs:puzzle-rush-v1';
export const ERREURS = 3;
export const MODES = {
  m3: { secondes: 180, fr: '3 minutes', en: '3 minutes' },
  m5: { secondes: 300, fr: '5 minutes', en: '5 minutes' },
  survie: { secondes: 0, fr: 'Survie', en: 'Survival' },
};
const PARTIES_MAX = 60;

// Difficulté visée pour le problème n° i (0 = le premier) : très facile au départ, puis un peu plus dur à chaque problème.
export const cible = (i) => Math.min(2350, 450 + 55 * Math.max(0, i));

// Le problème n° i : le plus proche de la difficulté visée parmi ceux pas encore vus (écart ±60, puis plus large).
// banque = entrées [id, fen, coups, difficulté] ; renvoie un problème lu (lireLocal) ou null.
export function choisir(banque, i, exclus = new Set(), rnd = Math.random) {
  if (!Array.isArray(banque) || !banque.length) return null;
  const c = cible(i);
  const libres = banque.filter((e) => Array.isArray(e) && !exclus.has(String(e[0])));
  for (const ecart of [60, 120, 250, Infinity]) {
    const l = libres.filter((e) => Math.abs(Number(e[3]) - c) <= ecart);
    if (!l.length) continue;
    for (let essai = 0; essai < 5; essai++) {
      const p = lireLocal(l[Math.floor(rnd() * l.length)]);
      if (p) return p;
    }
  }
  return null;
}

export function lire(storage = globalThis.localStorage) {
  let d = null;
  try { d = JSON.parse(storage?.getItem(KEY) || 'null'); } catch { d = null; }
  const best = {};
  for (const m of Object.keys(MODES)) best[m] = Number(d?.best?.[m]) || 0;
  return { best, parties: Array.isArray(d?.parties) ? d.parties.filter((p) => p && MODES[p.mode]) : [] };
}

// Enregistre une partie ; renvoie { record (nouveau record ?), best, avant }.
export function enregistrer(mode, score, { max = null, now = Date.now(), storage = globalThis.localStorage } = {}) {
  const d = lire(storage);
  const avant = d.best[mode] || 0;
  d.parties = [...d.parties, { date: new Date(now).toISOString(), mode, score, max }].slice(-PARTIES_MAX);
  if (score > avant) d.best[mode] = score;
  try { storage?.setItem(KEY, JSON.stringify(d)); } catch { /* stockage plein : la partie n'est pas gardée */ }
  return { record: score > avant && score > 0, best: d.best[mode], avant };
}

// Les n derniers scores d'un mode, du plus ancien au plus récent (courbe).
export const derniers = (d, mode, n = 7) => d.parties.filter((p) => p.mode === mode).slice(-n).map((p) => p.score);

// Temps restant affiché « m:ss ».
export function chrono(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// Courbe des derniers scores (barres HTML), le dernier en vert foncé.
export function courbeHtml(scores) {
  if (!scores.length) return '';
  const max = Math.max(...scores, 1);
  return `<div class="prush-bars" data-prush-courbe>${scores.map((s, i) => `<div class="${i === scores.length - 1 ? 'last' : ''}" style="height:${Math.max(6, Math.round((s / max) * 100))}%"><span>${s}</span></div>`).join('')}</div>`;
}
