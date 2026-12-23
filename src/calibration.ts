import type { BlitzRefutePrefs, SkillTier } from "./prefs";
import { savePrefs } from "./prefs-storage";

export type CalibrationFeedback = "too_simple" | "ok" | "too_technical";

export interface CalibrationButton {
  id: CalibrationFeedback;
  labelFr: string;
  labelEn: string;
  delta: -1 | 0 | 1;
}

export const CALIBRATION_BUTTONS: CalibrationButton[] = [
  { id: "too_simple", labelFr: "Trop simple", labelEn: "Too simple", delta: -1 },
  { id: "ok", labelFr: "OK", labelEn: "OK", delta: 0 },
  { id: "too_technical", labelFr: "Trop technique", labelEn: "Too technical", delta: 1 },
];

export function applyCalibration(
  prefs: BlitzRefutePrefs,
  feedback: CalibrationFeedback,
  now: string = new Date().toISOString()
): BlitzRefutePrefs {
  const button = CALIBRATION_BUTTONS.find((b) => b.id === feedback);
  const delta = button ? button.delta : 0;
  const nextLevel = Math.max(0, Math.min(3, prefs.level + delta)) as SkillTier;

  const updated: BlitzRefutePrefs = {
    ...prefs,
    level: nextLevel,
    calibratedAt: now,
  };

  savePrefs(updated);
  return updated;
}
