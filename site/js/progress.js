// Progression de l'entraînement (logique pure, testée sans navigateur).
// - lignes : lignes complètes rejouées (module « Lignes ») ;
// - drills : punitions chronométrées (module « Anti-trash ») ;
// - jours : jours d'entraînement (série 🔥) ;
// - sorties : sorties de répertoire repérées dans tes vraies parties (« Mes parties »).
// La maîtrise d'une fiche combine la révision espacée de ses positions (70 %) et la
// réussite aux exercices de cette fiche (30 %) ; sans exercice, seules les positions comptent.
import { key } from './training-core.js';
import { gagner, GAINS } from './succes-core.js';
import { lire as lireSuivi, ecrire as ecrireSuivi, ajouter as ajouterSuivi, noterOuvertures } from './progres-core.js';

export const PROGRESS_KEY = 'coach-echecs:progression-v1';
const DAY = 86400000;

export function emptyProgress() {
  return { lignes: {}, drills: {}, jours: [], sorties: [], cours: {} };
}

// Leçon suivie jusqu'au bout (module « Apprendre »).
// Étoiles d'une leçon (1 à 3, devinettes « À ton avis, quel coup ici ? » trouvées du premier coup) :
// on garde le meilleur résultat. Champ à part (p.etoiles) : gagner des étoiles ne marque pas la leçon « suivie ».
export const etoilesPour = (bons, total) => (!total ? 0 : bons / total >= 0.8 ? 3 : bons / total >= 0.5 ? 2 : 1);
export function recordEtoiles(p, id, n) {
  if (!n) return p;
  p.etoiles = { ...(p.etoiles || {}), [id]: Math.max(n, (p.etoiles || {})[id] || 0) };
  return p;
}

// « Encore, jusqu'à la savoir » : réussites sans faute d'affilée d'une leçon (3 = tu la sais) ; une faute remet à 0.
export const SU_OBJECTIF = 3;
export function noterPassage(p, id, sansFaute) {
  const n = sansFaute ? Math.min(SU_OBJECTIF, ((p.sue || {})[id] || 0) + 1) : 0;
  p.sue = { ...(p.sue || {}), [id]: n };
  return n;
}

export function recordLesson(p, id, now = Date.now()) {
  if (!(p.cours || {})[id]) gagner(GAINS.lecon, { now });
  p.cours = { ...(p.cours || {}), [id]: { vue: now, n: ((p.cours || {})[id]?.n || 0) + 1 } };
  // « Mes progrès » : leçon du jour et nombre de variantes apprises.
  try { ecrireSuivi(noterOuvertures(ajouterSuivi(lireSuivi(), 'lec', 1, new Date(now)), Object.keys(p.cours).length, new Date(now))); } catch { /* rien */ }
  return touchDay(p, now);
}

export function loadProgress(storage = globalThis.localStorage) {
  try { return { ...emptyProgress(), ...JSON.parse(storage?.getItem(PROGRESS_KEY) || '{}') }; } catch { return emptyProgress(); }
}

export function saveProgress(p, storage = globalThis.localStorage) {
  try { storage?.setItem(PROGRESS_KEY, JSON.stringify(p)); } catch { /* stockage plein */ }
}

const dayOf = (t) => new Date(t).toISOString().slice(0, 10);

export function touchDay(p, now = Date.now()) {
  const d = dayOf(now);
  if (!p.jours.includes(d)) p.jours = [...p.jours, d].slice(-400);
  return p;
}

// Jours consécutifs d'entraînement jusqu'à aujourd'hui (ou hier, si pas encore aujourd'hui).
export function streak(p, now = Date.now()) {
  const set = new Set(p.jours);
  let t = set.has(dayOf(now)) ? now : now - DAY;
  let n = 0;
  while (set.has(dayOf(t))) { n++; t -= DAY; }
  return n;
}

export function recordLine(p, id, ok, now = Date.now()) {
  const r = p.lignes[id] || { ok: 0, ko: 0 };
  p.lignes[id] = { ...r, ok: r.ok + (ok ? 1 : 0), ko: r.ko + (ok ? 0 : 1), last: now };
  gagner(ok ? GAINS.ligneOk : GAINS.ligneKo, { now });
  return touchDay(p, now);
}

export function recordDrill(p, id, ok, ms = null, now = Date.now()) {
  const r = p.drills[id] || { ok: 0, ko: 0, best: null };
  const best = ok && ms != null ? (r.best == null ? ms : Math.min(r.best, ms)) : r.best;
  p.drills[id] = { ok: r.ok + (ok ? 1 : 0), ko: r.ko + (ok ? 0 : 1), best, last: now };
  gagner(ok ? GAINS.drillOk : GAINS.drillKo, { now });
  return touchDay(p, now);
}

// Sortie de répertoire (ou punition manquée) vue dans une vraie partie, une fois par partie.
// pos : position à retravailler (positionARevoir) ; corrige : date de validation dans le module
// « Mes vraies erreurs ».
export function recordSortie(p, { gameId, ficheId = null, rep, ply, date, pos = null, opp = null, url = null }) {
  if (!ficheId && !pos) return p;
  const old = p.sorties.find((x) => x.gameId === gameId);
  if (old && (old.moves || !pos)) return p;
  const rec = { gameId, ficheId, rep, ply, date };
  if (pos) Object.assign(rec, { kind: pos.kind, moves: pos.moves, expected: pos.expected, played: pos.played, color: pos.color, texte: pos.texte, ficheNom: pos.ficheNom, opp, url });
  // Enregistrement antérieur sans position (avant « Mes vraies erreurs ») : complété.
  p.sorties = old ? p.sorties.map((x) => (x === old ? rec : x)) : [...p.sorties, rec].slice(-200);
  return p;
}

// Moment clé d'une partie (bilan) à rejouer dans « Positions de mes parties » : identifiant
// `${gameId}#${ply}` (plusieurs moments par partie), position = positionMoment (games-core).
export function recordMoment(p, { gameId, ply, date, pos, opp = null, url = null }) {
  if (!gameId || !pos) return p;
  const id = `${gameId}#${ply}`;
  const rec = { gameId: id, ficheId: null, rep: null, ply, date: date || new Date().toISOString(), kind: pos.kind, moves: pos.moves, expected: pos.expected, played: pos.played, color: pos.color, texte: pos.texte, ficheNom: null, opp, url };
  p.sorties = [...(p.sorties || []).filter((x) => x.gameId !== id), rec].slice(-200);
  return p;
}

// Résultat d'une vraie partie dans une variante (une fois par partie ; mise à jour si réimportée).
// sortie : je suis sorti des fiches ; punition : j'ai laissé passer une punition prévue.
// Pour la relecture : coups (120 demi-coups au plus), ma couleur, adversaire, lien, et le demi-coup
// où la partie quitte la fiche (ecart).
export function recordPartie(p, { gameId, ficheId, rep, outcome, date, sortie = false, punition = false, san = null, color = null, opp = null, url = null, ecart = null }) {
  if (!gameId || !ficheId || !['victoire', 'défaite', 'nulle'].includes(outcome)) return p;
  const rec = { gameId, ficheId, rep, outcome, date, sortie, punition };
  if (san) Object.assign(rec, { san: san.slice(0, 120), color, opp, url, ecart });
  const list = (p.parties || []).filter((x) => x.gameId !== gameId);
  p.parties = [...list, rec].slice(-400);
  return p;
}

// Bilan de mes vraies parties par variante. etat : 'revoir' (sortie, punition manquée, ou moins de
// 40 % des points sur 2 parties ou plus), 'solide' (2 parties ou plus, 60 % des points, aucune
// sortie), sinon 'neutre'. Le résultat d'une partie ne dépend pas que de l'ouverture.
export function bilanFiches(p) {
  const out = {};
  for (const x of p.parties || []) {
    const b = out[x.ficheId] ??= { n: 0, v: 0, nul: 0, d: 0, sorties: 0, punitions: 0 };
    b.n++;
    if (x.outcome === 'victoire') b.v++; else if (x.outcome === 'défaite') b.d++; else b.nul++;
    if (x.sortie) b.sorties++;
    if (x.punition) b.punitions++;
  }
  for (const b of Object.values(out)) {
    b.score = (b.v + b.nul / 2) / b.n;
    b.etat = b.sorties || b.punitions || (b.n >= 2 && b.score < 0.4) ? 'revoir' : (b.n >= 2 && b.score >= 0.6 ? 'solide' : 'neutre');
  }
  return out;
}

// Positions de vraies parties encore à corriger (les plus récentes d'abord).
export function vraiesErreurs(p) {
  return (p.sorties || []).filter((x) => x.moves && x.expected?.length && !x.corrige)
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
}

export function markCorrige(p, gameId, now = Date.now()) {
  if (p.sorties.some((x) => x.gameId === gameId && !x.corrige)) gagner(GAINS.corrige, { now });
  p.sorties = p.sorties.map((x) => (x.gameId === gameId ? { ...x, corrige: new Date(now).toISOString() } : x));
  return p;
}

// Positions de la fiche où c'est à nous de jouer (clés de révision espacée).
export function ficheKeys(entry, color) {
  const out = [];
  entry.uci.forEach((_, i) => { if ((i % 2 === 0 ? 'w' : 'b') === color) out.push(key(entry.uci.slice(0, i))); });
  return out;
}

const posScore = (st) => {
  if (!st) return 0;
  if (st.reps >= 3) return 1;
  if (st.reps === 2) return 0.85;
  if (st.reps === 1) return 0.6;
  return 0.25; // vue mais ratée la dernière fois
};

export function mastery(entry, color, states, p, now = Date.now()) {
  const keys = ficheKeys(entry, color);
  const pos = keys.length ? keys.reduce((a, k) => a + posScore(states[k]), 0) / keys.length : 0;
  const l = p.lignes[entry.id] || { ok: 0, ko: 0 };
  const d = p.drills[entry.id] || { ok: 0, ko: 0 };
  const tries = l.ok + l.ko + d.ok + d.ko;
  const ex = tries ? (l.ok + d.ok) / tries : null;
  const value = ex == null ? pos : 0.7 * pos + 0.3 * ex;
  const due = keys.filter((k) => states[k] && states[k].due <= now).length;
  const seen = keys.filter((k) => states[k]).length;
  return { pct: Math.round(100 * value), due, seen, total: keys.length, lignes: l, drills: d };
}

// Tableau de bord : une ligne par fiche, plus faibles d'abord ; résumé par répertoire.
export function dashboard(data, revision, p, now = Date.now()) {
  const fiches = data.entries.map((e) => {
    const color = data.repertoires[e.rep].couleur;
    const m = mastery(e, color, revision[e.rep] || {}, p, now);
    const sorties = p.sorties.filter((x) => x.ficheId === e.id && x.kind !== 'punition').length;
    return { id: e.id, rep: e.rep, nom: e.nom, eco: e.eco, badge: e.badge, punition: !!(e.punition || e.aPunition), sorties, cours: !!(p.cours || {})[e.id], ...m };
  });
  const byRep = {};
  for (const rep of Object.keys(data.repertoires)) {
    const fs = fiches.filter((f) => f.rep === rep);
    byRep[rep] = {
      pct: fs.length ? Math.round(fs.reduce((a, f) => a + f.pct, 0) / fs.length) : 0,
      due: fs.reduce((a, f) => a + f.due, 0),
      maitrisees: fs.filter((f) => f.pct >= 80).length,
      total: fs.length,
    };
  }
  const drills = Object.values(p.drills);
  return {
    fiches: fiches.sort((a, b) => (b.sorties > 0) - (a.sorties > 0) || a.pct - b.pct || b.due - a.due),
    byRep,
    streak: streak(p, now),
    drillsOk: drills.reduce((a, d) => a + d.ok, 0),
    drillsTotal: drills.reduce((a, d) => a + d.ok + d.ko, 0),
    bestDrill: drills.map((d) => d.best).filter((x) => x != null).sort((a, b) => a - b)[0] ?? null,
  };
}

// Fiches à travailler en priorité : sorties en partie réelle, positions à revoir, maîtrise faible.
export function pickFiches(board, { rep = null, n = 3, needPunition = false } = {}) {
  return board.fiches
    .filter((f) => (!rep || f.rep === rep) && (!needPunition || f.punition))
    .sort((a, b) => (b.sorties > 0) - (a.sorties > 0) || (b.due > 0) - (a.due > 0) || a.pct - b.pct)
    .slice(0, n)
    .map((f) => f.id);
}

// Théorie de la routine : on ne révise que des variantes déjà apprises (leçon suivie), les plus
// urgentes d'abord. Rythme Blitz (ligne complète, 5 s par coup) seulement si toutes sont maîtrisées
// (≥ 80 %) ; sinon ligne de la fiche, temps libre.
export const SEUIL_RAPIDE = 80;
export function planTheorie(board, cours = {}, { n = 3, peut = () => true } = {}) {
  const apprises = board.fiches.filter((f) => cours[f.id] && peut(f.id));
  const ids = pickFiches({ fiches: apprises }, { n });
  const choisies = apprises.filter((f) => ids.includes(f.id));
  return { ids, apprises: apprises.length, rapide: !!ids.length && choisies.every((f) => f.pct >= SEUIL_RAPIDE) };
}

// État d'une fiche pour la page Répertoire : 'revoir' (sortie ou punition ratée en partie,
// positions dues, < 40 % des points), 'maitrisee' (≥ 80 %), 'encours' (leçon suivie ou positions
// vues), 'nouvelle'. bilan = bilanFiches(p)[id] (facultatif).
export function etatFiche(entry, color, states, p, bilan = null, now = Date.now()) {
  const m = mastery(entry, color, states || {}, p, now);
  const sorties = (p.sorties || []).some((x) => x.ficheId === entry.id && x.kind !== 'punition' && !x.corrige);
  let etat = 'nouvelle';
  if (sorties || m.due > 0 || bilan?.etat === 'revoir') etat = 'revoir';
  else if (m.pct >= 80) etat = 'maitrisee';
  else if ((p.cours || {})[entry.id] || m.seen > 0) etat = 'encours';
  return { etat, pct: m.pct, due: m.due, cours: !!(p.cours || {})[entry.id] };
}

export function chargerRevision(storage = globalThis.localStorage) {
  try { return JSON.parse(storage.getItem('coach-echecs:revision-v1') || '{}') || {}; } catch { return {}; }
}

// Compteurs d'une ouverture (cartes d'Apprendre, maquette https://claude.ai/artifact/TrpcwUVNNUv9MUdBQrpyMX) :
// leçons faites / toutes ses leçons (Pro comprises) ; pièges (punitions + pièges à éviter) vus = ceux d'une
// fiche dont la leçon est faite ou dont la punition a été réussie dans les Réflexes.
export function compteOuverture(entries, rep, p) {
  const fiches = entries.filter((e) => e.rep === rep);
  const cours = p?.cours || {};
  const drills = p?.drills || {};
  const nP = (e) => (e.punition ? 1 : 0) + (e.piege ? 1 : 0);
  const lecons = fiches.filter((e) => cours[e.id]).length;
  const pieges = fiches.filter((e) => cours[e.id] || drills[e.id]?.ok > 0).reduce((n, e) => n + nP(e), 0);
  const piegesTotal = fiches.reduce((n, e) => n + nP(e), 0);
  return { lecons, leconsTotal: fiches.length, pieges, piegesTotal, fini: fiches.length > 0 && lecons === fiches.length };
}
