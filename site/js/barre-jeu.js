// Barre d'onglets du bas cachée pendant les leçons, exercices et parties (audit du 24 déc., décision
// de l'utilisateur) : sur téléphone, dès qu'un vrai échiquier jouable est affiché dans une page
// d'entraînement, <html class="en-jeu"> masque la barre (CSS). Les mini-échiquiers d'aperçu
// (<span class="board">, role="img") ne comptent pas. Le logo en haut ramène toujours à l'Accueil.
const PAGES = ['page-entrainement', 'page-regles', 'page-legendes', 'page-maitre', 'page-blitz', 'page-parcours', 'page-defi'];

export function enJeu(doc = document) {
  for (const id of PAGES) {
    const p = doc.getElementById(id);
    if (!p || p.classList.contains('hidden')) continue;
    for (const b of p.querySelectorAll('.board')) {
      if (b.tagName === 'SPAN' || b.getAttribute('role') === 'img') continue;
      // Un vrai échiquier de jeu est grand et visible (pas un aperçu, ni un reste masqué par un parent).
      const r = b.getBoundingClientRect();
      if (r.width >= 160 && r.height >= 160 && getComputedStyle(b).visibility !== 'hidden') return true;
    }
  }
  return false;
}

export function suivreBarreJeu(doc = document) {
  let prevu = false;
  const maj = () => { prevu = false; doc.documentElement.classList.toggle('en-jeu', enJeu(doc)); };
  const planifier = () => { if (!prevu) { prevu = true; requestAnimationFrame(maj); } };
  new MutationObserver(planifier).observe(doc.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden', 'open'] });
  addEventListener('hashchange', planifier);
  // iPhone (appli installée) : retour au premier plan, rotation, page restaurée → on revérifie.
  addEventListener('pageshow', planifier);
  addEventListener('resize', planifier);
  doc.addEventListener('visibilitychange', planifier);
  planifier();
}
