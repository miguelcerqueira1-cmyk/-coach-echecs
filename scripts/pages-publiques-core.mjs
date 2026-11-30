// Adresses des pages publiques par ouverture (générées par scripts/pages-publiques.mjs) :
// ouvertures/<slug>/ en français, en/openings/<slug>/ en anglais, slug tiré du titre du répertoire.
export const DOSSIERS = { fr: 'ouvertures', en: 'en/openings' };
export const slug = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’'](?=s\b)/gi, '').replace(/[’']/g, '-').toLowerCase()
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
export const cheminPage = (titre, l = 'fr') => `${DOSSIERS[l === 'en' ? 'en' : 'fr']}/${slug(titre)}/`;
