export type SkillTier = 0 | 1 | 2 | 3; // 0: 0-400, 1: 400-600, 2: 600-800, 3: 1200-1500+
export type PlayerIntent = "avoid_blunders" | "understand_games" | "openings";

export interface BlitzRefutePrefs {
  level: SkillTier;
  intent: PlayerIntent;
  showTechnicalDetails: boolean; // override manuel pour PGN/FEN/ECO
  calibratedAt: string;
}
