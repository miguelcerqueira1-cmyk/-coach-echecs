// Essai Pro de 7 jours : bouton « Essayer 7 jours gratuits » (boutique, fenêtre Pro), pastille et rappel
// sur l'Accueil, écran bilan une seule fois à la fin (maquette https://claude.ai/artifact/7vVdK6k9hBg2ZGphg7M7he).
// Logique pure : essai-core.js ; droit à l'essai : serveur (licence.js → POST /v1/licence/essai).
import { CLE_ESSAI, etatEssai, depart, bilanEssai } from './essai-core.js';
import { demarrerEssai, finirEssaiSiBesoin, essaiEnCours, lireLicence } from './licence.js';
import { loadProgress } from './progress.js';
import { KEY as CLE_PROBLEMES } from './problemes-core.js';
import { profHtml } from './prof.js';
import { langue } from './i18n.js';
import { FICHES_GRATUITES } from '../data/repertoires/meta.js';

const L = (fr, en) => (langue() === 'en' ? en : fr);
const lire = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const lireEssai = () => lire(CLE_ESSAI);
export const etat = () => etatEssai(lireEssai());
// L'essai peut être proposé : jamais utilisé sur cet appareil et pas de licence achetée.
export const essaiPossible = () => etat().statut === 'jamais' && !lireLicence();

export function boutonEssaiHtml(cls = 'primary pro-cta') {
  if (!essaiPossible()) return '';
  return `<button type="button" class="${cls} essai-btn" data-essai>${L('Essayer 7 jours gratuits', 'Try 7 days free')}<small>${L('Sans carte bancaire · rien à résilier', 'No card needed · nothing to cancel')}</small></button>`;
}

export function bilanActuel() {
  return bilanEssai(lireEssai(), { progression: loadProgress(), problemes: lire(CLE_PROBLEMES) || {}, gratuite: (id) => FICHES_GRATUITES.includes(id) });
}

const pl = (n, un, plus) => (n === 1 || (langue() !== 'en' && n === 0) ? un : plus);
function phraseBilan(b) {
  const bouts = [];
  if (b.variantes) bouts.push(L(`appris <b>${b.variantes} ${pl(b.variantes, 'variante Pro', 'variantes Pro')}</b>`, `learned <b>${b.variantes} Pro ${pl(b.variantes, 'line', 'lines')}</b>`));
  if (b.problemes) bouts.push(L(`réussi <b>${b.problemes} ${pl(b.problemes, 'problème', 'problèmes')}</b>`, `solved <b>${b.problemes} ${pl(b.problemes, 'puzzle', 'puzzles')}</b>`));
  if (b.corrections) bouts.push(L(`corrigé <b>${b.corrections} ${pl(b.corrections, 'erreur', 'erreurs')}</b> de tes parties`, `fixed <b>${b.corrections} ${pl(b.corrections, 'mistake', 'mistakes')}</b> from your games`));
  if (!bouts.length) return '';
  return bouts.length === 1 ? bouts[0] : `${bouts.slice(0, -1).join(', ')} ${L('et', 'and')} ${bouts.at(-1)}`;
}

// Accueil : pastille pendant l'essai ; les 2 derniers jours, Miguel rappelle ce qui a été fait avec Pro.
export function accueilEssaiHtml() {
  if (!essaiEnCours()) return '';
  const { jours } = etat();
  const pastille = `<a class="m-essai" href="#/boutique" data-m-essai>${L(`Pro · essai, encore ${jours} ${jours > 1 ? 'jours' : 'jour'}`, `Pro · trial, ${jours} ${jours > 1 ? 'days' : 'day'} left`)}</a>`;
  if (jours > 2) return pastille;
  const fait = phraseBilan(bilanActuel());
  const texte = L(`Plus que ${jours} ${jours > 1 ? 'jours' : 'jour'} d’essai !${fait ? ` Avec Pro, tu as déjà ${fait}.` : ''}`, `Only ${jours} ${jours > 1 ? 'days' : 'day'} of trial left!${fait ? ` With Pro, you have already ${fait}.` : ''}`);
  return `${pastille}<div class="m-essai-fin" data-m-essai-fin>${profHtml(`<p>${texte}</p>`)}<a class="btn-like" href="#/boutique">${L('Garder Pro · 29 €', 'Keep Pro · €29')}</a></div>`;
}

let enCours = false;
async function lancer(btn) {
  if (enCours) return;
  enCours = true;
  const avant = btn?.innerHTML;
  if (btn) { btn.disabled = true; btn.textContent = L('Un instant…', 'One moment…'); }
  const r = await demarrerEssai(depart(lire(CLE_PROBLEMES) || {})).catch(() => ({ ok: false, message: L('Pas de connexion.', 'No connection.') }));
  enCours = false;
  if (btn) { btn.disabled = false; btn.innerHTML = avant; }
  if (!r.ok) {
    const msg = document.createElement('p');
    msg.className = 'small error-text essai-msg';
    msg.setAttribute('role', 'status');
    msg.textContent = r.message;
    btn?.parentElement?.querySelector('.essai-msg')?.remove();
    btn?.insertAdjacentElement('afterend', msg);
    if (r.fini) btn?.remove();
    return;
  }
  document.getElementById('dlg-pro')?.close();
  montrer(`<h2>${L('Ton essai Pro commence', 'Your Pro trial starts')}</h2>${profHtml(`<p>${L('7 jours pour tout essayer : toutes les ouvertures, tes parties analysées, et sans limite. Profites-en !', '7 days to try everything: every opening, your games analysed, and no limits. Enjoy!')}</p>`)}
    <button type="button" class="primary" data-essai-go="#/repertoire">${L('Voir toutes les ouvertures', 'See every opening')}</button>`, 'essai-debut');
}

function montrer(html, cls) {
  document.querySelector('dialog.dlg-essai')?.remove();
  const d = document.createElement('dialog');
  d.className = `dlg-essai ${cls}`;
  d.innerHTML = `<div class="essai-corps">${html}</div>`;
  document.body.append(d);
  d.addEventListener('click', (ev) => {
    const go = ev.target.closest('[data-essai-go]');
    if (go) { d.close(); location.hash = go.dataset.essaiGo; }
    if (ev.target.closest('[data-essai-fermer]')) d.close();
  });
  d.addEventListener('close', () => d.remove());
  d.showModal();
}

// Fin d'essai : licence d'essai retirée, puis bilan une seule fois (chiffres de l'appareil).
export async function verifierEssai() {
  await finirEssaiSiBesoin().catch(() => false);
  const e = lireEssai();
  if (etatEssai(e).statut !== 'fini' || e.bilanVu || lireLicence()) return;
  try { localStorage.setItem(CLE_ESSAI, JSON.stringify({ ...e, bilanVu: true })); } catch { /* rien */ }
  const b = bilanEssai(e, { progression: loadProgress(), problemes: lire(CLE_PROBLEMES) || {}, gratuite: (id) => FICHES_GRATUITES.includes(id) });
  const case_ = (n, fr, en) => `<div><b>${n}</b><span>${esc(L(fr, en))}</span></div>`;
  montrer(`<p class="essai-sur">${L('Ton essai Pro est terminé', 'Your Pro trial has ended')}</p><h2>${L('Bravo pour ces 7 jours', 'Well done for these 7 days')}</h2>
    ${profHtml(`<p>${b.variantes || b.problemes || b.corrections ? L('Regarde tout ce que tu as fait avec Pro. Tes progrès restent à toi.', 'Look at everything you did with Pro. Your progress stays yours.') : L('Tu n’as pas eu le temps de tout essayer ? Pro t’attend quand tu veux, et tes progrès restent à toi.', 'Didn’t have time to try everything? Pro is here whenever you want, and your progress stays yours.')}</p>`)}
    <div class="essai-chiffres" data-essai-bilan${b.variantes || b.problemes || b.corrections ? '' : ' hidden'}>${case_(b.variantes, pl(b.variantes, 'variante Pro apprise', 'variantes Pro apprises'), b.variantes === 1 ? 'Pro line learned' : 'Pro lines learned')}${case_(b.problemes, pl(b.problemes, 'problème réussi', 'problèmes réussis'), b.problemes === 1 ? 'puzzle solved' : 'puzzles solved')}${case_(b.corrections, pl(b.corrections, 'erreur corrigée', 'erreurs corrigées'), b.corrections === 1 ? 'mistake fixed' : 'mistakes fixed')}</div>
    <button type="button" class="primary" data-essai-go="#/boutique">${L('Garder Pro · 29 € une fois', 'Keep Pro · €29 one-off')}<small>${L('Accès à vie, sans abonnement', 'Lifetime access, no subscription')}</small></button>
    <button type="button" data-essai-fermer>${L('Continuer en gratuit', 'Continue for free')}</button>
    <p class="small muted">${L('En gratuit : les leçons gratuites et 15 problèmes par jour. Ce que tu as appris reste dans ta progression.', 'Free plan: the free lessons and 15 puzzles a day. What you learned stays in your progress.')}</p>`, 'essai-fin');
}

export function initEssai() {
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-essai]');
    if (b) { ev.preventDefault(); lancer(b); }
  });
  verifierEssai();
  window.addEventListener('hashchange', () => verifierEssai());
  // Appli laissée ouverte : vérifiée toutes les 10 minutes.
  setInterval(() => verifierEssai(), 600000);
}
