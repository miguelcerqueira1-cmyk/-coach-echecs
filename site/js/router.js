// Navigation entre les pages par l'ancre de l'URL (#/maison = Accueil de l'appli, #/moteur, #/repertoire, #/entrainement, #/parties,
// #/accueil, #/ouvertures) : pas de rechargement, l'état de la partie et du moteur est conservé.
const PAGES = ['maison', 'moteur', 'repertoire', 'entrainement', 'parties', 'ouvertures', 'progression', 'legal', 'defi', 'decouvrir'];

export function currentPage() {
  const p = location.hash.replace(/^#\/?/, '').split('/')[0];
  if (p === 'accueil') { history.replaceState(null, '', '#/maison'); return 'maison'; } // ancienne présentation → Accueil unique (2026-12)
  return PAGES.includes(p) ? p : 'maison'; // adresse sans page : l'écran Accueil de l'appli
}

export function initRouter({ onShow }) {
  const show = () => {
    const page = currentPage();
    for (const p of PAGES) {
      document.getElementById(`page-${p}`).classList.toggle('hidden', p !== page);
      document.querySelector(`.tabs [data-page="${p}"]`)?.setAttribute('aria-current', p === page ? 'page' : 'false');
    }
    document.body.dataset.page = page; // CSS : éléments propres à une page (ex. état du moteur masqué sur l'accueil)
    onShow(page);
  };
  window.addEventListener('hashchange', show);
  show();
}
