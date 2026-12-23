// Chargement partagé du répertoire (toutes les pages qui lisent data/repertoire.json).
// Site publié : fiches gratuites complètes + aperçu des fiches Pro (`pro: true` : coups, noms, ECO,
// sans plan, pièges, punitions ni vidéos ; scripts/pro-content.mjs). Avec une licence, le contenu
// Pro est demandé au serveur (GET /v1/pro-content) puis fusionné ; une copie (Cache API) sert hors
// connexion et tant que la version ne change pas. Sans `proVersion` (FULL_CONTENT=1, tests), le
// fichier est déjà complet.
import { jetonValide, licenceApi } from './licence.js';
import { retenirFiches } from './titre-mots-core.js';

const CACHE = 'coach-echecs-pro';

// Aperçu + contenu Pro → fiche complète (même règle que scripts/pro-content.mjs).
export function fusionner(data, proData) {
  if (!proData?.fiches) return data;
  return { ...data, entries: data.entries.map((e) => {
    const c = e.pro && proData.fiches[e.id];
    if (!c) return e;
    const f = { ...e, ...c };
    delete f.pro; delete f.aPunition; delete f.aPiege; delete f.aVideo;
    return f;
  }) };
}

async function copieLocale(version) {
  try { const r = await (await caches.open(CACHE)).match(`./pro-content-${version}.json`); return r ? r.json() : null; } catch { return null; }
}

async function garderCopie(version, texte) {
  try {
    const c = await caches.open(CACHE);
    for (const k of await c.keys()) await c.delete(k); // une seule version gardée
    await c.put(`./pro-content-${version}.json`, new Response(texte, { headers: { 'content-type': 'application/json' } }));
  } catch { /* pas de Cache API (navigation privée) */ }
}

// Pourquoi le contenu Pro n'a pas été reçu (affiché dans la boutique) : null si tout va bien.
export let problemePro = null;

async function contenuPro(version) {
  problemePro = null;
  const deja = await copieLocale(version);
  if (deja) return deja;
  const jeton = await jetonValide();
  const api = await licenceApi();
  if (!api) { problemePro = 'serveur'; return null; }
  if (!jeton) { problemePro = 'licence'; return null; }
  try {
    const r = await fetch(`${api}/v1/pro-content`, { headers: { authorization: `Licence ${jeton}` }, cache: 'no-store' });
    if (!r.ok) { problemePro = `erreur ${r.status}`; return null; }
    const texte = await r.text();
    const d = JSON.parse(texte);
    if (d.version === version) await garderCopie(version, texte);
    return d;
  } catch { problemePro = 'reseau'; return null; }
}

// Fiches encore à l'état d'aperçu (contenu Pro non chargé) : jamais ouvertes, même en Pro (pro.js).
export const fichesApercu = new Set();

let memo = null;
let memoCle = '';

// Répertoire complet si une licence est active (ou copie locale), sinon public. Mémorisé par état de licence.
export function chargerRepertoire() {
  let cle = '';
  try { cle = localStorage.getItem('coach-echecs:licence') ? 'licence' : ''; } catch { /* rien */ }
  if (memo && memoCle === cle) return memo;
  memoCle = cle;
  memo = (async () => {
    const brut = await (await fetch('./data/repertoire.json', { cache: 'no-cache' })).json();
    const data = brut.proVersion && cle ? fusionner(brut, await contenuPro(brut.proVersion)) : brut;
    fichesApercu.clear();
    for (const e of data.entries) if (e.pro) fichesApercu.add(e.id);
    retenirFiches(data.entries);
    return data;
  })();
  memo.catch(() => { memo = null; });
  return memo;
}

// Après un achat / une activation : le prochain chargement redemande le contenu Pro.
globalThis.window?.addEventListener('pro-change', () => { memo = null; });
