// Titres des leçons en mots pour les joueurs de moins de 800 (audit par niveau du 23 déc., maquette
// https://claude.ai/artifact/GA3eHmeW3E4dijFYUiWKc4) : « 2…Dxd5 3.Cc3 Da5 » → « Défense scandinave : la dame noire
// va en a5 ». Rien d'inventé : le nom vient de la fiche ou du répertoire, chaque coup est seulement écrit en mots.
// - titre avec des mots : chaque coup écrit en mots (« le fou en f5 ») ; parenthèses faites seulement de coups retirées ;
// - titre fait seulement de coups : nom de l'ouverture + dernier coup en mots, avec la couleur ; si deux leçons du même
//   répertoire ont alors le même titre, on ajoute le coup d'avant (« …, puis … »), puis un numéro en dernier recours.
// Les coups restent visibles une fois la leçon ouverte. Logique pure (node:test).
import { localiserFiche } from './donnees-langue.js';
import { langue } from './i18n.js';
import { enMots } from './notation-core.js';
import { lire, politique } from './prefs-core.js';

const LETTRES = {
  fr: { R: 'K', D: 'Q', T: 'R', F: 'B', C: 'N' },
  en: { K: 'K', Q: 'Q', R: 'R', B: 'B', N: 'N' },
};
const re = (lang) => new RegExp(`(\\d+\\s*(?:\\.{3}|…|\\.)|…)?\\s*(O-O-O|O-O|[${Object.keys(LETTRES[lang]).join('')}]?[a-h]?[1-8]?x?[a-h][1-8](?:=[${Object.keys(LETTRES[lang]).join('')}])?[+#]?)(?![a-z0-9])`, 'g');
const enAnglais = (san, lang) => san.replace(new RegExp(`^[${Object.keys(LETTRES[lang]).join('')}]`), (x) => LETTRES[lang][x]).replace(/=([A-Z])/, (m, x) => `=${LETTRES[lang][x] || x}`);
const MOTS = {
  fr: { ' en ': ' en ', prend: 'prend en', puis: ', puis ', blancs: 'des Blancs', noirs: 'des Noirs', sep: ' : ', grand: 'le grand roque', petit: 'le petit roque' },
  en: { ' en ': ' on ', prend: 'takes on', puis: ', then ', blancs: 'by White', noirs: 'by Black', sep: ': ', grand: 'queenside castling', petit: 'kingside castling' },
};
const NOM_COURT = {
  fr: { K: 'le roi', Q: 'la dame', R: 'la tour', B: 'le fou', N: 'le cavalier', P: 'le pion' },
  en: { K: 'the king', Q: 'the queen', R: 'the rook', B: 'the bishop', N: 'the knight', P: 'the pawn' },
};
const contientCoup = (s) => /[a-h][1-8]/.test(s);
const lettres = (s, lang) => s.replace(re(lang), ' ').replace(/[^A-Za-zÀ-ÿ ]/g, ' ').split(/\s+/).filter((w) => w.length >= 3);

// Coups sûrs d'un titre (avec numéro ou « … », ou collés au coup précédent), avec la couleur qui les joue.
function coups(nom, lang) {
  const out = [];
  let fin = -1;
  let coul = null;
  for (const m of nom.matchAll(re(lang))) {
    let c = null;
    if (m[1]) c = /…|\.\.\./.test(m[1]) ? 'n' : 'b';
    else if (coul && /^\s*$/.test(nom.slice(fin, m.index))) c = coul === 'b' ? 'n' : 'b';
    fin = m.index + m[0].length;
    coul = c;
    if (c) out.push({ san: m[2], c });
  }
  return out;
}

// « la dame noire va en a5 » / « the black queen goes to a5 »
function coupColore({ san, c }, lang) {
  const w = enMots(enAnglais(san, lang), lang);
  const M = MOTS[lang];
  if (/roque|castling/.test(w)) return `${w} ${c === 'b' ? M.blancs : M.noirs}`;
  if (lang === 'en') return w.replace(/^the /, `the ${c === 'b' ? 'white' : 'black'} `);
  return w.replace(/^(le|la) (\S+)/, (m, art, p) => `${art} ${p} ${c === 'b' ? (art === 'la' ? 'blanche' : 'blanc') : art === 'la' ? 'noire' : 'noir'}`);
}

// Chaque coup d'un texte écrit en mots courts (« le fou en f5 ») ; « en g3 » déjà écrit en mots reste tel quel.
function coupsEnMots(txt, lang) {
  const M = MOTS[lang];
  const N = NOM_COURT[lang];
  const out = txt.replace(re(lang), (m, pre, san, off, str) => {
    if (/\b(en|on|to)\s*$/.test(str.slice(0, off))) return m;
    if (/^O-O-O/.test(san)) return ` ${M.grand}`;
    if (/^O-O/.test(san)) return ` ${M.petit}`;
    const en = enAnglais(san, lang);
    const p = N[/^[KQRBN]/.test(en) ? en[0] : 'P'];
    return ` ${p} ${en.includes('x') ? M.prend : M[' en '].trim()} ${en.match(/[a-h][1-8]/g).pop()}`;
  });
  return out.replace(new RegExp(`(${M[' en '].trim()} [a-h][1-8])\\s*-\\s*`, 'g'), `$1 ${lang === 'en' ? 'and' : 'et'} `)
    .replace(/\s*[?!]+/g, '').replace(/\(\s+/g, '(').replace(/\s+([,)])/g, '$1').replace(/\s+/g, ' ')
    .replace(/\b(the|le|la|les) (the|le|la|les) /gi, '$2 ').trim(); // « Against the …e6 » → pas de « the the »
}

// Titre en mots d'une fiche, sans tenir compte des doublons. n = nombre de coups décrits (titres faits de coups).
export function titreEnMots(e, { titreRep = '', lang = langue() === 'en' ? 'en' : 'fr', n = 1 } = {}) {
  const nom = String(e?.nom || '');
  if (!contientCoup(nom)) return nom;
  const sansPar = nom.replace(/\s*\(([^)]*)\)/g, (m, x) => (lettres(x, lang).length ? m : ''));
  const hors = sansPar.replace(/\([^)]*\)/g, '');
  if (lettres(hors, lang).length) return coupsEnMots(sansPar, lang).replace(/^./, (c) => c.toUpperCase());
  const cs = coups(hors, lang);
  if (!cs.length) return nom;
  const base = String(titreRep).replace(/\s*\([^)]*[0-9][^)]*\)/, '');
  const etiquette = (sansPar.match(/\(([^)]*)\)/) || [])[1];
  const suite = cs.slice(-n).map((x) => coupColore(x, lang)).join(MOTS[lang].puis);
  const t = `${base ? `${base}${MOTS[lang].sep}` : ''}${suite}${etiquette ? ` (${coupsEnMots(etiquette, lang)})` : ''}`;
  return t.charAt(0).toUpperCase() + t.slice(1);
}

// Titres de toutes les fiches d'un répertoire, doublons départagés par le coup d'avant (puis un numéro).
export function titresRepertoire(fiches, opts = {}) {
  const res = new Map();
  const groupes = new Map();
  for (const e of fiches) {
    const t = titreEnMots(e, opts);
    res.set(e.id, t);
    groupes.set(t, [...(groupes.get(t) || []), e]);
  }
  for (const [t, liste] of groupes) {
    if (liste.length < 2) continue;
    const plus = new Map(liste.map((e) => [e.id, titreEnMots(e, { ...opts, n: 2 })]));
    const vus = new Map();
    for (const e of liste) {
      let x = plus.get(e.id);
      if (x === t || [...plus.values()].filter((y) => y === x).length > 1) {
        const k = (vus.get(x) || 0) + 1;
        vus.set(x, k);
        x = `${x} (${k})`;
      }
      res.set(e.id, x);
    }
  }
  return res;
}

// Titre affiché : en mots seulement pour un joueur de moins de 800 (prefs-core), sinon le nom de la fiche.
// Les fiches du répertoire sont retenues au chargement (repertoire-data.js) pour départager les doublons.
let toutes = [];
const memo = new Map();
export function retenirFiches(entries) { toutes = entries || []; memo.clear(); }
export function titreAffiche(e, { titreRep = '', p = lire() } = {}) {
  if (!e || !politique(p).titresEnMots) return e?.nom || '';
  const lang = langue() === 'en' ? 'en' : 'fr';
  const cle = `${lang}|${e.rep}|${titreRep}`;
  if (!memo.has(cle)) {
    // Anglais : les fiches retenues sont en français (repertoire.json) → noms anglais d'abord (sinon « C the pawn on c3 »).
    const fiches = toutes.filter((x) => x.rep === e.rep).map((x) => localiserFiche(x, lang));
    memo.set(cle, titresRepertoire(fiches.some((x) => x.id === e.id) ? fiches : [...fiches, localiserFiche(e, lang)], { titreRep, lang }));
  }
  return memo.get(cle).get(e.id) || titreEnMots(localiserFiche(e, lang), { titreRep, lang });
}

// Petit texte (famille « Contre 1…d5 ») : coups écrits en mots sous 800 (« Contre le pion en d5 »).
export function texteAffiche(txt, p = lire()) {
  if (!txt || !politique(p).titresEnMots || !contientCoup(txt)) return txt || '';
  const lang = langue() === 'en' ? 'en' : 'fr';
  return coupsEnMots(txt, lang).replace(/^./, (c) => c.toUpperCase());
}
