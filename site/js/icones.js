// Icônes au trait (SVG locales, dessinées pour BlitzRefute) à la place des émojis de l'interface.
// Les textes du site gardent leurs émojis (traductions, tests, partage) ; à l'affichage, chaque émoji
// connu est remplacé par une icône qui prend la couleur du texte. L'émoji reste dans le DOM, masqué
// visuellement (lecteurs d'écran, recherche dans la page, textContent inchangé).
// Pas d'icône dans <option>, <textarea>, <input>, <title>, ni sous [data-no-ico].

const P = {
  maison: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  liste: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  profil: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  reglages: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  cible: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  alerte: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
  chrono: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/>',
  livre: '<path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H20v15H5.5A1.5 1.5 0 0 0 4 19.5z"/><path d="M4 19.5A1.5 1.5 0 0 0 5.5 21H20v-3"/>',
  livres: '<path d="M4 3h4v18H4zM10 3h4v18h-4z"/><path d="m16 4.5 3.7-1 2.6 16.4-3.7 1z"/>',
  eclair: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  ampoule: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1.1 1.3 1.1 2.2h5c0-.9.5-1.7 1.1-2.2A6 6 0 0 0 12 3z"/>',
  pion: '<circle cx="12" cy="6.5" r="2.5"/><path d="M10 9.5c0 2-1 3.5-2 4.5h8c-1-1-2-2.5-2-4.5M7 20h10l-1-6H8z"/>',
  cavalier: '<path d="M6 21h12M8.5 21c-.3-2.6.7-4.6 3-6.5l-3.2.7-1.8 1.3L5 14.2c.5-2.6 2.2-4.8 4.5-6.2L10 4.5l1.6 1.8C15.5 6.3 18 9.6 18 14v7"/><path d="M11 9.5h.01"/>',
  roi: '<path d="M12 2v4M10 4h4M7 20h10M8 20l-1-7c2-1.5 3-2.5 5-5 2 2.5 3 3.5 5 5l-1 7"/>',
  dame: '<path d="M7 20h10M8 20 5 9l4 3 3-6 3 6 4-3-3 11"/><circle cx="5" cy="8" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="19" cy="8" r="1"/>',
  presse: '<rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3"/>',
  graphique: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  courbe: '<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  jouer: '<path d="M7 4.5v15l12-7.5z"/>',
  retour: '<path d="M17 4.5v15L5 12z"/>',
  calendrier: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  cadenas: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  installer: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M12 7v7M9 11l3 3 3-3M11 18h2"/>',
  telephone: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
  coche: '<circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.6 2.5L16 9.5"/>',
  croix: '<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6M15 9l-6 6"/>',
  puzzle: '<path d="M4 8h3a2 2 0 1 1 4 0h3v3a2 2 0 1 1 0 4v3h-3a2 2 0 1 0-4 0H4v-3a2 2 0 1 0 0-4z"/>',
  trophee: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M9 17h6v4H9z"/>',
  medaille: '<circle cx="12" cy="15" r="6"/><path d="M8.5 10 6 3h4l2 5M15.5 10 18 3h-4l-2 5"/>',
  ordi: '<rect x="5" y="5" width="14" height="14" rx="2"/><rect x="9" y="9" width="6" height="6" rx="1"/><path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/>',
  etoile: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2-5.5-2.9-5.5 2.9 1-6.2L3 9.6l6.2-.9z"/>',
  flamme: '<path d="M12 3c.5 3 4 4.6 4 9a4 4 0 0 1-8 0c0-2 1-3.2 2-4 .2 1.4.9 2.2 2 2.5C11.6 8 11 5.5 12 3z"/>',
  fiole: '<path d="M9 3h6M10 3v6L4.5 18.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.5L14 9V3M7 15h10"/>',
  pousse: '<path d="M12 21v-9M12 12c0-4 2.5-6.5 7-6.5 0 4.5-2.5 6.5-7 6.5zM12 15c0-3-2-5-6-5 0 3.5 2 5 6 5z"/>',
  recommencer: '<path d="M3 12a9 9 0 0 1 15.5-6.2L21 8M21 3v5h-5M21 12a9 9 0 0 1-15.5 6.2L3 16M3 21v-5h5"/>',
  pause: '<path d="M9 5v14M15 5v14"/>',
  video: '<rect x="3" y="5" width="13" height="14" rx="2"/><path d="m16 10 5-3v10l-5-3"/>',
  avance: '<path d="m4 6 7 6-7 6zM13 6l7 6-7 6z"/>',
  debut: '<path d="M6 5v14M19 5 9 12l10 7z"/>',
  fin: '<path d="M18 5v14M5 5l10 7-10 7z"/>',
  precedent: '<path d="m15 6-6 6 6 6"/>',
  suivant: '<path d="m9 6 6 6-6 6"/>',
  poignee: '<path d="m11 17 2 2a1.4 1.4 0 0 0 2-2M14 14l2.5 2.5a1.4 1.4 0 0 0 2-2l-3.8-3.8a3 3 0 0 0-4.2 0l-.9.9a1.4 1.4 0 0 1-2-2l2.8-2.8a5 5 0 0 1 6.1-.8l.5.3a3 3 0 0 0 2.1.4L21 6M21 3v8l-2 2M3 3v8l6.5 6.5a1.4 1.4 0 0 0 2-2M3 4h8"/>',
  telecharger: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.5 3.8 5.5 3.8 9S14.5 18.5 12 21c-2.5-2.5-3.8-5.5-3.8-9S9.5 5.5 12 3z"/>',
  cerveau: '<path d="M12 5a3 3 0 0 0-5.8-1A3 3 0 0 0 4 8.5a3 3 0 0 0 0 5A3 3 0 0 0 6.5 18 3 3 0 0 0 12 19zM12 5a3 3 0 0 1 5.8-1A3 3 0 0 1 20 8.5a3 3 0 0 1 0 5 3 3 0 0 1-2.5 4.5A3 3 0 0 1 12 19"/>',
  aide: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>',
  corbeille: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
  cloche: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0"/>',
  loupe: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  disquette: '<path d="M5 3h11l3 3v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M7 3v5h8V3M7 21v-7h10v7"/>',
  main: '<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V11M11 10V4.5a1.5 1.5 0 0 1 3 0V11M14 10.5V6a1.5 1.5 0 0 1 3 0v7a8 8 0 0 1-8 8 6 6 0 0 1-5-3l-1.7-3.3a1.5 1.5 0 0 1 2.6-1.5L8 15"/>',
  fleche: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  actualiser: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6"/>',
  crayon: '<path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4"/>',
  pouce: '<path d="M7 11v10H4V11zM7 11l4-8a2 2 0 0 1 2.5 2.5L12.5 9H19a2 2 0 0 1 2 2.3l-1.3 7.5A2 2 0 0 1 17.7 21H7"/>',
  etiquette: '<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z"/><path d="M7.5 7.5h.01"/>',
  epees: '<path d="M14.5 17.5 3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2M9.5 6.5 21 3v3l-3.5 3.5M5 14l4 4M7 17l-3 3M3 19l2 2"/>',
  cadeau: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9M12 8v13M12 8S10.5 3 8 3a2.5 2.5 0 0 0 0 5zM12 8s1.5-5 4-5a2.5 2.5 0 0 1 0 5z"/>',
  drapeau: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  bogue: '<rect x="8" y="7" width="8" height="13" rx="4"/><path d="M9 7a3 3 0 0 1 6 0M12 11v9M4 13h4M16 13h4M5 8l3 2M19 8l-3 2M5 19l3-2M19 19l-3-2"/>',
  son: '<path d="M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>',
  vibreur: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M3 9v6M21 9v6"/>',
  cle: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="m10.7 12.3 9.3-9.3M16 7l3 3M14 9l2 2"/>',
  point: '<circle cx="12" cy="12" r="6" fill="currentColor"/>',
  fichier: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
  lien: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
  fete: '<path d="M4 20 9 7l8 8zM14 4v2M19 9h2M17 6l2-2M15 10l4-1"/>',
  oeil: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  bouclier: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/>',
  mur: '<rect x="3" y="5" width="18" height="14" rx="1"/><path d="M3 9.7h18M3 14.3h18M9 5v4.7M15 5v4.7M6 9.7v4.6M12 9.7v4.6M18 9.7v4.6M9 14.3V19M15 14.3V19"/>',
  fourchette: '<path d="M12 21v-9M7 3v5a5 5 0 0 0 10 0V3M12 3v6"/>',
  epingle: '<path d="M9 3h6M10 3v5l-3 4h10l-3-4V3M12 12v9"/>',
  brochette: '<path d="M3 21 21 3"/><circle cx="8" cy="16" r="2.2"/><circle cx="12" cy="12" r="2.2"/><circle cx="16" cy="8" r="2.2"/>',
  coeur: '<path d="M12 20.5s-7.5-4.4-7.5-10.1A4.3 4.3 0 0 1 12 7.7a4.3 4.3 0 0 1 7.5 2.7c0 5.7-7.5 10.1-7.5 10.1z" fill="currentColor"/>',
  coeurVide: '<path d="M12 20.5s-7.5-4.4-7.5-10.1A4.3 4.3 0 0 1 12 7.7a4.3 4.3 0 0 1 7.5 2.7c0 5.7-7.5 10.1-7.5 10.1z"/>',
  nouveau: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
  piege: '<path d="M3 18h18M5 18V9h14v9M8 9V6M16 9V6M12 9v9"/>',
  partager: '<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.2 10.8 7.6-4.4M8.2 13.2l7.6 4.4"/>',
};

// Émoji → icône. Les symboles typographiques (→ ✔ ✘ ★ ↺…) restent du texte.
export const EMOJIS = {
  '⚙': 'reglages', '🎯': 'cible', '⚠': 'alerte', '⏱': 'chrono', '⏳': 'chrono', '📖': 'livre', '📚': 'livres',
  '⚡': 'eclair', '💡': 'ampoule', '♟': 'pion', '♙': 'pion', '♞': 'cavalier', '♘': 'cavalier', '♚': 'roi', '♔': 'roi',
  '♛': 'dame', '♕': 'dame', '📋': 'presse', '📊': 'graphique', '📈': 'courbe', '🎮': 'jouer', '▶': 'jouer', '◀': 'retour',
  '📅': 'calendrier', '🗓': 'calendrier', '🔒': 'cadenas', '📲': 'installer', '📱': 'telephone', '✅': 'coche',
  '❌': 'croix', '🧩': 'puzzle', '🏆': 'trophee', '🏅': 'medaille', '🎖': 'medaille', '🤖': 'ordi', '⭐': 'etoile', '🌟': 'etoile',
  '🔥': 'flamme', '🌋': 'flamme', '🧪': 'fiole', '🌱': 'pousse', '🔄': 'recommencer', '🔁': 'recommencer',
  '⏸': 'pause', '🎬': 'video', '📺': 'video', '⏩': 'avance', '⏮': 'debut', '⏭': 'fin', '🤝': 'poignee',
  '📥': 'telecharger', '🌐': 'globe', '🧠': 'cerveau', '❓': 'aide', '🤷': 'aide', '🤔': 'aide', 'ℹ': 'info',
  '🗑': 'corbeille', '🔔': 'cloche', '🔍': 'loupe', '🔎': 'loupe', '💾': 'disquette', '👋': 'main', '🙋': 'main', '👤': 'profil',
  '👉': 'fleche', '📝': 'crayon', '✏': 'crayon', '👏': 'pouce', '👍': 'pouce', '📛': 'etiquette', '🏷': 'etiquette',
  '⚔': 'epees', '🎁': 'cadeau', '🏳': 'drapeau', '🏁': 'drapeau', '🐞': 'bogue', '🔊': 'son', '📳': 'vibreur',
  '🔑': 'cle', '🔴': 'point', '📒': 'fichier', '📄': 'fichier', '📤': 'partager', '🔗': 'lien', '🎉': 'fete',
  '✨': 'nouveau', '👁': 'oeil', '🛡': 'bouclier', '🧱': 'mur', '🍴': 'fourchette', '📌': 'epingle', '🍢': 'brochette',
  '❤': 'coeur', '🤍': 'coeurVide', '🆕': 'nouveau', '🪤': 'piege',
};

export function svgIcone(nom, cls = 'ico-svg') {
  const p = P[nom];
  return p ? `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${p}</svg>` : '';
}

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const RE = new RegExp(`(${Object.keys(EMOJIS).sort((a, b) => b.length - a.length).map(esc).join('|')})️?`, 'u');
// Le Fou en notation française (« Fxg4 », « 4.Fg5 ») : la lettre F devient une petite figurine de fou, pour ne
// pas la confondre avec le pion de la colonne f (« fxg4 »). La lettre reste dans le texte (masquée), comme les émojis.
const FOU = /(?<![\p{L}\p{N}_-])F(?=[a-h1-8]?x?[a-h][1-8](?![\p{L}\p{N}]))/u;
const FIG_FOU = '<svg class="fig-svg" viewBox="5.6 1.8 12.8 20.8" aria-hidden="true" focusable="false"><circle cx="12" cy="3.6" r="1.6"/><path fill-rule="evenodd" d="M12 5.6c-2.9 2.2-4.6 4.9-4.6 7.4 0 2.1 1.6 3.5 4.6 3.5s4.6-1.4 4.6-3.5c0-2.5-1.7-5.2-4.6-7.4zm2.2 3.1-3.1 3.6.9.8 3.1-3.6z"/><rect x="8.2" y="17.3" width="7.6" height="1.9" rx=".8"/><rect x="5.8" y="20" width="12.4" height="2.4" rx="1"/></svg>';
const RE_G = new RegExp(`${RE.source}|${FOU.source}`, 'gu');
const aTraiter = (v) => RE.test(v) || FOU.test(v);
const EXCLUS = 'script,style,textarea,option,select,title,svg,.ico,.fig,[data-no-ico]';

export const aIcone = (s) => RE.test(s);

function iconiserTexte(n) {
  const v = n.nodeValue;
  if (!v || !aTraiter(v)) return;
  const parent = n.parentElement;
  if (!parent || parent.closest(EXCLUS)) return;
  const frag = document.createDocumentFragment();
  let dernier = 0;
  for (const m of v.matchAll(RE_G)) {
    if (m.index > dernier) frag.append(v.slice(dernier, m.index));
    const span = document.createElement('span');
    if (m[1]) {
      span.className = 'ico';
      span.dataset.ico = EMOJIS[m[1]];
      span.innerHTML = svgIcone(EMOJIS[m[1]]);
    } else {
      span.className = 'fig';
      span.innerHTML = FIG_FOU;
    }
    const t = document.createElement('span');
    t.className = 'ico-t';
    t.textContent = m[0];
    span.append(t);
    frag.append(span);
    dernier = m.index + m[0].length;
  }
  if (dernier < v.length) frag.append(v.slice(dernier));
  n.replaceWith(frag);
}

export function iconiser(root) {
  if (!root) return;
  if (root.nodeType === 3) { if (root.isConnected) iconiserTexte(root); return; }
  if (root.nodeType !== 1 || !root.isConnected || root.closest(EXCLUS)) return;
  if (!aTraiter(root.textContent)) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const textes = [];
  let n;
  while ((n = w.nextNode())) if (aTraiter(n.nodeValue)) textes.push(n);
  textes.forEach(iconiserTexte);
}

// À appeler APRÈS initLangue : la traduction (anglais) voit d'abord le texte complet avec l'émoji.
export function initIcones(root = document.body) {
  iconiser(root);
  new MutationObserver((muts) => {
    for (const m of muts) {
      if (m.type === 'characterData') iconiser(m.target);
      else m.addedNodes.forEach(iconiser);
    }
  }).observe(root, { childList: true, subtree: true, characterData: true });
}
