// Problèmes par thème avec un classement propre à BlitzRefute (logique pure, testée par node:test).
// Les problèmes viennent tels quels de l'API publique Lichess (base CC0) ; le classement est calculé
// ici, sur l'appareil, avec la formule Elo à partir de la difficulté publiée par Lichess. Il ne
// remplace pas et n'influence pas le classement Lichess de l'utilisateur.
// Données : coach-echecs:problemes-v1 { classement, n, histo: [{ d, r }], themes: { id: { n, ok } }, vus: [ids],
//   jour: { d: 'AAAA-MM-JJ' (date locale), themes: { id: réussis ce jour-là } } }
import { langue } from './i18n.js';

// Mémoire des problèmes déjà vus : les VUS_MAX derniers identifiants (≈ 40 Ko), pour ne pas les reproposer.
export const VUS_MAX = 5000;
const L = (fr, en) => (langue() === 'en' ? en : fr);

export const KEY = 'coach-echecs:problemes-v1';
export const DEPART = 1200;

// Thèmes de la base Lichess (identifiants de l'API `angle`) et nom français.
export const THEMES_PROBLEMES = [
  { id: 'mix', nom: L('Mélange (tous les thèmes)', 'Mix (all themes)'), groupe: L('Général', 'General'), gratuit: true },
  { id: 'hangingPiece', nom: L('Pièce en prise', 'Hanging piece'), groupe: L('Bases', 'Basics'), gratuit: true },
  { id: 'mateIn1', nom: L('Mat en 1', 'Mate in 1'), groupe: L('Mats', 'Mates'), gratuit: true },
  { id: 'mateIn2', nom: L('Mat en 2', 'Mate in 2'), groupe: L('Mats', 'Mates') },
  { id: 'mateIn3', nom: L('Mat en 3', 'Mate in 3'), groupe: L('Mats', 'Mates') },
  { id: 'mateIn4', nom: L('Mat en 4 et plus', 'Mate in 4 or more'), groupe: L('Mats', 'Mates') },
  { id: 'backRankMate', nom: L('Mat du couloir', 'Back-rank mate'), groupe: L('Mats', 'Mates') },
  { id: 'smotheredMate', nom: L('Mat étouffé', 'Smothered mate'), groupe: L('Mats', 'Mates') },
  { id: 'anastasiaMate', nom: L('Mat d’Anastasie', 'Anastasia’s mate'), groupe: L('Mats', 'Mates') },
  { id: 'arabianMate', nom: L('Mat arabe', 'Arabian mate'), groupe: L('Mats', 'Mates') },
  { id: 'bodenMate', nom: L('Mat de Boden', 'Boden’s mate'), groupe: L('Mats', 'Mates') },
  { id: 'fork', nom: L('Fourchette', 'Fork'), groupe: L('Coups tactiques', 'Tactical patterns') },
  { id: 'pin', nom: L('Clouage', 'Pin'), groupe: L('Coups tactiques', 'Tactical patterns') },
  { id: 'skewer', nom: L('Enfilade', 'Skewer'), groupe: L('Coups tactiques', 'Tactical patterns') },
  { id: 'discoveredAttack', nom: L('Attaque à la découverte', 'Discovered attack'), groupe: L('Coups tactiques', 'Tactical patterns') },
  { id: 'doubleCheck', nom: L('Échec double', 'Double check'), groupe: L('Coups tactiques', 'Tactical patterns') },
  { id: 'xRayAttack', nom: L('Attaque rayons X', 'X-ray attack'), groupe: L('Coups tactiques', 'Tactical patterns') },
  { id: 'trappedPiece', nom: L('Pièce piégée', 'Trapped piece'), groupe: L('Coups tactiques', 'Tactical patterns') },
  { id: 'deflection', nom: L('Déviation', 'Deflection'), groupe: L('Coups tactiques', 'Tactical patterns') },
  { id: 'attraction', nom: L('Attraction', 'Attraction'), groupe: L('Coups tactiques', 'Tactical patterns') },
  { id: 'capturingDefender', nom: L('Élimination du défenseur', 'Capturing the defender'), groupe: L('Coups tactiques', 'Tactical patterns') },
  { id: 'intermezzo', nom: L('Coup intermédiaire', 'Intermezzo'), groupe: L('Coups tactiques', 'Tactical patterns') },
  { id: 'crushing', nom: L('Avantage décisif', 'Crushing'), groupe: L('Coups tactiques', 'Tactical patterns') },
  { id: 'sacrifice', nom: L('Sacrifice', 'Sacrifice'), groupe: L('Coups tactiques', 'Tactical patterns') },
  { id: 'quietMove', nom: L('Coup tranquille', 'Quiet move'), groupe: L('Coups tactiques', 'Tactical patterns') },
  { id: 'defensiveMove', nom: L('Coup défensif', 'Defensive move'), groupe: L('Bases', 'Basics'), gratuit: true }, // aussi dans le plan du jour
  { id: 'kingsideAttack', nom: L('Attaque à l’aile roi', 'Kingside attack'), groupe: L('Phases', 'Phases') },
  { id: 'exposedKing', nom: L('Roi exposé', 'Exposed king'), groupe: L('Phases', 'Phases') },
  { id: 'opening', nom: L('Ouverture', 'Opening'), groupe: L('Phases', 'Phases') },
  { id: 'middlegame', nom: L('Milieu de partie', 'Middlegame'), groupe: L('Phases', 'Phases') },
  { id: 'endgame', nom: L('Finale', 'Endgame'), groupe: L('Phases', 'Phases') },
  { id: 'promotion', nom: L('Promotion', 'Promotion'), groupe: L('Phases', 'Phases') },
];

export const themeDe = (id) => THEMES_PROBLEMES.find((t) => t.id === id) || THEMES_PROBLEMES[0];

export function lire(storage = globalThis.localStorage) {
  try {
    const v = JSON.parse(storage.getItem(KEY) || 'null');
    if (v && typeof v === 'object' && Number.isFinite(v.classement)) return { histo: [], themes: {}, vus: [], n: 0, ...v };
  } catch { /* illisible */ }
  return { classement: DEPART, n: 0, histo: [], themes: {}, vus: [] };
}
// Cote donnée au questionnaire → classement de départ, tant qu'aucun problème n'a été joué (ensuite le
// classement suit les résultats).
export function partirDe(d, classement) {
  if (!Number.isFinite(classement) || d.n > 0) return d;
  return { ...d, classement: Math.round(classement) };
}
export function ecrire(d, storage = globalThis.localStorage) {
  try { storage.setItem(KEY, JSON.stringify(d)); } catch { /* stockage plein */ }
}

// Difficulté demandée à Lichess selon le classement (l'API sans compte est relative à 1500 ;
// fourchettes observées : easiest ≈ 700–1000, easier ≈ 950–1250, normal ≈ 1450–1600,
// harder ≈ 1600–1950, hardest ≈ 1600–2100).
export function difficultePour(classement) {
  if (classement < 1000) return 'easiest';
  if (classement < 1350) return 'easier';
  if (classement < 1650) return 'normal';
  if (classement < 1900) return 'harder';
  return 'hardest';
}

// Formule Elo : attendu = 1 / (1 + 10^((difficulté − classement) / 400)). K = 40 pour les
// 20 premiers problèmes (classement provisoire), puis 20.
export function nouveauClassement(classement, difficulte, reussi, n = 0) {
  if (!Number.isFinite(difficulte)) return classement;
  const k = n < 20 ? 40 : 20;
  const attendu = 1 / (1 + 10 ** ((difficulte - classement) / 400));
  return Math.max(400, Math.round(classement + k * ((reussi ? 1 : 0) - attendu)));
}

// Enregistre un problème joué ; renvoie { data, avant, apres, delta }.
export function noterProbleme(data, { id, theme, difficulte, reussi, now = new Date() }) {
  const d = { ...data, themes: { ...data.themes }, histo: [...(data.histo || [])], vus: [...(data.vus || [])] };
  const avant = d.classement;
  const apres = nouveauClassement(avant, difficulte, reussi, d.n);
  d.classement = apres;
  d.n = (d.n || 0) + 1;
  const t = { n: 0, ok: 0, ...(d.themes[theme] || {}) };
  t.n++;
  if (reussi) t.ok++;
  d.themes[theme] = t;
  const jour = now.toISOString().slice(0, 10);
  if (d.histo.at(-1)?.d === jour) d.histo[d.histo.length - 1] = { d: jour, r: apres };
  else d.histo.push({ d: jour, r: apres });
  d.histo = d.histo.slice(-365);
  if (id && !d.vus.includes(id)) d.vus = [...d.vus, id].slice(-VUS_MAX);
  // Objectif du jour par thème (x / OBJECTIF_JOUR réussis) : remis à zéro chaque jour (date locale).
  const auj = jourLocal(now);
  const j = d.jour?.d === auj ? { d: auj, themes: { ...d.jour.themes } } : { d: auj, themes: {} };
  if (reussi && theme) j.themes[theme] = (j.themes[theme] || 0) + 1;
  d.jour = j;
  return { data: d, avant, apres, delta: apres - avant };
}

// Nombre de problèmes à réussir par thème et par jour (tuiles « x / 5 aujourd'hui »).
export const OBJECTIF_JOUR = 5;
export const jourLocal = (now = new Date()) => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
// Réussis aujourd'hui dans un thème (0 si la journée a changé), plafonné à l'objectif.
export function reussisAujourdhui(data, theme, now = new Date()) {
  const j = data?.jour;
  return j?.d === jourLocal(now) ? Math.min(OBJECTIF_JOUR, j.themes?.[theme] || 0) : 0;
}

// Thèmes les plus faibles (au moins 5 problèmes joués), du plus bas taux de réussite au plus haut.
export function themesFaibles(data, min = 5) {
  return Object.entries(data.themes || {})
    .filter(([, t]) => t.n >= min)
    .map(([id, t]) => ({ id, nom: themeDe(id).nom, n: t.n, pct: Math.round((100 * t.ok) / t.n) }))
    .sort((a, b) => a.pct - b.pct);
}

export const signe = (x) => (x > 0 ? `+${x}` : `${x}`);
