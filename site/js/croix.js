// Croix de fermeture (2026-12-03, maquette validée https://claude.ai/artifact/Dp19xwa7M9dvriTnzQCQmd) : une ✕ en
// haut à droite de chaque fenêtre (Aide, boutique, réglages, installation, partage…), y compris celles créées
// ou remplies plus tard. Elle ferme la fenêtre sans rien changer.
import { langue } from './i18n.js';

function ajouter(d) {
  if (!(d instanceof HTMLDialogElement) || d.querySelector(':scope > .dlg-x')) return;
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'dlg-x';
  b.dataset.dlgX = '';
  b.setAttribute('aria-label', langue() === 'en' ? 'Close window' : 'Fermer la fenêtre');
  b.textContent = '✕';
  b.addEventListener('click', () => d.close('close'));
  d.prepend(b);
}

export function croixFenetres(root = document) {
  root.querySelectorAll('dialog').forEach(ajouter);
  // Fenêtres ouvertes plus tard (ou dont le contenu est recréé) : croix remise à l'ouverture.
  new MutationObserver((muts) => {
    for (const m of muts) if (m.target instanceof HTMLDialogElement && m.target.open) ajouter(m.target);
  }).observe(root.body || root, { subtree: true, attributes: true, attributeFilter: ['open'] });
}
