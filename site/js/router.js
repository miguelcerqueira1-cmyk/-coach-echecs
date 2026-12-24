// Navigation entre les pages par l'ancre de l'URL (#/maison = Accueil de l'appli, #/moteur, #/repertoire, #/entrainement, #/parties,
// #/accueil, #/ouvertures) : pas de rechargement, l'état de la partie et du moteur est conservé.
const PAGES = ['maison', 'moteur', 'repertoire', 'entrainement', 'parties', 'ouvertures', 'progression', 'legal', 'defi', 'decouvrir', 'boutique', 'seul', 'regles', 'parcours', 'testeur', 'legendes', 'maitre', 'blitz'];

export function currentPage() {
  const p = location.hash.replace(/^#\/?/, '').split('/')[0];
  if (p === 'accueil') { history.replaceState(null, '', '#/maison'); return 'maison'; } // ancienne présentation → Accueil unique (2026-12)
  return PAGES.includes(p) ? p : 'maison'; // adresse sans page : l'écran Accueil de l'appli
}

// Animation douce à l'arrivée sur une page (2026-12-03, maquette https://claude.ai/artifact/HXzuLNeA6wPEDT2mU7wZYb).
export function animerEntree(el, cls = 'page-entre', ms = 450) {
  if (!el) return;
  el.classList.remove(cls);
  void el.offsetWidth; // relance l'animation
  el.classList.add(cls);
  clearTimeout(el._animT);
  el._animT = setTimeout(() => el.classList.remove(cls), ms);
}

export function initRouter({ onShow }) {
  let avant = null;
  const show = () => {
    const page = currentPage();
    if (avant && avant !== page) {
      animerEntree(document.getElementById(`page-${page}`));
      window.scrollTo(0, 0); // une nouvelle page s'ouvre en haut (sinon elle gardait le défilement de la précédente)
    }
    avant = page;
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
