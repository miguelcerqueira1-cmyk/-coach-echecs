// Sauvegarde locale (sur l'appareil). La partie est enregistrée après chaque modification.
const KEY_GAME = 'coach-echecs:partie:v1';
const KEY_BACKUP = 'coach-echecs:partie-precedente:v1';
const KEY_CORRUPT = 'coach-echecs:partie-illisible';
const KEY_SETTINGS = 'coach-echecs:reglages:v1';
const KEY_CODE = 'coach-echecs:code-acces';
const KEY_LICHESS = 'coach-echecs:jeton-lichess';
const KEY_YOUTUBE = 'coach-echecs:cle-youtube';

function get(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function set(key, value) {
  try { localStorage.setItem(key, value); return true; } catch { return false; }
}
function del(key) {
  try { localStorage.removeItem(key); } catch { /* rien */ }
}

export function saveGame(record) { return set(KEY_GAME, JSON.stringify(record)); }

export function loadGameRecord() {
  const raw = get(KEY_GAME);
  if (!raw) return null;
  try { return JSON.parse(raw); } catch { return { corrupt: raw }; }
}

// Conserve la partie remplacée (nouvelle partie / import) pour pouvoir la récupérer.
export function backupGame() {
  const raw = get(KEY_GAME);
  if (raw) set(KEY_BACKUP, raw);
}
export function loadBackupRecord() {
  const raw = get(KEY_BACKUP);
  try { return raw ? JSON.parse(raw) : null; } catch { return null; }
}

export function keepCorrupt(raw) { set(KEY_CORRUPT, typeof raw === 'string' ? raw : JSON.stringify(raw)); }

export const DEFAULT_SETTINGS = {
  budget: 'standard',
  level: 'intermediaire',
  autoExplain: true,
  helpMode: 'direct', // 'direct' : conseil affiché ; 'indice' : Indice → Explication → Montrer le coup
  showOpponentArrow: true,
  sons: true, // bruits de coups, réussite / erreur (sons.js)
  vibrations: true, // vibration sur erreur (Android)
  eliteCamp: false, // Élite : seulement les parties où le joueur du top tient notre camp
  apiUrl: '', // vide = valeur publiée dans config.json
  theme: 'foret', // 'foret' | 'nuit' | 'neon' | 'sombre' | 'clair' (js/theme.js)
  design: 2, // refonte 2026-12 : réglages plus anciens → nouveau thème une fois (loadSettings)
  board: 'auto', // style d'échiquier (js/theme.js), 'auto' = assorti au thème
  accent: '', // couleur principale personnalisée (#rrggbb), vide = celle du thème
};

// Réglages d'avant la refonte du design : on passe une fois au nouveau thème Forêt (les anciens
// thèmes restent au choix dans les Réglages). Même règle dans le petit script de tête d'index.html.
export function migrerDesign(s) {
  if (s.design === 2) return s;
  return { ...s, theme: 'foret', board: 'auto', accent: '', design: 2 };
}

// Niveau des explications : tant qu'il n'a pas été choisi dans les Réglages (levelChoisi), il suit le niveau du
// questionnaire (prefs-v1 : 0–2 → débutant, 3 → intermédiaire, 4 → confirmé) — un seul niveau pour le joueur (audit 24 déc.).
function niveauQuestionnaire() {
  try {
    const n = Number(JSON.parse(get('coach-echecs:prefs-v1') || 'null')?.level);
    if (!Number.isFinite(n)) return null;
    return n <= 2 ? 'debutant' : n === 3 ? 'intermediaire' : 'confirme';
  } catch { return null; }
}
export function loadSettings() {
  let s;
  try { s = { ...DEFAULT_SETTINGS, ...migrerDesign(JSON.parse(get(KEY_SETTINGS) || '{}') || {}) }; } catch { s = { ...DEFAULT_SETTINGS }; }
  if (!s.levelChoisi) s.level = niveauQuestionnaire() || s.level;
  return s;
}
export function saveSettings(s) { set(KEY_SETTINGS, JSON.stringify(s)); }

export function getAccessCode() { return get(KEY_CODE) || ''; }
export function setAccessCode(code) { if (code) set(KEY_CODE, code); else del(KEY_CODE); }

// Jeton Lichess personnel (créé SANS aucune permission) pour l'Opening Explorer.
export function getLichessToken() { return get(KEY_LICHESS) || ''; }
export function setLichessToken(t) { if (t) set(KEY_LICHESS, t); else del(KEY_LICHESS); }

// Clé API YouTube Data v3 personnelle (restreinte au site par référent HTTP).
export function getYoutubeKey() { return get(KEY_YOUTUBE) || ''; }
export function setYoutubeKey(k) { if (k) set(KEY_YOUTUBE, k); else del(KEY_YOUTUBE); }
