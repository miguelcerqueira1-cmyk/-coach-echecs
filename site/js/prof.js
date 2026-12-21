// « Miguel », le petit prof (2026-12-15, dessin validé par l'utilisateur : maquette
// https://claude.ai/artifact/DKonSnfa9yGyVLef72JspM, style « En couleurs »). Un dessin SVG, jamais une photo.
// Il parle dans une bulle au-dessus de l'échiquier (leçon simple, problèmes) ; 3 expressions :
// content (à toi / bon coup), reflechit (indice), surpris (erreur).
import { langue } from './i18n.js';
import { voixDisponible } from './voix.js';
import { svgIcone } from './icones.js';

const L = (fr, en) => (langue() === 'en' ? en : fr);
export const NOM_PROF = 'Miguel';

const C = { peau: '#EDC8AB', ligne: '#3A2A22', chev: '#211915', barbe: '#1E1714', pull: '#ECE9E2', levre: '#C98B7A', ombre: '#D6A584' };

// Expressions (18 déc., maquette « Miguel plus vivant ») : content, reflechit (indice), surpris, et
// bravo (content + petit saut), fier (séries), decu (raté, jamais moqueur), concentre (calcul, pendule), clin (piège).
export const EXPRESSIONS = ['content', 'bravo', 'fier', 'reflechit', 'concentre', 'surpris', 'decu', 'clin', 'enerve', 'furieux'];
// enerve / furieux (21 déc.) : Miguel adversaire « redoutable » et « à fond » (miguel-core.js), sourcils en V.

// pull : couleur du pull (versions de Miguel adversaire).
export function profSvg(e = 'content', { pull = C.pull } = {}) {
  if (!EXPRESSIONS.includes(e)) e = 'content';
  const fache = e === 'enerve' || e === 'furieux';
  const visage = e === 'bravo' ? 'content' : fache ? 'concentre' : e;
  const sw = `stroke="${C.ligne}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"`;
  const y = visage === 'surpris' ? -5 : visage === 'fier' ? -4 : 0;
  const sourcils = fache
    ? (e === 'furieux' ? `<path d="M72 84 L95 95" ${sw} stroke-width="6"/><path d="M105 95 L128 84" ${sw} stroke-width="6"/>` : `<path d="M73 87 L94 93" ${sw} stroke-width="5"/><path d="M106 93 L127 87" ${sw} stroke-width="5"/>`)
    : e === 'bravo'
    ? `<path d="M72 88 Q83 79 94 85" ${sw} stroke-width="5" fill="none"/><path d="M106 85 Q117 79 128 88" ${sw} stroke-width="5" fill="none"/>`
    : {
    reflechit: `<path d="M73 86 L94 82" ${sw} stroke-width="5"/><path d="M106 89 L127 90" ${sw} stroke-width="5"/>`,
    concentre: `<path d="M73 91 L94 93" ${sw} stroke-width="5"/><path d="M106 93 L127 91" ${sw} stroke-width="5"/>`,
    decu: `<path d="M73 91 L94 85" ${sw} stroke-width="5"/><path d="M106 85 L127 91" ${sw} stroke-width="5"/>`,
    clin: `<path d="M73 90 L94 88" ${sw} stroke-width="5"/><path d="M106 85 L127 86" ${sw} stroke-width="5"/>`,
  }[visage] || `<path d="M73 ${90 + y} L94 ${88 + y}" ${sw} stroke-width="5"/><path d="M106 ${88 + y} L127 ${90 + y}" ${sw} stroke-width="5"/>`;
  const dx = visage === 'reflechit' ? 2.5 : 0;
  const dy = visage === 'reflechit' ? -1.5 : visage === 'decu' ? 1.5 : 0;
  const oeil = (cx) => `<path d="M${cx - 8} 102 Q${cx} 96 ${cx + 8} 102" ${sw} fill="none"/><circle cx="${cx + dx}" cy="${102.5 + dy}" r="2.8" fill="${C.ligne}"/>`;
  const ferme = (cx) => `<path d="M${cx - 8} 103 Q${cx} 96 ${cx + 8} 103" ${sw} fill="none" stroke-width="3"/>`;
  const yeux = {
    surpris: `<circle cx="84" cy="101" r="5" fill="#fff" ${sw}/><circle cx="116" cy="101" r="5" fill="#fff" ${sw}/><circle cx="84" cy="101" r="2.4" fill="${C.ligne}"/><circle cx="116" cy="101" r="2.4" fill="${C.ligne}"/>`,
    fier: `${ferme(84)}${ferme(116)}`,
    concentre: `<path d="M76 102 Q84 99 92 102 Q84 104.5 76 102Z" fill="${C.ligne}" ${sw}/><path d="M108 102 Q116 99 124 102 Q116 104.5 108 102Z" fill="${C.ligne}" ${sw}/>`,
    clin: `${oeil(84)}<path d="M108 102 Q116 107 124 102" ${sw} fill="none" stroke-width="3"/>`,
  }[visage] || `${oeil(84)}${oeil(116)}`;
  const bouche = e === 'furieux' ? `<path d="M89 150 Q100 143 111 150" ${sw} fill="none" stroke="#F0D6CB" stroke-width="2.2"/>`
    : e === 'enerve' ? `<path d="M91 148 L109 146" ${sw} fill="none" stroke="#F0D6CB"/>` : {
    surpris: `<ellipse cx="100" cy="148" rx="5" ry="6" fill="#7A3F35" ${sw}/>`,
    reflechit: `<path d="M90 147 Q100 148 111 144" ${sw} fill="none" stroke="#F0D6CB"/>`,
    concentre: `<path d="M92 147 L108 147" ${sw} fill="none" stroke="#F0D6CB"/>`,
    decu: `<path d="M90 149 Q100 143 110 149" ${sw} fill="none" stroke="#F0D6CB"/>`,
    clin: `<path d="M87 145 Q101 151 114 141" ${sw} fill="none" stroke="#F0D6CB"/>`,
    fier: `<path d="M84 142 Q100 138 116 142 Q100 160 84 142Z" fill="#7A3F35" stroke="${C.levre}"/><path d="M87 143 Q100 140 113 143 L112 146 Q100 144 88 146Z" fill="#fff"/>`,
  }[visage] || `<path d="M87 145 Q100 141 113 145 Q100 154 87 145Z" fill="${C.levre}" stroke="${C.levre}"/>`;
  const joues = visage === 'fier' ? `<ellipse cx="76" cy="115" rx="6" ry="3.5" fill="#E79C88" opacity=".55"/><ellipse cx="124" cy="115" rx="6" ry="3.5" fill="#E79C88" opacity=".55"/>` : '';
  const nom = {
    content: L('Miguel, content', 'Miguel, happy'), bravo: L('Miguel, content', 'Miguel, happy'), fier: L('Miguel, fier de toi', 'Miguel, proud of you'),
    reflechit: L('Miguel réfléchit', 'Miguel is thinking'), concentre: L('Miguel, concentré', 'Miguel, focused'), surpris: L('Miguel, surpris', 'Miguel, surprised'),
    decu: L('Miguel, un peu déçu', 'Miguel, a bit disappointed'), clin: L('Miguel fait un clin d’œil', 'Miguel winks'),
    enerve: L('Miguel, sourcils froncés', 'Miguel, frowning'), furieux: L('Miguel, à fond', 'Miguel, all out'),
  }[e];
  return `<svg class="prof-svg" viewBox="-6 -6 212 232" role="img" aria-label="${nom}" data-prof-expr="${e}">
    <path d="M28 226 C32 198 58 186 86 183 Q100 194 114 183 C142 186 168 198 172 226Z" fill="${pull}" ${sw}/>
    <path d="M84 184 Q100 198 116 184" fill="none" ${sw}/>
    <rect x="87" y="160" width="26" height="28" rx="6" fill="${C.peau}" ${sw}/>
    <g transform="translate(100 112) scale(1.08 0.88) translate(-100 -112)">
    <ellipse cx="62" cy="110" rx="7" ry="12" fill="${C.peau}" ${sw}/><ellipse cx="138" cy="110" rx="7" ry="12" fill="${C.peau}" ${sw}/>
    <path d="M63 92 C63 62 79 48 100 48 C121 48 137 62 137 92 L135 128 C133 152 118 170 100 172 C82 170 67 152 65 128Z" fill="${C.peau}" ${sw}/>
    <path d="M118 52 C132 60 138 74 138 92 L136 128 C134 150 120 168 104 172 C118 150 124 110 118 52Z" fill="${C.ombre}"/>
    <path d="M61 98 C55 72 60 48 73 38 L68 25 L83 31 L84 16 L97 27 L105 12 L113 27 L126 18 L125 33 L139 30 L135 45 C143 58 143 80 139 98 C136 84 133 71 127 63 C115 58 104 61 92 59 C80 59 71 65 65 76 C63 84 62 92 61 98Z" fill="${C.chev}" ${sw}/>
    <path d="M64 114 C64 142 71 166 84 175 C92 180 108 180 116 175 C129 166 136 142 136 114 C133 134 127 146 119 155 C112 153 106 154 100 154 C94 154 88 153 81 155 C73 146 67 134 64 114Z" fill="${C.barbe}" ${sw}/>
    <path d="M82 143 C87 132 95 132 100 135 C105 132 113 132 118 143 C112 138 106 139 100 140 C94 139 88 138 82 143Z" fill="${C.barbe}" ${sw}/>
    ${bouche}
    <path d="M100 98 L96 124 Q100 128 105 125" fill="none" ${sw}/>
    ${joues}${sourcils}<g class="prof-yeux">${yeux}</g>
    </g></svg>`;
}

const ANIM = { bravo: 'prof-saut', fier: 'prof-saut2', decu: 'prof-hoche' };

// Bloc « prof + bulle » ; le contenu de la bulle est fourni par l'appelant (garde ses propres data-*).
export function profHtml(contenu, e = 'content') {
  const voix = voixDisponible() ? `<button type="button" class="prof-voix" data-prof-voix aria-label="${langue() === 'en' ? `Listen to ${NOM_PROF}` : `Écouter ${NOM_PROF}`}">${svgIcone('son')}</button>` : '';
  return `<div class="prof" data-prof><span class="prof-tete${ANIM[e] ? ` ${ANIM[e]}` : ''}" data-prof-tete>${profSvg(e)}</span><div class="prof-bulle"><small class="prof-nom">${NOM_PROF}</small>${voix}${contenu}</div></div>`;
}

// Change l'expression (sans rien faire si elle est déjà la bonne) ; bravo / fier font un petit saut, decu baisse
// un peu la tête (animations discrètes, coupées si l'appareil demande moins d'animations : css).
export function profExpression(racine, e) {
  const t = racine?.querySelector('[data-prof-tete]');
  if (!t) return;
  // Même expression : on garde le dessin (pas de clignotement), mais bravo / fier refont leur petit saut.
  if (t.firstElementChild?.dataset.profExpr !== e) t.innerHTML = profSvg(e);
  else if (!ANIM[e] || e === 'decu') return;
  t.classList.remove(...Object.values(ANIM));
  if (ANIM[e]) { void t.offsetWidth; t.classList.add(ANIM[e]); }
}
