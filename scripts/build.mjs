// Assemble le site publié dans dist/ (copie de site/ + config.json).
// COACH_API_URL : adresse du Worker Cloudflare (fournie par le workflow de déploiement).
import { cpSync, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { genererPages, DOSSIERS } from './pages-publiques.mjs';
import { separer } from './pro-content.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
for (const f of ['vendor/chess.js', 'engine/stockfish.js', 'engine/stockfish.wasm', 'engine/manifest.json']) {
  if (!existsSync(join(root, 'site', f))) throw new Error(`site/${f} manquant : lancez « npm ci » (qui exécute scripts/vendor.mjs).`);
}
rmSync(dist, { recursive: true, force: true });
cpSync(join(root, 'site'), dist, { recursive: true });
const config = {
  apiUrl: process.env.COACH_API_URL || '',
  // Lien de paiement « Passer Pro » (ex. lien de paiement Stripe) ; vide = « paiement bientôt ».
  paymentUrl: process.env.PAYMENT_URL || '',
  // Adresse de support (Aide → contact, « Signaler un problème ») ; vide = message à copier.
  supportEmail: process.env.SUPPORT_EMAIL || 'blitzrefute@gmail.com',
  // Statistiques de visite anonymes (Cloudflare Web Analytics, sans cookies) : jeton public du
  // compte Cloudflare de l'utilisateur, compté seulement sur ce nom d'hôte (site publié).
  analyticsToken: process.env.ANALYTICS_TOKEN ?? '8cf6de5a2d1147faa7c7fab3c21876fb',
  analyticsHost: process.env.ANALYTICS_HOST ?? 'blitzrefute.com',
  build: process.env.GITHUB_SHA ? process.env.GITHUB_SHA.slice(0, 7) : 'local',
  builtAt: new Date().toISOString(),
};
writeFileSync(join(dist, 'config.json'), JSON.stringify(config, null, 2) + '\n');
// Informations légales de l'éditeur (variables du dépôt LEGAL_EDITEUR, LEGAL_SIRET, LEGAL_ADRESSE,
// LEGAL_MEDIATEUR, saisies par l'utilisateur dans GitHub, jamais écrites dans le dépôt) : remplacent
// les champs vides de data/legal.js dans le site publié. SIRET vide = pages légales « provisoires ».
{
  const fichier = join(dist, 'data/legal.js');
  let legal = readFileSync(fichier, 'utf8');
  for (const [champ, cle] of [['editeur', 'LEGAL_EDITEUR'], ['siret', 'LEGAL_SIRET'], ['adresse', 'LEGAL_ADRESSE'], ['mediateur', 'LEGAL_MEDIATEUR']]) {
    const val = (process.env[cle] || '').trim();
    if (val) legal = legal.replace(new RegExp(`(\\n\\s*${champ}: )''`), (_, debut) => debut + JSON.stringify(val));
  }
  writeFileSync(fichier, legal);
}
// Verrou Pro : le site publié ne contient que les fiches gratuites complètes et un aperçu des autres
// (scripts/pro-content.mjs) ; le contenu Pro est servi par le Worker contre une licence. Les sources
// des fiches (data/repertoires/<id>.js, en/, data/repertoire.js) ne sont pas publiées (meta.js reste).
// FULL_CONTENT=1 : répertoire complet (tests e2e).
if (process.env.FULL_CONTENT !== '1') {
  const complet = JSON.parse(readFileSync(join(dist, 'data/repertoire.json'), 'utf8'));
  const { publicData, proData } = separer(complet);
  writeFileSync(join(dist, 'data/repertoire.json'), JSON.stringify(publicData));
  rmSync(join(dist, 'data/repertoire.js'), { force: true });
  rmSync(join(dist, 'data/repertoires/en'), { recursive: true, force: true });
  for (const f of readdirSync(join(dist, 'data/repertoires'))) if (f !== 'meta.js') rmSync(join(dist, 'data/repertoires', f), { force: true });
  console.log(`build: verrou Pro, ${Object.keys(proData.fiches).length} fiches réservées (version ${proData.version})`);
}

// Pages publiques par ouverture (référencement) + sitemap.xml + robots.txt, sur https://blitzrefute.com
// (rebranchées le 2026-12-12 après le déménagement ; PAGES_PUBLIQUES=0 pour les couper).
if (process.env.PAGES_PUBLIQUES !== '0') {
  const pagesPubliques = genererPages(dist);
  console.log(`build: ${pagesPubliques.length} pages publiques (sitemap.xml)`);
}

// Service worker : liste des fichiers de l'application à garder hors connexion, et version
// du cache = identifiant de build + empreinte du contenu (une modification locale suffit aussi
// à déclencher la mise à jour). Exclus : le WASM de Stockfish (engine.js le met lui-même en
// cache), les gros jeux Élite (relus en ligne, mis en cache à l'usage), la source du répertoire,
// et fc-creations/ (redirection vers le site FC Créations, qui a son propre dépôt).
// Chargement plus rapide (audit du 24 déc.) : sans bundler, le navigateur découvre les modules ES un
// étage à la fois (main.js → ses imports → leurs imports…), soit une dizaine d'allers-retours réseau
// avant le premier affichage. On liste donc tous les modules importés au démarrage dans des
// <link rel="modulepreload"> : ils sont demandés tous ensemble, dès la lecture de la page.
{
  const vus = new Set();
  const visiter = (rel) => {
    if (vus.has(rel)) return;
    const p = join(dist, rel);
    if (!existsSync(p)) return;
    vus.add(rel);
    const src = readFileSync(p, 'utf8');
    for (const m of src.matchAll(/^\s*(?:import|export)\s+(?:[^;'"]*?\sfrom\s+)?['"](\.{1,2}\/[^'"]+)['"]/gm)) {
      visiter(join(dirname(rel), m[1]).split(sep).join('/'));
    }
  };
  visiter('js/main.js');
  const liens = [...vus].filter((f) => f !== 'js/main.js').sort().map((f) => `  <link rel="modulepreload" href="${f}">`).join('\n');
  const idx = join(dist, 'index.html');
  const html = readFileSync(idx, 'utf8');
  if (!html.includes('</head>')) throw new Error('index.html : </head> introuvable.');
  writeFileSync(idx, html.replace('</head>', `${liens}\n</head>`));
  console.log(`build: ${vus.size - 1} modules préchargés (modulepreload)`);
}
const NOT_PRECACHED = new Set(['sw.js', 'config.json', '.nojekyll', 'engine/stockfish.wasm', 'engine/COPYING.txt',
  'data/elite.json', 'data/joueurs.json', 'data/repertoire.js', 'sitemap.xml', 'robots.txt',
  // Moments en 3D : chargés à la première utilisation (puis gardés en cache par sw.js), pas au premier lancement.
  'vendor/three.module.js', 'vendor/three-LICENSE.txt', 'data/pieces-3d.json']);
const publique = (f) => Object.values(DOSSIERS).some((d) => f.startsWith(`${d}/`));
const files = (function walk(d) {
  return readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
})(dist).map((f) => relative(dist, f).split(sep).join('/')).filter((f) => !NOT_PRECACHED.has(f) && !f.startsWith('fc-creations/') && !publique(f)).sort();
const hash = createHash('sha256');
for (const f of files) hash.update(f).update(readFileSync(join(dist, f)));
const swVersion = `${config.build}-${hash.digest('hex').slice(0, 10)}`;
const precache = ['config.json', ...files]; // index.html = clé des navigations (sw.js)
const swPath = join(dist, 'sw.js');
const sw = readFileSync(swPath, 'utf8');
if (!sw.includes("'__BUILD_ID__'") || !sw.includes('[/*__PRECACHE__*/]')) throw new Error('site/sw.js : marqueurs __BUILD_ID__/__PRECACHE__ introuvables.');
writeFileSync(swPath, sw.replace("'__BUILD_ID__'", JSON.stringify(swVersion))
  .replace('[/*__PRECACHE__*/]', '[\n  ' + precache.map((f) => JSON.stringify(f)).join(',\n  ') + ',\n]'));
const kb = files.reduce((n, f) => n + readFileSync(join(dist, f)).length, 0) / 1024;
console.log(`build: sw.js ${swVersion}, ${precache.length} fichiers pré-cachés (${Math.round(kb)} Ko)`);
// GitHub Pages : pas de traitement Jekyll (fichiers servis tels quels).
writeFileSync(join(dist, '.nojekyll'), '');
console.log('build: dist/ prêt', config);
