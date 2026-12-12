// Verrou Pro : séparation du répertoire entre le site public et le contenu Pro, servi par le Worker
// (GET /v1/pro-content) seulement contre un jeton de licence valide (worker/src/licences.js).
//
//   node scripts/pro-content.mjs   → écrit worker/src/pro-content.json (GÉNÉRÉ, non versionné)
//   scripts/build.mjs              → dist/data/repertoire.json public (sauf FULL_CONTENT=1)
//
// Fiches gratuites : complètes. Fiches Pro : on garde ce qui sert à reconnaître les coups (ligne,
// coups, code ECO, noms, fréquences) et on retire tout le contenu rédigé ou vérifié : plan, structure,
// cases, échanges, pièges et punitions (lignes, textes, vérifications), vidéos, textes anglais.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { FICHES_GRATUITES } from '../site/data/repertoires/meta.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
export const PRO_CONTENT_PATH = join(root, 'worker/src/pro-content.json');
export const CHAMPS_PRO = ['plan', 'structure', 'punition', 'piege', 'cases', 'echanger', 'conserver', 'video', 'verification', 'suite', 'en'];

export function apercu(e) {
  const a = { ...e, pro: true, aPunition: !!e.punition, aPiege: !!e.piege, aVideo: !!e.video };
  for (const k of CHAMPS_PRO) delete a[k];
  if (e.en) a.en = { famille: e.en.famille, nom: e.en.nom };
  return a;
}

// data : site/data/repertoire.json complet → { publicData, proData }.
export function separer(data, gratuites = FICHES_GRATUITES) {
  const libres = new Set(gratuites);
  const pro = {};
  for (const e of data.entries) {
    if (libres.has(e.id)) continue;
    pro[e.id] = Object.fromEntries(CHAMPS_PRO.filter((k) => e[k] !== undefined).map((k) => [k, e[k]]));
  }
  const version = createHash('sha256').update(JSON.stringify(pro)).digest('hex').slice(0, 12);
  const publicData = { ...data, entries: data.entries.map((e) => (libres.has(e.id) ? e : apercu(e))), proVersion: version };
  return { publicData, proData: { version, fiches: pro } };
}

export { fusionner } from '../site/js/repertoire-data.js';

export function ecrireContenuPro(data, path = PRO_CONTENT_PATH) {
  const { proData } = separer(data);
  writeFileSync(path, JSON.stringify(proData));
  return Object.keys(proData.fiches).length;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const data = JSON.parse(readFileSync(join(root, 'site/data/repertoire.json'), 'utf8'));
  console.log(`contenu Pro : ${ecrireContenuPro(data)} fiches → worker/src/pro-content.json`);
}
