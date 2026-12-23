import type { BlitzRefutePrefs, PlayerIntent, SkillTier } from "./prefs";
import { savePrefs } from "./prefs-storage";

export interface LevelOption {
  tier: SkillTier;
  labelFr: string;
  labelEn: string;
  hintFr: string;
  hintEn: string;
}

export interface IntentOption {
  id: PlayerIntent;
  labelFr: string;
  labelEn: string;
}

export const LEVEL_OPTIONS: LevelOption[] = [
  {
    tier: 0,
    labelFr: "0–400",
    labelEn: "0–400",
    hintFr: "Je découvre ou je donne encore des pièces",
    hintEn: "Just starting out or hanging pieces",
  },
  {
    tier: 1,
    labelFr: "400–600",
    labelEn: "400–600",
    hintFr: "Je connais les règles et les tactiques de base",
    hintEn: "Know the rules and basic tactics",
  },
  {
    tier: 2,
    labelFr: "600–800",
    labelEn: "600–800",
    hintFr: "Je joue régulièrement et je veux comprendre mes erreurs",
    hintEn: "Play regularly and want to understand mistakes",
  },
  {
    tier: 3,
    labelFr: "1200–1500+",
    labelEn: "1200–1500+",
    hintFr: "Je veux les évaluations précises, PGN, FEN et ECO",
    hintEn: "Want full engine evals, PGN, FEN, and ECO",
  },
];

export const INTENT_OPTIONS: IntentOption[] = [
  {
    id: "avoid_blunders",
    labelFr: "Éviter les coups gratuits",
    labelEn: "Stop hanging pieces",
  },
  {
    id: "understand_games",
    labelFr: "Comprendre mes parties",
    labelEn: "Understand my games",
  },
  {
    id: "openings",
    labelFr: "Travailler mes ouvertures",
    labelEn: "Work on openings",
  },
];

export function completeOnboarding(
  level: SkillTier,
  intent: PlayerIntent,
  now: string = new Date().toISOString()
): BlitzRefutePrefs {
  const prefs: BlitzRefutePrefs = {
    level,
    intent,
    showTechnicalDetails: level >= 3,
    calibratedAt: now,
  };
  savePrefs(prefs);
  return prefs;
}
