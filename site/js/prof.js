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

// Amis en personnages (22 déc., maquette validée https://claude.ai/artifact/MJExFQf3dE8VdiRuMnZApy) : même visage de
// base, cheveux / barbe / accessoires propres à chacun (perso = id de amis-core.js).
const PERSOS = {
  dimitry: {
    pull: '#8C6B5D', bouche: '#8A4E42', nom: 'Dimitry',
    chev: `<circle cx="100" cy="30" r="15" fill="#3A2A20" stroke="#3A2A22" stroke-width="1.6"/><path d="M92 20 C96 16 104 16 108 20" fill="none" stroke="#5A4535" stroke-width="1.6" stroke-linecap="round"/>`,
    oreilles: [59, 141].map((x) => `<rect x="${x - 6.2}" y="110.8" width="12.4" height="12.4" rx="1.5" fill="#3A2A22"/><rect x="${x - 5.2}" y="111.8" width="10.4" height="10.4" rx="1" fill="#D4AF55"/><rect x="${x - 2.8}" y="114.2" width="5.6" height="5.6" rx=".6" fill="#fff" stroke="#9C7A2E" stroke-width=".8"/>`).join(''),
    tete: `<path d="M62 98 C56 70 70 46 100 44 C130 46 144 70 138 98 C135 84 131 72 124 64 C114 60 106 60 100 60 C92 60 84 61 76 64 C69 72 65 84 62 98Z" fill="#3A2A20" stroke="#3A2A22" stroke-width="1.6" stroke-linejoin="round"/><path d="M88 43 Q100 48 112 43" fill="none" stroke="#7A5C40" stroke-width="3" stroke-linecap="round"/><path d="M66 74 C63 70 62 66 64 62" fill="none" stroke="#3A2A20" stroke-width="1.4" stroke-linecap="round"/><path d="M134 72 C137 68 138 64 136 60" fill="none" stroke="#3A2A20" stroke-width="1.4" stroke-linecap="round"/>`,
    barbe: `<path d="M65.2 124 C66.5 150 82 170 100 172 C118 170 133.5 150 134.8 124 C133 140 127 152 116 158 C110 157 105 158 100 158 C95 158 90 157 84 158 C73 152 67 140 65.2 124Z" fill="#6B5444" fill-opacity=".85"/><path d="M87 141 C91 137 96 137 100 139 C104 137 109 137 113 141 C108 140 104 140.5 100 140.5 C96 140.5 92 140 87 141Z" fill="#6B5444"/>`,
    devant: `<g fill="none" stroke="#A8A29A" stroke-width="1.6"><rect x="72" y="93" width="24" height="18" rx="8" fill="#fff" fill-opacity=".18"/><rect x="104" y="93" width="24" height="18" rx="8" fill="#fff" fill-opacity=".18"/><path d="M96 99 Q100 96 104 99"/><path d="M72 98 L64 96"/><path d="M128 98 L136 96"/></g>`,
  },
};
PERSOS.vincent = {
  pull: '#24252A', bouche: '#8A4E42', nom: 'Vincent', sourcils: 6.5,
  col: `<path d="M86 186 Q100 197 114 186" fill="none" stroke="#3E4047" stroke-width="3" stroke-linecap="round"/>`,
  tete: `<path d="M62 102 C57 78 62 56 78 46 C92 38 116 38 130 46 C141 54 143 78 138 102 C136 88 133 78 128 72 C120 68 110 67 100 68 C90 68 80 69 72 74 C67 82 64 92 62 102Z" fill="#2A201B" stroke="#3A2A22" stroke-width="1.6" stroke-linejoin="round"/><path d="M68 64 C70 40 96 28 122 33 C137 36 145 46 142 58 C134 50 122 47 108 49 C94 51 80 56 68 64Z" fill="#2A201B" stroke="#3A2A22" stroke-width="1.6" stroke-linejoin="round"/><path d="M84 44 C98 36 118 36 132 44" fill="none" stroke="#4A3A30" stroke-width="1.4" stroke-linecap="round"/><path d="M80 52 C96 44 116 42 134 48" fill="none" stroke="#4A3A30" stroke-width="1.2" stroke-linecap="round"/>`,
  barbe: `<path d="M65.2 120 C66.5 150 82 170 100 172 C118 170 133.5 150 134.8 120 C133 140 127 152 116 158 C110 157 105 158 100 158 C95 158 90 157 84 158 C73 152 67 140 65.2 120Z" fill="#3A2E28" fill-opacity=".38"/><path d="M84 142 C89 136 95 136 100 138 C105 136 111 136 116 142 L117 147 C112 141 106 140.5 100 141 C94 140.5 88 141 83 147Z" fill="#3A2E28" fill-opacity=".7"/><path d="M94 155 Q100 152 106 155 Q107 163 100 168 Q93 163 94 155Z" fill="#3A2E28" fill-opacity=".6"/>`,
  nez: `<path d="M101 96 C102 106 106 114 109 120 C111 124 110 128 106 129 L100 130 L94 129 C90 128 89 124 91 120 C93 116 96 110 97 100 Z" fill="#DDAE8C" fill-opacity=".55"/><path d="M101 96 C102 106 106 114 109 121" fill="none" stroke="#3A2A22" stroke-width="1.5" stroke-linecap="round"/><path d="M91 123 C88 128 92 132 96 130 Q100 133 104 130 C108 132 112 128 109 123" fill="none" stroke="#3A2A22" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="96.5" cy="128.3" rx="1.8" ry="1" fill="#5A3A2E"/><ellipse cx="103.5" cy="128.3" rx="1.8" ry="1" fill="#5A3A2E"/><ellipse cx="102" cy="121" rx="2.4" ry="1.6" fill="#F6DCC6" opacity=".8"/>`,
};
export const persoExiste = (id) => !!PERSOS[id];

// pull : couleur du pull (versions de Miguel adversaire) ; perso : un ami (PERSOS) à la place de Miguel.
export function profSvg(e = 'content', { pull, perso = null } = {}) {
  const P = PERSOS[perso] || null;
  pull = pull || P?.pull || C.pull;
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
  const clair = P ? P.bouche : '#F0D6CB';
  const bouche = (e === 'furieux' ? `<path d="M89 150 Q100 143 111 150" ${sw} fill="none" stroke="#F0D6CB" stroke-width="2.2"/>`
    : e === 'enerve' ? `<path d="M91 148 L109 146" ${sw} fill="none" stroke="#F0D6CB"/>` : {
    surpris: `<ellipse cx="100" cy="148" rx="5" ry="6" fill="#7A3F35" ${sw}/>`,
    reflechit: `<path d="M90 147 Q100 148 111 144" ${sw} fill="none" stroke="#F0D6CB"/>`,
    concentre: `<path d="M92 147 L108 147" ${sw} fill="none" stroke="#F0D6CB"/>`,
    decu: `<path d="M90 149 Q100 143 110 149" ${sw} fill="none" stroke="#F0D6CB"/>`,
    clin: `<path d="M87 145 Q101 151 114 141" ${sw} fill="none" stroke="#F0D6CB"/>`,
    fier: `<path d="M84 142 Q100 138 116 142 Q100 160 84 142Z" fill="#7A3F35" stroke="${C.levre}"/><path d="M87 143 Q100 140 113 143 L112 146 Q100 144 88 146Z" fill="#fff"/>`,
  }[visage] || `<path d="M87 145 Q100 141 113 145 Q100 154 87 145Z" fill="${C.levre}" stroke="${C.levre}"/>`).replaceAll('#F0D6CB', clair);
  const joues = visage === 'fier' ? `<ellipse cx="76" cy="115" rx="6" ry="3.5" fill="#E79C88" opacity=".55"/><ellipse cx="124" cy="115" rx="6" ry="3.5" fill="#E79C88" opacity=".55"/>` : '';
  const nom = {
    content: L('Miguel, content', 'Miguel, happy'), bravo: L('Miguel, content', 'Miguel, happy'), fier: L('Miguel, fier de toi', 'Miguel, proud of you'),
    reflechit: L('Miguel réfléchit', 'Miguel is thinking'), concentre: L('Miguel, concentré', 'Miguel, focused'), surpris: L('Miguel, surpris', 'Miguel, surprised'),
    decu: L('Miguel, un peu déçu', 'Miguel, a bit disappointed'), clin: L('Miguel fait un clin d’œil', 'Miguel winks'),
    enerve: L('Miguel, sourcils froncés', 'Miguel, frowning'), furieux: L('Miguel, à fond', 'Miguel, all out'),
  }[e];
  const label = P ? `${P.nom}` : nom;
  const top = P ? '-10' : '-6';
  return `<svg class="prof-svg" viewBox="-6 ${top} 212 ${P ? 236 : 232}" role="img" aria-label="${label}" data-prof-expr="${e}"${P ? ` data-perso="${perso}"` : ''}>
    <path d="M28 226 C32 198 58 186 86 183 Q100 194 114 183 C142 186 168 198 172 226Z" fill="${pull}" ${sw}/>
    <path d="M84 184 Q100 198 116 184" fill="none" ${sw}/>${P?.col || ''}
    <rect x="87" y="160" width="26" height="28" rx="6" fill="${C.peau}" ${sw}/>
    <g transform="translate(100 112) scale(1.08 0.88) translate(-100 -112)">
    ${P?.chev || ''}
    <ellipse cx="62" cy="110" rx="7" ry="12" fill="${C.peau}" ${sw}/><ellipse cx="138" cy="110" rx="7" ry="12" fill="${C.peau}" ${sw}/>
    ${P?.oreilles || ''}
    <path d="M63 92 C63 62 79 48 100 48 C121 48 137 62 137 92 L135 128 C133 152 118 170 100 172 C82 170 67 152 65 128Z" fill="${C.peau}" ${sw}/>
    <path d="M118 52 C132 60 138 74 138 92 L136 128 C134 150 120 168 104 172 C118 150 124 110 118 52Z" fill="${C.ombre}"/>
    ${P ? `${P.tete}${P.barbe}` : `<path d="M61 98 C55 72 60 48 73 38 L68 25 L83 31 L84 16 L97 27 L105 12 L113 27 L126 18 L125 33 L139 30 L135 45 C143 58 143 80 139 98 C136 84 133 71 127 63 C115 58 104 61 92 59 C80 59 71 65 65 76 C63 84 62 92 61 98Z" fill="${C.chev}" ${sw}/><path d="M64 114 C64 142 71 166 84 175 C92 180 108 180 116 175 C129 166 136 142 136 114 C133 134 127 146 119 155 C112 153 106 154 100 154 C94 154 88 153 81 155 C73 146 67 134 64 114Z" fill="${C.barbe}" ${sw}/><path d="M82 143 C87 132 95 132 100 135 C105 132 113 132 118 143 C112 138 106 139 100 140 C94 139 88 138 82 143Z" fill="${C.barbe}" ${sw}/>`}
    ${bouche}
    ${P?.nez || `<path d="M100 98 L96 124 Q100 128 105 125" fill="none" ${sw}/>`}
    ${joues}${P?.sourcils ? sourcils.replace(/stroke-width="5"/g, `stroke-width="${P.sourcils}"`) : sourcils}<g class="prof-yeux">${yeux}</g>${P?.devant || ''}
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
