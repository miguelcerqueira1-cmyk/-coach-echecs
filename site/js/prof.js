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

export function profSvg(e = 'content') {
  const sw = `stroke="${C.ligne}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"`;
  const y = e === 'surpris' ? -5 : 0;
  const sourcils = e === 'reflechit'
    ? `<path d="M73 86 L94 82" ${sw} stroke-width="5"/><path d="M106 89 L127 90" ${sw} stroke-width="5"/>`
    : `<path d="M73 ${90 + y} L94 ${88 + y}" ${sw} stroke-width="5"/><path d="M106 ${88 + y} L127 ${90 + y}" ${sw} stroke-width="5"/>`;
  const dx = e === 'reflechit' ? 2.5 : 0;
  const dy = e === 'reflechit' ? -1.5 : 0;
  const yeux = e === 'surpris'
    ? `<circle cx="84" cy="101" r="5" fill="#fff" ${sw}/><circle cx="116" cy="101" r="5" fill="#fff" ${sw}/><circle cx="84" cy="101" r="2.4" fill="${C.ligne}"/><circle cx="116" cy="101" r="2.4" fill="${C.ligne}"/>`
    : `<path d="M76 102 Q84 96 92 102" ${sw} fill="none"/><path d="M108 102 Q116 96 124 102" ${sw} fill="none"/><circle cx="${84 + dx}" cy="${102.5 + dy}" r="2.8" fill="${C.ligne}"/><circle cx="${116 + dx}" cy="${102.5 + dy}" r="2.8" fill="${C.ligne}"/>`;
  const bouche = e === 'surpris' ? `<ellipse cx="100" cy="148" rx="5" ry="6" fill="#7A3F35" ${sw}/>`
    : e === 'reflechit' ? `<path d="M90 147 Q100 148 111 144" ${sw} fill="none" stroke="#F0D6CB"/>`
      : `<path d="M87 145 Q100 141 113 145 Q100 154 87 145Z" fill="${C.levre}" stroke="${C.levre}"/>`;
  const nom = { content: L('Miguel, content', 'Miguel, happy'), reflechit: L('Miguel réfléchit', 'Miguel is thinking'), surpris: L('Miguel, surpris', 'Miguel, surprised') }[e];
  return `<svg class="prof-svg" viewBox="-6 -6 212 232" role="img" aria-label="${nom}" data-prof-expr="${e}">
    <path d="M28 226 C32 198 58 186 86 183 Q100 194 114 183 C142 186 168 198 172 226Z" fill="${C.pull}" ${sw}/>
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
    ${sourcils}${yeux}
    </g></svg>`;
}

// Bloc « prof + bulle » ; le contenu de la bulle est fourni par l'appelant (garde ses propres data-*).
export function profHtml(contenu, e = 'content') {
  const voix = voixDisponible() ? `<button type="button" class="prof-voix" data-prof-voix aria-label="${langue() === 'en' ? `Listen to ${NOM_PROF}` : `Écouter ${NOM_PROF}`}">${svgIcone('son')}</button>` : '';
  return `<div class="prof" data-prof><span class="prof-tete" data-prof-tete>${profSvg(e)}</span><div class="prof-bulle"><small class="prof-nom">${NOM_PROF}</small>${voix}${contenu}</div></div>`;
}

// Change l'expression (sans rien faire si elle est déjà la bonne).
export function profExpression(racine, e) {
  const t = racine?.querySelector('[data-prof-tete]');
  if (t && t.firstElementChild?.dataset.profExpr !== e) t.innerHTML = profSvg(e);
}
