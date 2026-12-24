// Parties légendaires (« Devine le coup du champion ») : logique sans affichage.
// Données : site/data/legendes.json, GÉNÉRÉ par scripts/legendes.mjs depuis les études Lichess des championnats du monde
// (joueurs, dates, coups tels quels ; moments et autres choix calculés par Stockfish, profondeur 18).
// Progression : coach-echecs:legendes-v1 = { parties: { <id>: { bons, total, etoiles, fait } } }.
import { Chess } from '../vendor/chess.js';

const CLE = 'coach-echecs:legendes-v1';
let cache = null;

export async function chargerLegendes(url = './data/legendes.json') {
  if (cache) return cache;
  const r = await fetch(url);
  if (!r.ok) throw new Error(`legendes ${r.status}`);
  cache = await r.json();
  for (const p of cache.parties || []) { p.blancs = nomJoueur(p.blancs); p.noirs = nomJoueur(p.noirs); }
  return cache;
}

// Noms chinois dans l'ordre habituel (nom de famille d'abord), comme les écrit la FIDE (audit 24 déc.).
const NOMS = { 'Wenjun Ju': 'Ju Wenjun', 'Jun Xie': 'Xie Jun', 'Yifan Hou': 'Hou Yifan', 'Jose Capablanca': 'José Raúl Capablanca' };
export const nomJoueur = (n) => NOMS[n] || n;

// Lieu en clair : « Moscow URS » → « Moscou (URSS) » (villes et pays connus traduits, sinon laissés tels quels).
const PAYS = { URS: ['URSS', 'USSR'], USA: ['États-Unis', 'USA'], FRA: ['France', 'France'], AUT: ['Autriche', 'Austria'], CUB: ['Cuba', 'Cuba'], ARG: ['Argentine', 'Argentina'], NED: ['Pays-Bas', 'Netherlands'], ISL: ['Islande', 'Iceland'], PHI: ['Philippines', 'Philippines'], ESP: ['Espagne', 'Spain'], GBR: ['Royaume-Uni', 'UK'], GER: ['Allemagne', 'Germany'], ALB: ['Albanie', 'Albania'], RUS: ['Russie', 'Russia'], CHN: ['Chine', 'China'], IND: ['Inde', 'India'], UAE: ['Émirats arabes unis', 'UAE'], SIN: ['Singapour', 'Singapore'], NOR: ['Norvège', 'Norway'], KAZ: ['Kazakhstan', 'Kazakhstan'] };
const VILLES = { Moscow: 'Moscou', Vienna: 'Vienne', Havana: 'La Havane', 'The Hague': 'La Haye', 's-Hertogenbosch': 'Bois-le-Duc', Seville: 'Séville', London: 'Londres', Jaen: 'Jaén', 'St. Louis': 'Saint-Louis', 'New York': 'New York', Reykjavik: 'Reykjavik' };
export function lieuFr(lieu, en = false) {
  const m = /^(.*?)\s+([A-Z]{3})$/.exec(String(lieu || '').trim());
  if (!m) return String(lieu || '');
  const pays = PAYS[m[2]]?.[en ? 1 : 0] || m[2];
  const ville = en ? m[1] : (VILLES[m[1]] || m[1]);
  return `${ville} (${pays})`;
}

export function lire(store = globalThis.localStorage) {
  try { const v = JSON.parse(store?.getItem(CLE) || 'null'); return v && typeof v === 'object' ? { parties: v.parties || {} } : { parties: {} }; } catch { return { parties: {} }; }
}

export function enregistrer(etat, store = globalThis.localStorage) {
  try { store?.setItem(CLE, JSON.stringify(etat)); } catch { /* plein ou absent */ }
}

// 3 étoiles : au moins 80 % des moments trouvés ; 2 : au moins la moitié ; 1 : partie finie.
export function etoiles(bons, total) {
  if (!total) return 0;
  const r = bons / total;
  return r >= 0.8 ? 3 : r >= 0.5 ? 2 : 1;
}

// Résultat d'une partie jouée : on garde le meilleur.
export function noter(etat, id, bons, total, date = new Date().toISOString().slice(0, 10)) {
  const avant = etat.parties[id];
  const e = etoiles(bons, total);
  if (!avant || e > avant.etoiles || (e === avant.etoiles && bons > avant.bons)) etat.parties[id] = { bons, total, etoiles: e, fait: date };
  else etat.parties[id] = { ...avant, fait: date };
  return etat;
}

// Gagnant (camp joué par le joueur) : celui qui a gagné la partie.
export const campGagnant = (p) => (p.resultat === '0-1' ? 'b' : 'w');
export const champion = (p) => (campGagnant(p) === 'w' ? p.blancs : p.noirs);

// Les 3 choix d'un moment, dans un ordre fixe mais mélangé (le bon coup n'est pas toujours au même endroit).
export function choix(m) {
  const t = [m.san, ...m.autres];
  const k = m.ply % 3;
  return [...t.slice(k), ...t.slice(0, k)];
}

// Position (FEN) juste avant le coup numéro ply (0 = premier coup des Blancs).
export function fenAvant(p, ply) {
  const c = new Chess();
  for (let i = 0; i < ply; i++) c.move(p.coups[i]);
  return c.fen();
}

// Époques pour le tri de la liste.
export const EPOQUES = [
  { id: 'toutes', fr: 'Toutes', en: 'All', ok: () => true },
  { id: 'anciens', fr: 'Avant 1950', en: 'Before 1950', ok: (p) => p.annee < 1950 },
  { id: 'milieu', fr: '1950 – 1990', en: '1950 – 1990', ok: (p) => p.annee >= 1950 && p.annee < 1990 },
  { id: 'recents', fr: 'Depuis 1990', en: 'Since 1990', ok: (p) => p.annee >= 1990 },
  { id: 'femmes', fr: 'Championnes', en: 'Women', ok: (p) => /women/i.test(p.evenement) },
];

// Tri de la liste (menu « Trier ») : par date, par joueur (nom du gagnant), par difficulté, pas encore jouées d'abord.
export const TRIS = [
  { id: 'ancien', fr: 'Plus anciennes d’abord', en: 'Oldest first' },
  { id: 'recent', fr: 'Plus récentes d’abord', en: 'Newest first' },
  { id: 'joueur', fr: 'Par joueur (A → Z)', en: 'By player (A → Z)' },
  { id: 'facile', fr: 'Plus faciles d’abord', en: 'Easiest first' },
  { id: 'nouvelles', fr: 'Pas encore jouées d’abord', en: 'Not played yet first' },
];
export function trier(parties, tri, etat = { parties: {} }) {
  const t = [...parties].sort((a, b) => a.annee - b.annee || a.id.localeCompare(b.id));
  const nomFamille = (p) => champion(p).split(' ').slice(-1)[0];
  if (tri === 'recent') t.reverse();
  else if (tri === 'joueur') t.sort((a, b) => nomFamille(a).localeCompare(nomFamille(b)) || a.annee - b.annee);
  else if (tri === 'facile') t.sort((a, b) => difficulte(a) - difficulte(b) || a.annee - b.annee);
  else if (tri === 'nouvelles') t.sort((a, b) => Number(Boolean(etat.parties[a.id])) - Number(Boolean(etat.parties[b.id])) || a.annee - b.annee);
  return t;
}
// Joueurs de la liste (menu « Joueur »), triés par nom de famille.
export function joueurs(parties) {
  const n = new Set(parties.flatMap((p) => [p.blancs, p.noirs]));
  return [...n].sort((a, b) => a.split(' ').slice(-1)[0].localeCompare(b.split(' ').slice(-1)[0]));
}

// Difficulté (1 à 3) : part des moments « calmes » (ni prise, ni échec), plus difficiles à voir.
export function difficulte(p) {
  if (!p.moments.length) return 1;
  const calmes = p.moments.filter((m) => !/[x+#]/.test(m.san)).length / p.moments.length;
  return calmes >= 0.6 ? 3 : calmes >= 0.3 ? 2 : 1;
}

// Partie du jour : la même pour tout le monde un jour donné.
export function partieDuJour(parties, date = new Date()) {
  if (!parties.length) return null;
  const j = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  return parties[j % parties.length];
}

// Numéro de coup affiché : ply 0 → « 1. », ply 1 → « 1… ».
export const numeroCoup = (ply) => `${Math.floor(ply / 2) + 1}${ply % 2 ? '…' : '.'}`;

// Nom de l'événement en clair, d'après l'en-tête de la source (« FIDE World Championship Match 1966 », ronde « 6 »).
export function evenementFr(p, en = false) {
  const n = String(p.ronde || '').split('.')[0];
  const partie = /^\d+$/.test(n) ? (en ? `, game ${n}` : `, partie ${n}`) : '';
  if (/women/i.test(p.evenement)) return (en ? `Women's World Championship ${p.annee}` : `Championnat du monde féminin ${p.annee}`) + partie;
  const rapide = /tie-break/i.test(p.evenement) ? (en ? ' (rapid tie-break)' : ' (départage en rapide)') : '';
  if (/world (chess )?championship/i.test(p.evenement)) return (en ? `World Championship ${p.annee}` : `Championnat du monde ${p.annee}`) + rapide + partie;
  const match = /^(.+)-(.+) Match (\d{4})$/.exec(p.evenement);
  if (match) return `Match ${match[1]} – ${match[2]} ${match[3]}${partie}`;
  return `${p.evenement}${partie}`;
}

