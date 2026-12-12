// Pages publiques par ouverture (référencement) : du HTML statique, lisible sans JavaScript,
// généré à chaque build dans dist/ :
//   ouvertures/index.html, ouvertures/<slug>/index.html          (français)
//   en/openings/index.html, en/openings/<slug>/index.html        (anglais)
//   sitemap.xml, robots.txt
// Contenu : les 3 fiches gratuites de chaque répertoire EN ENTIER (ligne, plan, structure, cases,
// piège / punition vérifiés par Stockfish, vidéos confirmées) et les autres fiches par leur nom
// seulement (formule Pro, dans l'appli). Aucun chiffre ni texte nouveau : tout vient de
// data/repertoire.json (fiches vérifiées) et de meta.js.
// Ces pages ne sont PAS dans le service worker (sw.js les ignore) : l'appli reste index.html.
//
// node scripts/pages-publiques.mjs [dossier]   (par défaut dist/)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Chess } from '../site/vendor/chess.js';
import { REPERTOIRES, GROUPES, REPERTOIRES_EN, GROUPES_EN } from '../site/data/repertoires/meta.js';
import { sanFr } from '../site/js/analysis.js';
import { nomFr } from '../site/js/lesson-core.js';
import { DOSSIERS, slug } from './pages-publiques-core.mjs';

export { DOSSIERS, slug };

export const SITE_URL = 'https://blitzrefute.com/';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const T = {
  fr: {
    lang: 'fr', titreIndex: 'Les ouvertures d’échecs expliquées : plans, pièges et punitions',
    descIndex: 'Les ouvertures d’échecs de BlitzRefute : pour chacune, le plan, les cases importantes, les pièges et comment punir les erreurs, vérifiés par Stockfish.',
    accroche: (n) => `${n} fiches vérifiées par Stockfish (profondeur 18). Les 3 fiches gratuites sont ci-dessous en entier ; les autres sont dans l’appli.`,
    ligne: 'Ligne', plan: 'Plan', structure: 'Structure', cases: 'Cases importantes', echanger: 'À échanger', conserver: 'À garder',
    punition: 'Punir l’erreur adverse', piege: 'Le piège à éviter', verifie: 'Vérifié par Stockfish (profondeur 18).',
    diagPunition: (c) => `Après l’erreur ${c} ? — à toi de jouer pour la punir.`, diagPiege: (c) => `Après l’erreur ${c} ? — l’adversaire peut la punir.`, diagFin: 'Position à la fin de la ligne.',
    videos: 'Vidéo', autres: 'Les autres fiches de cette ouverture', pro: 'dans l’appli (formule Pro)',
    cta: 'Ouvrir BlitzRefute (gratuit)', ctaTexte: 'Apprends ces fiches en leçons, rejoue-les de mémoire et entraîne-toi à punir ces erreurs dans l’appli : gratuite, sans compte, sur téléphone et ordinateur.',
    toutes: 'Toutes les ouvertures', autreLangue: 'English', titre: (r) => `${r.titre} : plan, pièges et punitions`,
    desc: (r, noms) => `${r.titre} (${r.sousTitre.replace(/^Jouée? avec les (Blancs|Noirs) : /, '')}) : plan, pièges et punitions vérifiés par Stockfish. Fiches gratuites : ${noms}.`,
    camp: { w: 'Avec les Blancs', b: 'Avec les Noirs' }, app: '../../', fiches: 'fiches', pied: 'BlitzRefute est une application indépendante, ni affiliée ni approuvée par Lichess ou Chess.com. Moteur : Stockfish (GPLv3) · Pièces : « Celtic » de Maurizio Monge (MIT).',
  },
  en: {
    lang: 'en', titreIndex: 'Chess openings explained: plans, traps and punishments',
    descIndex: 'BlitzRefute’s chess openings: for each one, the plan, the key squares, the traps and how to punish mistakes, checked by Stockfish.',
    accroche: (n) => `${n} lines checked by Stockfish (depth 18). The 3 free lines are below in full; the others are in the app.`,
    ligne: 'Line', plan: 'Plan', structure: 'Structure', cases: 'Key squares', echanger: 'To trade', conserver: 'To keep',
    punition: 'Punish the opponent’s mistake', piege: 'The trap to avoid', verifie: 'Checked by Stockfish (depth 18).',
    diagPunition: (c) => `After the mistake ${c}? — your move to punish it.`, diagPiege: (c) => `After the mistake ${c}? — the opponent can punish it.`, diagFin: 'Position at the end of the line.',
    videos: 'Video', autres: 'The other lines of this opening', pro: 'in the app (Pro plan)',
    cta: 'Open BlitzRefute (free)', ctaTexte: 'Learn these lines as lessons, replay them from memory and train to punish these mistakes in the app: free, no account, on phone and computer.',
    toutes: 'All openings', autreLangue: 'Français', titre: (r) => `${r.titre}: plan, traps and punishments`,
    desc: (r, noms) => `${r.titre} (${r.sousTitre.replace(/^Played with (White|Black): /, '')}): plan, traps and punishments checked by Stockfish. Free lines: ${noms}.`,
    camp: { w: 'With White', b: 'With Black' }, app: '../../../', fiches: 'lines', pied: 'BlitzRefute is an independent app, neither affiliated with nor endorsed by Lichess or Chess.com. Engine: Stockfish (GPLv3) · Pieces: “Celtic” by Maurizio Monge (MIT).',
  },
};

// Répertoire dans une langue (titres anglais de meta.js).
const repL = (id, l) => (l === 'en' ? { ...REPERTOIRES[id], ...REPERTOIRES_EN[id] } : REPERTOIRES[id]);
const groupeL = (id, l) => (l === 'en' ? { ...GROUPES[id], ...GROUPES_EN[id] } : GROUPES[id]);
const ficheL = (e, l) => {
  if (l !== 'en' || !e.en) return e;
  const t = e.en;
  const out = { ...e };
  for (const k of ['famille', 'nom', 'plan', 'structure', 'cases', 'echanger', 'conserver']) if (t[k]) out[k] = t[k];
  if (e.punition && t.punition) out.punition = { ...e.punition, texte: t.punition };
  if (e.piege && t.piege) out.piege = { ...e.piege, texte: t.piege };
  return out;
};
export const urlPage = (id, l) => `${SITE_URL}${DOSSIERS[l]}/${slug(repL(id, l).titre)}/`;

// Coups numérotés (« 1. e4 e5 2. Cc3 ») ; `marque` : indice du coup fautif (suivi de « ? »).
function coups(san, l, marque = -1) {
  return san.map((m, i) => `${i % 2 === 0 ? `${i / 2 + 1}. ` : ''}${l === 'fr' ? sanFr(m) : m}${i === marque ? '?' : ''}`).join(' ');
}
const coupNumerote = (san, i, l) => `${Math.floor(i / 2) + 1}${i % 2 ? '…' : '.'}${l === 'fr' ? sanFr(san[i]) : san[i]}`;

// Diagramme statique (grille de 64 cases, pièces SVG du site), du point de vue du camp joué.
function diagramme(fen, couleur, base, legende) {
  const c = new Chess(fen);
  const lignes = c.board();
  const ordre = couleur === 'b' ? [...lignes].reverse().map((r) => [...r].reverse()) : lignes;
  const cases = ordre.flatMap((rang, ri) => rang.map((p, ci) => {
    const clair = (ri + ci) % 2 === 0;
    const img = p ? `<img src="${base}pieces/${p.color}${p.type.toUpperCase()}.svg" alt="">` : '';
    return `<span class="${clair ? 'c' : 'f'}">${img}</span>`;
  })).join('');
  return `<figure class="diag"><div class="plateau" role="img" aria-label="${esc(legende)}">${cases}</div><figcaption>${esc(legende)}</figcaption></figure>`;
}

function ficheHtml(e, rep, l, base) {
  const t = T[l];
  const f = ficheL(e, l);
  const bloc = (titre, txt) => (txt ? `<p><strong>${esc(titre)} :</strong> ${esc(txt)}</p>` : '');
  let tactique = '';
  let diag = '';
  const tac = f.punition ? ['punition', f.punition] : f.piege ? ['piege', f.piege] : null;
  if (tac) {
    const [genre, x] = tac;
    tactique = `<div class="tac ${genre}"><h4>${esc(t[genre])}</h4><p class="coups">${esc(coups(x.san, l, x.marked))}</p><p>${esc(x.texte)}</p><p class="ok">${esc(t.verifie)}</p></div>`;
    const c = new Chess();
    for (const m of x.san.slice(0, x.marked + 1)) c.move(m);
    const leg = (genre === 'punition' ? t.diagPunition : t.diagPiege)(coupNumerote(x.san, x.marked, l));
    diag = diagramme(c.fen(), rep.couleur, base, leg);
  } else if (f.fenFinale) {
    diag = diagramme(f.fenFinale, rep.couleur, base, t.diagFin);
  }
  const videos = (f.video?.liens || []).filter((v) => v.verifie && /^https:\/\/(www\.)?youtube\.com\/watch\?v=/.test(v.url));
  return `<article class="fiche" id="${esc(e.id)}">
  <h3>${esc(f.famille)} — ${esc(f.nom)}</h3>
  ${f.ecoNom ? `<p class="eco">${esc(f.eco)} · ${esc(l === 'fr' ? nomFr(f.ecoNom) : f.ecoNom)}</p>` : ''}
  <div class="corps">
    <div>
      <p class="coups"><strong>${esc(t.ligne)} :</strong> ${esc(coups(f.san, l))}</p>
      ${bloc(t.plan, f.plan)}${bloc(t.structure, f.structure)}${bloc(t.cases, f.cases)}${bloc(t.echanger, f.echanger)}${bloc(t.conserver, f.conserver)}
      ${tactique}
      ${videos.length ? `<p class="video"><strong>${esc(t.videos)} :</strong> ${videos.map((v) => `<a href="${esc(v.url)}" rel="noopener" target="_blank">${esc(v.titre || v.url)}</a>${v.chaine ? ` (${esc(v.chaine)})` : ''}`).join(' · ')}</p>` : ''}
    </div>
    ${diag}
  </div>
</article>`.replace(/<strong>([^<]+) :<\/strong>/g, (m, x) => (l === 'en' ? `<strong>${x}:</strong>` : m));
}

// Mêmes couleurs et polices que l'appli (vert forêt + crème, « Carnet tactique »), polices locales.
const polices = (base) => [['Fraunces', 'fraunces'], ['Instrument Sans', 'instrument-sans'], ['JetBrains Mono', 'jetbrains-mono']]
  .map(([nom, f]) => `@font-face{font-family:'${nom}';src:url(${base}fonts/${f}-latin-wght-normal.woff2) format('woff2');font-weight:100 900;font-display:swap}`).join('');
const STYLE = `:root{--bg:#F5F1E8;--surface:#FFFDF8;--surface2:#E3EADF;--text:#1F2A24;--muted:#5E6B63;--accent:#1B4332;--ombre:#0F2A1F;--best:#2D6A4F;--threat:#B3402F;--reply:#B5651D;--clair:#EFEBDD;--fonce:#7A9A6C}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:16px/1.6 'Instrument Sans',system-ui,sans-serif}
a{color:var(--accent);text-underline-offset:3px}main{max-width:1000px;margin:0 auto;padding:1rem 16px 3rem}
header.top{display:flex;justify-content:space-between;align-items:center;gap:.6rem;flex-wrap:wrap;padding:.8rem 16px;background:var(--accent)}
header.top a{text-decoration:none;font-weight:600;color:var(--bg)}.marque{font-family:Fraunces,Georgia,serif;font-size:1.25rem;font-weight:700!important}
h1,h2,h3{font-family:Fraunces,Georgia,serif;color:var(--accent)}
h1{font-size:clamp(1.6rem,6vw,2.4rem);line-height:1.15;margin:1rem 0 .5rem}h2{margin:2rem 0 .6rem}h3{margin:0 0 .3rem;font-size:1.2rem}h4{margin:0 0 .3rem}
.sous{color:var(--muted);margin:0 0 .6rem}.eco{color:var(--muted);font-size:.85rem;margin:0 0 .5rem}
.fiche{background:var(--surface);border-radius:4px 18px 18px 4px;border-left:4px solid var(--accent);padding:1rem;margin:1rem 0;box-shadow:0 2px 10px rgba(31,42,36,.06)}
.corps{display:grid;gap:1rem}@media(min-width:760px){.corps{grid-template-columns:1fr 300px}}
.coups{font-family:'JetBrains Mono',ui-monospace,monospace;font-size:.92rem;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}.coups strong{font-family:'Instrument Sans',system-ui,sans-serif;font-size:1rem}
.tac{border-left:3px solid var(--best);background:var(--surface2);border-radius:4px 12px 12px 4px;padding:.6rem .8rem;margin:.6rem 0}.tac.piege{border-left-color:var(--threat)}.tac p{margin:.3rem 0}.ok{color:var(--best);font-size:.9rem;font-weight:600}
.diag{margin:0}.plateau{display:grid;grid-template-columns:repeat(8,1fr);width:100%;max-width:300px;aspect-ratio:1;border-radius:6px;overflow:hidden}
.plateau span{display:block;aspect-ratio:1}.plateau .c{background:var(--clair)}.plateau .f{background:var(--fonce)}.plateau img{width:100%;height:100%;display:block}
figcaption{color:var(--muted);font-size:.85rem;margin-top:.3rem;max-width:300px}
.cta{background:var(--surface2);border-radius:18px;padding:1rem 1.1rem;margin:1.5rem 0}
.bouton{display:inline-block;background:var(--accent);color:var(--bg);font-weight:700;text-decoration:none;border-radius:14px;padding:.75rem 1.2rem;min-height:44px;box-shadow:0 4px 0 var(--ombre)}
ul.liste{padding-left:1.1rem}ul.liste li{margin:.25rem 0}.pro{color:var(--muted);font-size:.9rem}
.groupes{display:grid;gap:1rem;grid-template-columns:repeat(auto-fill,minmax(min(100%,260px),1fr))}.groupes h3{margin-top:.6rem}
footer{color:var(--muted);font-size:.8rem;max-width:1000px;margin:0 auto;padding:1rem 16px 2rem}`;

function page({ l, titre, desc, url, alternes, corps, base, lienAutre }) {
  const t = T[l];
  return `<!doctype html>
<html lang="${t.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titre)} | BlitzRefute</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(url)}">
${alternes.map(([hl, u]) => `<link rel="alternate" hreflang="${hl}" href="${esc(u)}">`).join('\n')}
<meta property="og:type" content="article"><meta property="og:title" content="${esc(titre)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${esc(url)}"><meta property="og:site_name" content="BlitzRefute">
<meta name="theme-color" content="#1B4332">
<link rel="icon" href="${base}icons/icon-192.png">
<style>${polices(base)}${STYLE}</style>
</head>
<body>
<header class="top"><a class="marque" href="${base}${l === 'en' ? '?lang=en' : ''}">BlitzRefute</a><a href="${esc(lienAutre)}" hreflang="${l === 'fr' ? 'en' : 'fr'}">${esc(t.autreLangue)}</a></header>
<main>
${corps}
</main>
<footer>${esc(t.pied)}</footer>
</body>
</html>
`;
}

const ctaHtml = (l) => `<section class="cta"><p>${esc(T[l].ctaTexte)}</p><p><a class="bouton" href="${T[l].app}${l === 'en' ? '?lang=en' : ''}#/maison">${esc(T[l].cta)} →</a></p></section>`;

function listeOuvertures(l, base, actuel) {
  return `<div class="groupes">${Object.keys(GROUPES).map((g) => `<div><h3>${esc(groupeL(g, l).titre)}</h3><ul class="liste">${Object.keys(REPERTOIRES).filter((id) => REPERTOIRES[id].groupe === g).map((id) => {
    const r = repL(id, l);
    return id === actuel ? `<li><strong>${esc(r.titre)}</strong></li>` : `<li><a href="${base}${DOSSIERS[l]}/${slug(r.titre)}/">${esc(r.titre)}</a></li>`;
  }).join('')}</ul></div>`).join('')}</div>`;
}

export function genererPages(dist) {
  const data = JSON.parse(readFileSync(join(dist, 'data/repertoire.json'), 'utf8'));
  const parRep = {};
  for (const e of data.entries) (parRep[e.rep] ||= []).push(e);
  const urls = [SITE_URL];
  const ecrire = (rel, html) => { mkdirSync(join(dist, rel), { recursive: true }); writeFileSync(join(dist, rel, 'index.html'), html); };
  for (const l of ['fr', 'en']) {
    const t = T[l];
    const autre = l === 'fr' ? 'en' : 'fr';
    // Index des ouvertures.
    const baseIdx = l === 'fr' ? '../' : '../../';
    const urlIdx = `${SITE_URL}${DOSSIERS[l]}/`;
    ecrire(DOSSIERS[l], page({
      l, titre: t.titreIndex, desc: t.descIndex, url: urlIdx, base: baseIdx, lienAutre: `${baseIdx}${DOSSIERS[autre]}/`,
      alternes: [[l, urlIdx], [autre, `${SITE_URL}${DOSSIERS[autre]}/`], ['x-default', `${SITE_URL}${DOSSIERS.fr}/`]],
      corps: `<h1>${esc(t.titreIndex)}</h1><p class="sous">${esc(t.descIndex)}</p>${listeOuvertures(l, baseIdx, null)}${ctaHtml(l).replace(t.app, baseIdx)}`,
    }));
    urls.push(urlIdx);
    for (const id of Object.keys(REPERTOIRES)) {
      const rep = repL(id, l);
      const fiches = parRep[id] || [];
      if (!fiches.length) continue;
      const base = t.app;
      const gratuites = rep.gratuites.map((g) => fiches.find((e) => e.id === g)).filter(Boolean);
      const autres = fiches.filter((e) => !rep.gratuites.includes(e.id));
      const nomsGratuits = gratuites.map((e) => ficheL(e, l).famille).join(', ');
      const url = urlPage(id, l);
      ecrire(`${DOSSIERS[l]}/${slug(rep.titre)}`, page({
        l, titre: t.titre(rep), desc: t.desc(rep, nomsGratuits), url, base, lienAutre: `${base}${DOSSIERS[autre]}/${slug(repL(id, autre).titre)}/`,
        alternes: [[l, url], [autre, urlPage(id, autre)], ['x-default', urlPage(id, 'fr')]],
        corps: `<p class="pro"><a href="../">${esc(t.toutes)}</a> › ${esc(groupeL(rep.groupe, l).titre)}</p>
<h1>${esc(t.titre(rep))}</h1>
<p class="sous">${esc(rep.sousTitre)}</p>
<p>${esc(t.accroche(fiches.length))}</p>
${gratuites.map((e) => ficheHtml(e, rep, l, base)).join('\n')}
${ctaHtml(l)}
${autres.length ? `<h2>${esc(t.autres)}</h2><ul class="liste">${autres.map((e) => { const f = ficheL(e, l); return `<li>${esc(f.famille)} — ${esc(f.nom)} <span class="pro">${esc(t.pro)}</span></li>`; }).join('')}</ul>` : ''}
<h2>${esc(t.toutes)}</h2>
${listeOuvertures(l, base, id)}`,
      }));
      urls.push(url);
    }
  }
  const lastmod = new Date().toISOString().slice(0, 10);
  writeFileSync(join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${esc(u)}</loc><lastmod>${lastmod}</lastmod></url>`).join('\n')}
</urlset>
`);
  writeFileSync(join(dist, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}sitemap.xml\n`);
  return urls;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const dist = process.argv[2] || join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
  console.log(`pages publiques : ${genererPages(dist).length} adresses (sitemap.xml)`);
}
