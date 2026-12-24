// Bouton « Ajouter à ma routine » (même bouton partout) et lancement d'un ajout depuis l'Accueil.
import { lire, ecrire, ajouterEtEnregistrer, estAjoute, marquerFait, MAX_AJOUTS } from './ajouts-core.js';
import { demanderEntrainement } from './demande-entrainement.js';
import { jour } from './routine-core.js';
import { svgIcone } from './icones.js';
import { langue } from './i18n.js';

const L = (fr, en) => (langue() === 'en' ? en : fr);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const txt = (p) => (Array.isArray(p) ? (langue() === 'en' ? p[1] : p[0]) : String(p ?? ''));

// HTML du bouton ; items[k] = l'ajout correspondant (branché par brancherAjouts).
export function boutonAjoutHtml(k, item, label) {
  const deja = estAjoute(lire(), item.cle);
  return `<button type="button" class="ajout-routine${deja ? ' fait' : ''}" data-ajout-routine="${esc(k)}" ${deja ? 'disabled' : ''}>${deja ? `✓ ${L('Ajouté à ton plan du jour', 'Added to your daily plan')}` : `${svgIcone('plus')}${esc(label)}`}</button>`;
}

export function brancherAjouts(racine, items) {
  racine?.querySelectorAll('[data-ajout-routine]').forEach((b) => b.addEventListener('click', () => {
    const item = items[b.dataset.ajoutRoutine];
    if (!item) return;
    const r = ajouterEtEnregistrer(item, { des: item.des });
    let msg;
    const demainTxt = item.des && item.des > jour();
    if (r.plein) msg = L(`Ton plan du jour a déjà ${MAX_AJOUTS} ajouts : fais-en un d’abord (Accueil).`, `Your daily plan already has ${MAX_AJOUTS} additions: do one first (Home).`);
    else {
      b.classList.add('fait');
      b.disabled = true;
      b.textContent = `✓ ${L('Ajouté à ton plan du jour', 'Added to your daily plan')}`;
      msg = demainTxt ? L('C’est noté : ça revient demain dans ton plan du jour.', 'Done: it comes back tomorrow in your daily plan.') : L('C’est noté : c’est dans ton plan du jour (Accueil, « Ajouté par toi »).', 'Done: it’s in your daily plan (Home, “Added by you”).');
    }
    if (b.nextElementSibling?.matches?.('[data-ajout-msg]')) b.nextElementSibling.remove();
    b.insertAdjacentHTML('afterend', `<span class="ajout-msg small" data-ajout-msg role="status">${esc(msg)}</span>`);
  }));
}

// Accueil : lancer un ajout (il est coché aujourd'hui).
export function lancerAjout(item, { ouvrirLigne } = {}) {
  ecrire(marquerFait(lire(), item.cle));
  if (item.type === 'trou') { ouvrirLigne?.(item); return; }
  if (item.type === 'fiche') demanderEntrainement({ type: 'fiche', id: item.id });
  else if (item.type === 'reelle') demanderEntrainement({ type: 'reelle', gameId: item.gameId });
  else if (item.type === 'theme') demanderEntrainement({ type: 'theme', id: item.theme, n: item.n || 5 });
}
