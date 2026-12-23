import type { BlitzRefutePrefs, SkillTier } from "./prefs";

const STORAGE_KEY = "blitzrefute.prefs.v1";

export const DEFAULT_PREFS: BlitzRefutePrefs = {
  level: 1,
  intent: "avoid_blunders",
  showTechnicalDetails: false,
  calibratedAt: new Date(0).toISOString(),
};

export function loadPrefs(): BlitzRefutePrefs {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<BlitzRefutePrefs>;
    const level = (typeof parsed.level === "number" && parsed.level >= 0 && parsed.level <= 3
      ? parsed.level
      : DEFAULT_PREFS.level) as SkillTier;
    return {
      level,
      intent: parsed.intent ?? DEFAULT_PREFS.intent,
      showTechnicalDetails: Boolean(parsed.showTechnicalDetails),
      calibratedAt: parsed.calibratedAt ?? DEFAULT_PREFS.calibratedAt,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function savePrefs(prefs: BlitzRefutePrefs): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage quota / private mode errors
  }
}

export function getJargonPolicy(prefs: BlitzRefutePrefs) {
  const tier = prefs.level;
  return {
    showEngineEval: tier >= 3 || prefs.showTechnicalDetails,
    showPgnFenEco: tier >= 3 || prefs.showTechnicalDetails,
    maxLineDepth: tier === 0 ? 1 : tier === 1 ? 2 : tier === 2 ? 4 : 99,
    useTabularNums: tier >= 2,
  };
}
