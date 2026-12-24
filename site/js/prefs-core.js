// Niveau du joueur et règles d'affichage du jargon (23 déc., d'après docs/PERSONAS.md ; reprend en JavaScript les
// modules src/prefs.ts, src/prefs-storage.ts et src/onboarding.ts proposés par l'utilisateur — le site n'a ni TypeScript ni
// bundler). 5 niveaux (la tranche 800–1200 ajoutée, décision du 23 déc.) choisis au 1er lancement (choix.js).
// Pas de boutons « Trop simple / Trop compliqué » pour les joueurs : le calibrage se fait par nos audits
// (.claude/skills/audit-niveaux). Logique pure (node:test) ; stockage : coach-echecs:prefs-v1.
//   { level: 0..4, intent, showTechnicalDetails, calibratedAt }
import { langue } from './i18n.js';
const L = (fr, en) => (langue() === 'en' ? en : fr);

export const KEY = 'coach-echecs:prefs-v1';
export const NIVEAU_MAX = 4;
export const NIVEAU_TECHNIQUE = 4; // 1200–1500+ : PGN, FEN, ECO et chiffres du moteur affichés d'office
export const NIVEAU_CASE = 3; // la case « Détails techniques » des Réglages apparaît à partir de 800–1200

// Les 5 niveaux de l'écran « Où en es-tu ? » : la phrase d'abord, le classement en petit (Chess.com, à peu près).
// cote : correspondance avec les anciens niveaux (choix.js COTES) qui règlent problèmes, mats et Miguel.
export const NIVEAUX = [
  { tier: 0, cote: 'moins1000', classement: '0–400', nom: () => L('Je connais les règles, je débute', 'I know the rules, I’m just starting'), sous: () => L('Je donne encore des pièces', 'I still give pieces away') },
  { tier: 1, cote: 'moins1000', classement: '400–600', nom: () => L('Je connais les bases', 'I know the basics'), sous: () => L('Les règles et les tactiques simples', 'The rules and simple tactics') },
  { tier: 2, cote: 'moins1000', classement: '600–800', nom: () => L('Je progresse', 'I’m improving'), sous: () => L('Je veux comprendre mes erreurs', 'I want to understand my mistakes') },
  { tier: 3, cote: '1000-1400', classement: '800–1200', nom: () => L('Je joue régulièrement', 'I play regularly'), sous: () => L('En ligne ou en club', 'Online or at a club') },
  { tier: 4, cote: 'plus1400', classement: '1200–1500+', nom: () => L('Je joue bien', 'I play well'), sous: () => L('Je veux les chiffres et tous les détails', 'I want the numbers and all the details') },
];

const borne = (n) => Math.max(0, Math.min(NIVEAU_MAX, Math.round(Number(n))));

export function lire(storage = globalThis.localStorage) {
  try {
    const p = JSON.parse(storage?.getItem(KEY) || 'null');
    if (!p || typeof p !== 'object' || !Number.isFinite(Number(p.level))) return null;
    return { level: borne(p.level), intent: p.intent || null, showTechnicalDetails: !!p.showTechnicalDetails, calibratedAt: p.calibratedAt || null };
  } catch { return null; }
}

export function ecrire(p, storage = globalThis.localStorage) {
  try { storage?.setItem(KEY, JSON.stringify(p)); } catch { /* stockage bloqué */ }
  return p;
}

// Fin du questionnaire (ex-completeOnboarding) : niveau + intention enregistrés.
export function terminerQuestionnaire(level, intent, now = new Date().toISOString(), storage) {
  const t = borne(level);
  return ecrire({ level: t, intent: intent || null, showTechnicalDetails: t >= NIVEAU_TECHNIQUE, calibratedAt: now }, storage);
}

export function changerDetails(on, storage) {
  const p = lire(storage);
  if (!p) return null;
  return ecrire({ ...p, showTechnicalDetails: !!on }, storage);
}

// Ce qui s'affiche (ex-getJargonPolicy). Joueur sans niveau enregistré (installé avant le 23 déc.) : tout, comme avant.
// maxLineDepth : demi-coups montrés dans une variante (0–400 : 1, 400–600 : 2, 600–1200 : 4).
export function politique(p) {
  if (!p) return { technique: true, showEngineEval: true, showPgnFenEco: true, maxLineDepth: 99, useTabularNums: true, titresEnMots: false };
  const t = p.level;
  const technique = t >= NIVEAU_TECHNIQUE || !!p.showTechnicalDetails;
  return {
    technique,
    showEngineEval: technique,
    showPgnFenEco: technique,
    maxLineDepth: technique ? 99 : t === 0 ? 1 : t === 1 ? 2 : 4,
    useTabularNums: t >= 2,
    titresEnMots: t <= 2, // moins de 800 : titres des leçons en mots (titre-mots-core)
  };
}

// Variante coupée selon le niveau (liste de coups).
export const couperLigne = (coups, p = lire()) => (coups || []).slice(0, politique(p).maxLineDepth);

// Appliqué à la page : <html data-tech="off"> masque tout ce qui porte [data-tech] (PGN, FEN, ECO, chiffres du moteur).
export function appliquer(doc = globalThis.document, p = lire()) {
  if (!doc?.documentElement) return;
  doc.documentElement.dataset.tech = politique(p).technique ? 'on' : 'off';
  // Niveau 0–400 : [data-pas-n0] masqué (tri, filtres, « Pour aller plus loin »), audit par niveau du 24 déc.
  if (p) doc.documentElement.dataset.niveau = String(p.level); else delete doc.documentElement.dataset.niveau;
}
