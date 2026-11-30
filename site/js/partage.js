// Partage d'un lien (défi) : feuille de partage du téléphone si elle existe, sinon copie dans le
// presse-papiers, sinon le lien est affiché pour une copie à la main. Rien n'est envoyé à un serveur.
import { langue } from './i18n.js';
import { lien as lienDefi } from './defi-core.js';
const L = (fr, en) => (langue() === 'en' ? en : fr);

export const lienDuDefi = (id, genre) => lienDefi({ origin: location.origin, pathname: location.pathname, id, genre, langue: langue() });

export function texteDuDefi(titreOuverture) {
  return L(`Un piège à punir (${titreOuverture}) : trouve le coup gagnant !`, `A trap to punish (${titreOuverture}): find the winning move!`);
}

// Retour : 'partage' | 'copie' | 'annule' | 'manuel'.
export async function partager({ titre, texte, url }) {
  if (navigator.share) {
    try { await navigator.share({ title: titre, text: texte, url }); return 'partage'; } catch (e) { if (e?.name === 'AbortError') return 'annule'; }
  }
  try { await navigator.clipboard.writeText(`${texte} ${url}`); return 'copie'; } catch { return 'manuel'; }
}

// Message à afficher après le partage (dans l'élément `el`), avec le lien en clair si besoin.
export function afficherResultat(el, etat, url) {
  if (!el) return;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  el.innerHTML = etat === 'copie' ? L('✔ Lien copié : colle-le dans un message.', '✔ Link copied: paste it into a message.')
    : etat === 'partage' ? L('✔ Partagé.', '✔ Shared.')
      : etat === 'annule' ? ''
        : `${L('Copie ce lien :', 'Copy this link:')} <input class="partage-lien" readonly value="${esc(url)}" onfocus="this.select()">`;
}
