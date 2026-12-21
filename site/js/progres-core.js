// « Mes progrès » (logique pure, testée par node:test) — 2026-12-03, maquette validée
// https://claude.ai/artifact/KDebM7WBQcb3bbChLFRKJ9 : bilan de la semaine et une courbe par catégorie
// (Problèmes, Ouvertures, Parties, Vitesse, Régularité), avec record, prochain palier et badges de paliers.
// Rien n'est estimé : chaque point vient de ce que le joueur a fait (ou de sa cote publiée par le site où il joue).
// Données : coach-echecs:suivi-v1 { j: { 'AAAA-MM-JJ': { pb, lec, part, gag } }, ouv: [{ d, n }] } — journal
// tenu à partir de la mise à jour ; les autres courbes viennent des données déjà gardées (problemes-v1,
// rush-v1, routine-v1, cote en ligne).
import { langue } from './i18n.js';

const L = (fr, en) => (langue() === 'en' ? en : fr);
export const KEY = 'coach-echecs:suivi-v1';
const TYPES = ['pb', 'lec', 'part', 'gag'];

const jourDe = (now = new Date()) => {
  const d = new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const ajouterJours = (iso, n) => { const d = new Date(`${iso}T12:00:00`); d.setDate(d.getDate() + n); return jourDe(d); };

export function lire(storage = globalThis.localStorage) {
  try {
    const v = JSON.parse(storage.getItem(KEY) || 'null');
    if (v && typeof v === 'object') return { j: v.j && typeof v.j === 'object' ? v.j : {}, ouv: Array.isArray(v.ouv) ? v.ouv : [] };
  } catch { /* illisible */ }
  return { j: {}, ouv: [] };
}
export function ecrire(d, storage = globalThis.localStorage) {
  try { storage.setItem(KEY, JSON.stringify(d)); } catch { /* stockage plein */ }
}

// Ajoute une activité du jour (pb = problème, lec = leçon, part = partie contre l'ordinateur, gag = partie gagnée).
export function ajouter(d, type, n = 1, now = new Date()) {
  if (!TYPES.includes(type)) return d;
  const k = jourDe(now);
  const j = { ...d.j, [k]: { ...(d.j[k] || {}) } };
  j[k][type] = (j[k][type] || 0) + n;
  return { ...d, j };
}
// Nombre de variantes apprises : un point par jour, seulement s'il change.
export function noterOuvertures(d, n, now = new Date()) {
  if (!Number.isFinite(n) || d.ouv.at(-1)?.n === n) return d;
  const k = jourDe(now);
  const ouv = d.ouv.at(-1)?.d === k ? [...d.ouv.slice(0, -1), { d: k, n }] : [...d.ouv, { d: k, n }];
  return { ...d, ouv: ouv.slice(-400) };
}
// Raccourci appareil : lire, ajouter, écrire.
export function noter(type, n = 1, storage = globalThis.localStorage) {
  try { ecrire(ajouter(lire(storage), type, n), storage); } catch { /* rien */ }
}

// Somme d'un type sur [debut, fin] (dates ISO incluses).
function somme(d, type, debut, fin) {
  return Object.entries(d.j).filter(([k]) => k >= debut && k <= fin).reduce((a, [, v]) => a + (v[type] || 0), 0);
}
function joursActifs(d, routineJours, debut, fin) {
  const s = new Set(Object.entries(d.j).filter(([k, v]) => k >= debut && k <= fin && TYPES.some((t) => v[t])).map(([k]) => k));
  for (const [k, v] of Object.entries(routineJours || {})) if (k >= debut && k <= fin && v?.faits?.length) s.add(k);
  return s.size;
}

// Bilan des 7 derniers jours, comparé aux 7 jours d'avant.
export function bilanSemaine(d, routineJours = {}, now = new Date()) {
  const fin = jourDe(now);
  const debut = ajouterJours(fin, -6);
  const finAvant = ajouterJours(fin, -7);
  const debutAvant = ajouterJours(fin, -13);
  const ligne = (id, f) => { const v = f(debut, fin); const avant = f(debutAvant, finAvant); return { id, v, ecart: v - avant }; };
  return [
    ligne('pb', (a, b) => somme(d, 'pb', a, b)),
    ligne('lec', (a, b) => somme(d, 'lec', a, b)),
    ligne('gag', (a, b) => somme(d, 'gag', a, b)),
    ligne('jours', (a, b) => joursActifs(d, routineJours, a, b)),
  ];
}

// Série de jours actifs consécutifs jusqu'à aujourd'hui (ou hier si rien encore aujourd'hui).
export function serieJours(d, routineJours = {}, now = new Date()) {
  let k = jourDe(now);
  const actif = (x) => joursActifs(d, routineJours, x, x) > 0;
  if (!actif(k)) k = ajouterJours(k, -1);
  let n = 0;
  while (actif(k) && n < 3660) { n++; k = ajouterJours(k, -1); }
  return n;
}

// Plus longue série de jours actifs (pour les badges : un badge gagné le reste).
export function meilleureSerie(d, routineJours = {}) {
  const jours = new Set(Object.entries(d.j).filter(([, v]) => TYPES.some((t) => v[t])).map(([k]) => k));
  for (const [k, v] of Object.entries(routineJours || {})) if (v?.faits?.length) jours.add(k);
  let best = 0;
  for (const k of jours) {
    if (jours.has(ajouterJours(k, -1))) continue;
    let n = 1; let x = k;
    while (jours.has((x = ajouterJours(x, 1)))) n++;
    best = Math.max(best, n);
  }
  return best;
}

// Exercices faits par semaine (8 dernières semaines, la plus récente en dernier).
export function parSemaine(d, routineJours = {}, now = new Date(), n = 8) {
  const fin = jourDe(now);
  return Array.from({ length: n }, (_, i) => {
    const b = ajouterJours(fin, -7 * (n - 1 - i));
    const a = ajouterJours(b, -6);
    const faits = Object.entries(routineJours || {}).filter(([k]) => k >= a && k <= b).reduce((s, [, v]) => s + (v?.faits?.length || 0), 0);
    return somme(d, 'pb', a, b) + somme(d, 'lec', a, b) + somme(d, 'part', a, b) + faits;
  });
}

// Paliers : le prochain au-dessus de la valeur, le précédent en dessous, et les badges (paliers atteints).
export function palier(valeur, liste) {
  const v = Number(valeur) || 0;
  const haut = liste.find((p) => p > v) ?? null;
  const bas = [...liste].reverse().find((p) => p <= v) ?? 0;
  const pct = haut == null ? 100 : Math.round(((v - bas) / (haut - bas || 1)) * 100);
  return { bas, haut, reste: haut == null ? 0 : haut - v, pct: Math.max(0, Math.min(100, pct)) };
}
export const paliersCote = (v, pas = 50) => {
  const base = Math.floor((Number(v) || 0) / pas) * pas;
  return [base - 2 * pas, base - pas, base, base + pas, base + 2 * pas].filter((x) => x > 0);
};
const PALIERS = {
  ouv: [1, 3, 5, 10, 15, 20, 30, 50, 75, 100],
  vit: [5, 10, 15, 20, 25, 30, 40],
  reg: [3, 7, 14, 30, 60, 100, 365],
  gag: [1, 3, 5, 10, 20, 50, 100],
};

// Les 5 catégories, prêtes à afficher. `enLigne` : série de cote d'un site ({ nom, points: [{ t, r }] }) ou null.
export function categories({ suivi, problemes, rush, routineJours = {}, enLigne = null, donnees = [], now = new Date() }) {
  const c = [];
  // Problèmes : classement de problèmes de l'appli, jour par jour.
  const histo = (problemes?.histo || []).map((h) => h.r);
  const pbSerie = histo;
  const pbVal = problemes?.classement ?? null;
  c.push({
    id: 'pb', nom: L('Problèmes', 'Puzzles'), unite: L('points', 'points'), titre: L('classement de problèmes', 'puzzle rating'),
    valeur: pbVal, serie: pbSerie, debut: pbSerie[0] ?? null, record: pbSerie.length ? Math.max(...pbSerie) : null,
    palier: palier(pbVal, paliersCote(pbVal)), badges: paliersCote(pbVal).filter((p) => p >= 1000).map((p) => ({ t: String(p), ok: pbSerie.some((r) => r >= p) })),
    vide: !histo.length, aide: L('Fais quelques problèmes : chaque problème fait bouger ta courbe.', 'Solve a few puzzles: every puzzle moves your curve.'),
  });
  // Ouvertures : variantes apprises.
  const ouv = suivi.ouv.map((o) => o.n);
  const ouvVal = ouv.at(-1) ?? 0;
  c.push({
    id: 'ouv', nom: L('Ouvertures', 'Openings'), unite: L('variantes', 'lines'), titre: L('variantes apprises', 'lines learned'),
    valeur: ouvVal, serie: ouv.length > 1 ? ouv : ouv.length ? [0, ...ouv] : [], debut: 0, record: ouvVal,
    palier: palier(ouvVal, PALIERS.ouv), badges: PALIERS.ouv.slice(0, 5).map((p) => ({ t: L(`${p} variante${p > 1 ? 's' : ''}`, `${p} line${p > 1 ? 's' : ''}`), ok: ouvVal >= p })),
    vide: !ouvVal, aide: L('Termine une leçon : ta 1re variante apprise apparaît ici.', 'Finish a lesson: your first learned line shows up here.'),
  });
  // Parties : cote en ligne si connue, sinon parties gagnées contre l'ordinateur (cumul).
  if (enLigne?.points?.length >= 2) {
    const rs = enLigne.points.map((p) => p.r);
    const v = rs.at(-1);
    c.push({
      id: 'part', nom: L('Parties', 'Games'), unite: L('points', 'points'), titre: L(`cote ${enLigne.nom}`, `${enLigne.nom} rating`),
      valeur: v, serie: rs, debut: rs[0], record: Math.max(...rs),
      palier: palier(v, paliersCote(v)), badges: paliersCote(v).filter((p) => p >= 800).map((p) => ({ t: `${p} ${enLigne.nom}`, ok: rs.some((r) => r >= p) })),
      vide: false, source: enLigne.nom,
    });
  } else {
    const jours = Object.keys(suivi.j).sort();
    let cumul = 0;
    const serie = jours.map((k) => (cumul += suivi.j[k].gag || 0));
    const v = cumul;
    c.push({
      id: 'part', nom: L('Parties', 'Games'), unite: L('victoires', 'wins'), titre: L('victoires contre Miguel', 'wins against Miguel'),
      valeur: v, serie: v ? [0, ...serie] : [], debut: 0, record: v,
      palier: palier(v, PALIERS.gag), badges: PALIERS.gag.slice(0, 5).map((p) => ({ t: L(`${p} victoire${p > 1 ? 's' : ''}`, `${p} win${p > 1 ? 's' : ''}`), ok: v >= p })),
      vide: !v, aide: L('Gagne une partie contre Miguel, ou mets ton pseudo dans Mes parties pour voir ta vraie cote.', 'Win a game against Miguel, or enter your username in My games to see your real rating.'),
    });
  }
  // Pièces données par partie contre Miguel (miguel-core) : le but est 0 ; la courbe doit descendre.
  const don = donnees.map((p) => p.n);
  const zeros = don.filter((n) => !n).length;
  let suite = 0; let suiteMax = 0;
  for (const n of don) { suite = n ? 0 : suite + 1; suiteMax = Math.max(suiteMax, suite); }
  c.push({
    id: 'don', nom: L('Pièces données', 'Pieces given'), unite: L('pièces', 'pieces'), titre: L('pièces données à la dernière partie', 'pieces given away in the last game'),
    valeur: don.at(-1) ?? 0, serie: don, debut: don[0] ?? 0, record: don.length ? Math.min(...don) : null, inverse: true, palier: null,
    badges: [
      { t: L('1 partie sans rien donner', '1 game giving nothing away'), ok: zeros >= 1 },
      { t: L('3 de suite sans rien donner', '3 in a row giving nothing'), ok: suiteMax >= 3 },
      { t: L('10 parties sans rien donner', '10 games giving nothing'), ok: zeros >= 10 },
    ],
    vide: !don.length, aide: L('Joue une partie contre Miguel : le nombre de pièces que tu lui donnes s’affiche ici. Le but : 0.', 'Play a game against Miguel: the number of pieces you give him shows up here. The goal: 0.'),
  });
  // Vitesse : scores du rush de problèmes.
  const scores = (rush?.parties || []).map((p) => p.score);
  const best = rush?.best || 0;
  c.push({
    id: 'vit', nom: L('Vitesse', 'Speed'), unite: L('problèmes', 'puzzles'), titre: L('meilleur score au rush', 'best rush score'),
    valeur: best, serie: scores, debut: scores[0] ?? 0, record: best,
    palier: palier(best, PALIERS.vit), badges: PALIERS.vit.slice(0, 4).map((p) => ({ t: L(`${p} au rush`, `${p} in rush`), ok: best >= p })),
    vide: !scores.length, aide: L('Fais un rush de problèmes (S’entraîner) : ton score s’affiche ici.', 'Play a puzzle rush (Practise): your score shows up here.'),
  });
  // Régularité : exercices par semaine et série de jours.
  const semaines = parSemaine(suivi, routineJours, now);
  const serie = serieJours(suivi, routineJours, now);
  const meilleure = Math.max(serie, meilleureSerie(suivi, routineJours));
  c.push({
    id: 'reg', nom: L('Régularité', 'Consistency'), unite: L('jours', 'days'), titre: L('jours de suite', 'days in a row'),
    valeur: serie, barres: semaines, record: Math.max(...semaines), cetteSemaine: semaines.at(-1),
    palier: palier(serie, PALIERS.reg), badges: PALIERS.reg.slice(0, 5).map((p) => ({ t: L(`${p} jours de suite`, `${p} days in a row`), ok: meilleure >= p })), recordSerie: meilleure,
    vide: false,
  });
  return c;
}
