// Formule Gratuit / Pro de BlitzRefute.
// - Gratuit : page Moteur, Mes parties, et 3 variantes par ouverture (fiches, leçons) ;
// - Pro : encyclopédie complète, entraînement (lignes, révision espacée, anti-trash, séance du
//   jour, mes vraies erreurs).
// Verrou côté serveur (2026-12) : le site public ne contient que les fiches gratuites complètes et un
// aperçu des autres ; les fiches Pro viennent du Worker contre une licence (licence.js,
// repertoire-data.js). Les fonctions (entraînement illimité…) restent réservées par l'appareil.
// Le code administratrice n'est jamais écrit en clair ici : seule son empreinte SHA-256 est comparée.

import { FICHES_GRATUITES, REPERTOIRES } from '../data/repertoires/meta.js';
import { THEMES_PROBLEMES } from './problemes-core.js';
import { LIMITES } from './quota-core.js';
import FINALES_DATA from '../data/finales.js';
import { LEGAL } from '../data/legal.js';
import { choisis } from './mon-repertoire.js';
import { langue } from './i18n.js';
import { boutonEssaiHtml } from './essai.js';
import { essaiEnCours, lireLicence, ressembleCle, activerCle, activerAchat, activerAdmin, oublierLicence, actionAdmin } from './licence.js';
import { chargerRepertoire, fichesApercu, problemePro } from './repertoire-data.js';
const L = (fr, en) => (langue() === 'en' ? en : fr);

const KEY = 'coach-echecs:pro';
// Empreinte SHA-256 du code administrateur (le code lui-même n'est pas dans le dépôt).
const CODE_HASHES = ['96c385bdf2fc8a78972ab9b37af0d4375c2a459080f437b4a8002323adf10248'];

// Variantes de base offertes : listées par répertoire dans site/data/repertoires/meta.js
// (`gratuites`, trois fiches par répertoire).
export const FREE_FICHES = FICHES_GRATUITES;

export const PRO_FEATURES = [
  ['📚', L('L’encyclopédie complète', 'The complete encyclopedia'), L('Toutes les variantes de tes ouvertures : plans, pièges, réfutations vérifiées par Stockfish, vidéos', 'All the lines of your openings: plans, traps, refutations checked by Stockfish, videos')],
  ['⏱', L('Réflexes : coups douteux à punir', 'Reflexes: dubious moves to punish'), L('Punitions chronométrées des coups douteux du Blitz et du Rapide', 'Timed punishments of dubious Blitz and Rapid moves')],
  ['🧠', L('Répétition espacée', 'Spaced repetition'), L('Les lignes reviennent juste avant que tu les oublies', 'Lines come back just before you forget them')],
  ['🎯', L('Positions de mes parties', 'Positions from my games'), L('Tes sorties de répertoire Lichess / Chess.com transformées en exercices', 'Your Lichess / Chess.com repertoire deviations turned into exercises')],
  ['📖', L('Tous les cours', 'All the lessons'), L('Chaque variante en leçon pas à pas, piège et punition à jouer', 'Each line as a step-by-step lesson, with a trap and a punishment to play')],
  ['♚', L('Toutes les finales essentielles', 'All the essential endgames'), L('Lucena, Philidor, opposition, règle du carré : jouées contre Stockfish', 'Lucena, Philidor, opposition, rule of the square: played against Stockfish')],
];

// Comparatif Gratuit / Pro (accueil et fenêtre Pro) : reflète exactement les verrous de l'appli
// (FREE_FICHES, finales.gratuit, problemes-core gratuit, niveaux Stockfish 1–4, modules `need`).
export function comparatif() {
  const nTh = THEMES_PROBLEMES.length; // tous les thèmes en gratuit (limite par jour, quota-core.js)
  const nFi = FINALES_DATA.length;
  return [
    [L('Moteur d’analyse Stockfish', 'Stockfish analysis engine'), '✔', '✔'],
    [L('Mes parties : import, analyse, rapport', 'My games: import, analysis, report'), '✔', '✔'],
    [L('🌱 Parcours débutant (9 étapes)', '🌱 Beginner path (9 steps)'), '✔', '✔'],
    [L('Variantes de mes ouvertures (leçons)', 'Lines of my openings'), L('3 par ouverture', '3 per opening'), L('Toutes, et les nouvelles', 'All, and new ones')],
    [L('Leçons pas à pas', 'Step-by-step lessons'), L('3 par ouverture, sans limite', '3 per opening, unlimited'), L('Toutes', 'All')],
    [L('S’entraîner (répétition espacée)', 'Practice (spaced repetition)'), L('Variantes gratuites', 'Free lines'), L('Toutes mes variantes', 'All my lines')],
    [L('Réflexes chronométrés (coups douteux)', 'Timed reflexes (dubious moves)'), L(`Toutes mes ouvertures, ${LIMITES.reflexes} séries par jour`, `All my openings, ${LIMITES.reflexes} sets a day`), L('Sans limite', 'Unlimited')],
    [L('⚡ Punitions en série', '⚡ Punishment streak'), L(`${RUSH_GRATUITS} parties par jour`, `${RUSH_GRATUITS} games a day`), L('Sans limite', 'Unlimited')],
    [L('Positions ratées de mes parties', 'Missed positions from my games'), '—', '✔'],
    [L('Problèmes par thème', 'Puzzles by theme'), L(`${nTh} thèmes, ${LIMITES.problemes} par jour`, `${nTh} themes, ${LIMITES.problemes} a day`), L('Sans limite', 'Unlimited')],
    [L('Corrige tes erreurs (tes vraies parties)', 'Fix your mistakes (your real games)'), L(`${LIMITES.erreurs} par jour`, `${LIMITES.erreurs} a day`), L('Sans limite', 'Unlimited')],
    [L('Avant le drapeau (gagner contre la montre)', 'Before the flag (win against the clock)'), L(`${LIMITES.drapeau} séries par jour`, `${LIMITES.drapeau} runs a day`), L('Sans limite', 'Unlimited')],
    [L('Finales essentielles', 'Essential endgames'), L(`${nFi}, ${LIMITES.finales} par jour`, `${nFi}, ${LIMITES.finales} a day`), L('Sans limite', 'Unlimited')],
    [L('⏱ Sprint tactique', '⏱ Tactics Sprint'), L(`${LIMITES.puzzleRush} par jour`, `${LIMITES.puzzleRush} a day`), L('Sans limite', 'Unlimited')],
    [L('Parties contre Miguel', 'Games against Miguel'), L('3 premières versions, sans limite', 'First 3 versions, unlimited'), L('Les 6 versions', 'All 6 versions')],
  ];
}

// Rush réfutations en formule gratuite : parties par jour (toutes les ouvertures choisies).
export const RUSH_GRATUITS = 3;

// Fiches de MES ouvertures (gratuites / toutes), d'après data/repertoire.json (chargé une fois).
let comptes = null;
export async function chargerComptes() {
  if (comptes) return comptes;
  try {
    const d = await chargerRepertoire();
    comptes = {};
    for (const e of d.entries) (comptes[e.rep] ||= []).push(e.id);
  } catch { comptes = null; }
  return comptes;
}
export function fichesDeMesOuvertures(c = comptes, ids = choisis()) {
  if (!c) return null;
  const reps = ids.filter((r) => c[r]?.length);
  const toutes = reps.reduce((n, r) => n + c[r].length, 0);
  const gratuites = reps.reduce((n, r) => n + c[r].filter((id) => FREE_FICHES.includes(id)).length, 0);
  return { reps, toutes, gratuites };
}

export function comparatifHtml() {
  const cell = (v) => (v === '✔' ? '<span class="ok-text" aria-label="oui">✔</span>' : v === '—' ? '<span class="muted" aria-label="non">—</span>' : esc(v));
  return `<table class="pro-compare">
    <thead><tr><th scope="col"></th><th scope="col">${L('Gratuit', 'Free')}</th><th scope="col" class="pro-col">Pro</th></tr></thead>
    <tbody>${comparatif().map(([f, g, p]) => `<tr><th scope="row">${esc(f)}</th><td>${cell(g)}</td><td class="pro-col">${cell(p)}</td></tr>`).join('')}</tbody>
    <tfoot><tr><th scope="row">${L('Prix', 'Price')}</th><td>${L('0 €', '€0')}</td><td class="pro-col"><strong>${L('29 €', '€29')}</strong></td></tr></tfoot>
  </table>
  <p class="pro-price-note small">${L('<strong>29 € une seule fois</strong> : accès à vie, sans abonnement, mises à jour et nouvelles variantes comprises.', '<strong>€29 one-off</strong>: lifetime access, no subscription, updates and new lines included.')}</p>`;
}

export function getPaymentUrl() { return PAYMENT_URL; }

export function isPro() {
  if (lireLicence()) return true;
  try { return !!JSON.parse(localStorage.getItem(KEY) || 'null')?.pro; } catch { return false; }
}

export const isFreeFiche = (id) => FREE_FICHES.includes(id);
export const canOpenFiche = (id) => !fichesApercu.has(id) && (isPro() || isFreeFiche(id));

export async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Clé de licence (« BR-… », vérifiée par le serveur) ou code administratrice : débloque Pro sur cet
// appareil. → { ok, message }.
export async function unlockWithCode(code) {
  const t = String(code || '').trim();
  if (ressembleCle(t)) {
    const r = await activerCle(t);
    return r.ok ? { ok: true } : { ok: false, message: r.message };
  }
  const h = await sha256Hex(t);
  if (!CODE_HASHES.includes(h)) return { ok: false, message: L('Code non reconnu. Un code d’activation commence par BR-.', 'Code not recognised. An activation code starts with BR-.') };
  try { localStorage.setItem(KEY, JSON.stringify({ pro: true, via: 'code', at: new Date().toISOString() })); } catch { return { ok: false, message: L('Stockage impossible sur cet appareil.', 'Storage is not available on this device.') }; }
  // Fiches Pro : licence administratrice auprès du serveur (sans connexion, les fonctions Pro marchent déjà).
  const r = await activerAdmin(t).catch(() => ({ ok: false, message: L('Pas de connexion.', 'No connection.') }));
  window.dispatchEvent(new CustomEvent('pro-change'));
  // L'échec du serveur n'est plus caché : sans licence, les variantes Pro restent fermées.
  return r?.ok ? { ok: true } : { ok: true, avert: r?.message || L('Serveur injoignable.', 'Server unreachable.') };
}

// Pro activé mais variantes Pro non reçues du serveur : message clair (avec la raison technique).
export const messageAvert = (raison) => L(`Pro est activé, mais les variantes Pro n’ont pas pu être téléchargées (${raison}). Réessaie dans un moment en entrant de nouveau ton code.`, `Pro is active, but the Pro lines could not be downloaded (${raison}). Try again in a moment by entering your code again.`);
function manqueHtml() {
  const r = (!lireLicence() || problemePro === 'licence') ? L('pas de licence sur cet appareil', 'no licence on this device')
    : problemePro === 'reseau' ? L('pas de connexion', 'no connection')
    : problemePro === 'serveur' ? L('serveur injoignable', 'server unreachable') : (problemePro || L('raison inconnue', 'unknown reason'));
  return L(`Les variantes Pro ne sont pas encore sur cet appareil (${r}). Entre de nouveau ton code ci-dessous.`, `The Pro lines are not on this device yet (${r}). Enter your code again below.`);
}

export function lockPro() {
  try { localStorage.removeItem(KEY); } catch { /* rien */ }
  oublierLicence();
  window.dispatchEvent(new CustomEvent('pro-change'));
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Fenêtre « Passer Pro ». reason : ce que l'utilisateur essayait d'ouvrir. paymentUrl : lien de
// paiement publié dans config.json (vide = paiement pas encore ouvert, dit clairement).
let PAYMENT_URL = '';
export function setPaymentUrl(url) { PAYMENT_URL = /^https:\/\//.test(url || '') ? url : ''; }

let SUPPORT_EMAIL = '';
export function setSupportEmail(e) { SUPPORT_EMAIL = /^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i.test(e || '') ? e : ''; }

// Fenêtre « Passer Pro », version courte : pourquoi c'est verrouillé, ce que Pro débloque pour MES
// ouvertures (chiffres réels), 3 avantages, le prix et la garantie ; le comparatif complet est replié.
// Elle s'ouvre toujours en haut (sur téléphone, le haut était hors de l'écran).
function corpsHtml() {
  const m = fichesDeMesOuvertures();
  const perso = m && m.reps.length
    ? `<p class="pro-perso">${L(`Pour tes ouvertures (${esc(m.reps.map((r) => REPERTOIRES[r]?.titre).join(', '))}) : <strong>${m.gratuites} variantes gratuites → ${m.toutes} avec Pro</strong>.`, `For your openings (${esc(m.reps.map((r) => REPERTOIRES[r]?.titre).join(', '))}): <strong>${m.gratuites} free lines → ${m.toutes} with Pro</strong>.`)}</p>` : '';
  return `${perso}
    <ul class="pro-points">
      <li>📚 ${L('Toutes les variantes de tes ouvertures, avec leurs leçons, pièges et réfutations vérifiées par Stockfish', 'All the lines of your openings, with their lessons, traps and Stockfish-checked refutations')}</li>
      <li>🧠 ${L('Entraînement, réflexes et Rush sans limite, sur toutes tes variantes', 'Practice, reflexes and the rush without limits, on all your lines')}</li>
      <li>🎯 ${L('Tes erreurs de partie (Lichess, Chess.com) transformées en exercices', 'Your game mistakes (Lichess, Chess.com) turned into exercises')}</li>
    </ul>
    <p class="pro-prix"><strong>${L('29 € une seule fois', '€29 one-off')}</strong> · ${L('accès à vie, sans abonnement, nouvelles variantes comprises', 'lifetime access, no subscription, new lines included')}</p>
    ${LEGAL.rembourse14j ? `<p class="small ok-text pro-garantie">✔ ${L('Satisfait ou remboursé : 14 jours pour changer d’avis, sans justification.', 'Money-back guarantee: 14 days to change your mind, no questions asked.')}</p>` : ''}`;
}

// boutique : ouverte depuis le panier de l'Accueil → tableau des forfaits déplié d'office.
// message : texte affiché à la place de « X fait partie de Pro » (limite du jour atteinte, formule gratuite).
export function openPaywall({ reason = '', message = '', paymentUrl = PAYMENT_URL, boutique = false } = {}) {
  const dlg = document.getElementById('dlg-pro');
  if (!dlg) return;
  dlg.querySelector('[data-pro-reason]').innerHTML = message
    ? `<span data-pro-dose>${esc(message)}</span>`
    : reason ? `<span class="pro-lock">🔒</span> <strong>${esc(reason)}</strong> ${L('fait partie de BlitzRefute Pro.', 'is part of BlitzRefute Pro.')}` : '';
  const remplir = () => { dlg.querySelector('[data-pro-corps]').innerHTML = corpsHtml(); };
  remplir();
  if (!comptes) chargerComptes().then(() => { if (dlg.open) remplir(); });
  dlg.querySelector('[data-pro-compare]').innerHTML = comparatifHtml();
  dlg.querySelector('[data-pro-list]').innerHTML = PRO_FEATURES.map(([i, t, d]) => `<li><span class="pro-ico" aria-hidden="true">${i}</span><span><strong>${esc(t)}</strong><br><span class="muted small">${esc(d)}</span></span></li>`).join('');
  dlg.querySelector('[data-pro-comparatif]').open = boutique;
  const essai = dlg.querySelector('[data-pro-essai]');
  if (essai) essai.innerHTML = boutonEssaiHtml();
  const buy = dlg.querySelector('[data-pro-buy]');
  const soon = dlg.querySelector('[data-pro-soon]');
  buy.hidden = !paymentUrl;
  if (paymentUrl) buy.href = paymentUrl;
  soon.hidden = !!paymentUrl;
  const prev = dlg.querySelector('[data-pro-prevenir]');
  const mail = lienPrevenir();
  prev.hidden = !!paymentUrl || !mail;
  if (mail) prev.href = mail;
  dlg.querySelector('[data-pro-msg]').textContent = '';
  dlg.querySelector('[data-pro-code]').value = '';
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
  dlg.querySelector('#pro-title')?.focus({ preventScroll: true });
}

// Page boutique (#/boutique, panier et « Tarifs ») : l'offre en entier, sur une vraie page.
// Le lien de paiement vient de config.json (variable PAYMENT_URL du dépôt) ; vide = « ouvre bientôt ».
export function afficherBoutique(el) {
  if (!el) return;
  const essai = essaiEnCours();
  const pro = isPro() && !essai; // pendant l'essai : on garde l'offre d'achat
  const url = PAYMENT_URL;
  const mail = lienPrevenir();
  const jours = essai ? Math.max(1, Math.ceil((Date.parse(lireLicence().expire) - Date.now()) / 86400000)) : 0;
  el.innerHTML = `
    <section class="bq-haut">
      <p class="bq-sur">${L('Boutique', 'Shop')}</p>
      <h1>BlitzRefute Pro</h1>
      <p class="bq-prix"><b>${L('29 €', '€29')}</b> <span>${L('Une seule fois · accès à vie · sans abonnement', 'One-off · lifetime access · no subscription')}</span></p>
    </section>
    <div class="bq-feuille">
      ${pro ? `<p class="bq-actif ok-text" data-bq-actif>✔ ${L('BlitzRefute Pro est actif sur cet appareil.', 'BlitzRefute Pro is active on this device.')}</p>${autreAppareilHtml()}` : ''}
      ${pro || essai ? '' : boutonEssaiHtml('primary pro-cta bq-essai')}
      <div class="bq-corps">${corpsHtml()}</div>
      ${essai ? `<p class="bq-actif ok-text" data-bq-essai>✔ ${L(`Essai Pro en cours : encore ${jours} ${jours > 1 ? 'jours' : 'jour'}.`, `Pro trial in progress: ${jours} ${jours > 1 ? 'days' : 'day'} left.`)}</p>` : ''}
      ${pro ? '' : `<div class="bq-actions">
        ${url ? `<a class="btn-like primary pro-cta" data-bq-acheter href="${esc(url)}" target="_blank" rel="noopener">${L('Passer Pro — 29 €', 'Go Pro — €29')}</a>`
          : `<p class="small" data-bq-bientot>${L('Le paiement en ligne ouvre bientôt.', 'Online payment opens soon.')}</p>${mail ? `<a class="btn-like" href="${esc(mail)}">${L('🔔 Préviens-moi à l’ouverture', '🔔 Let me know when it opens')}</a>` : ''}`}
      </div>`}
      <h2 class="bq-titre">${L('Gratuit ou Pro : ce qui change', 'Free or Pro: what changes')}</h2>
      <div class="bq-compare">${comparatifHtml()}</div>
      <details class="pro-code bq-code">
        <summary class="small">${L('J’ai un code d’activation', 'I have an activation code')}</summary>
        <form data-bq-form class="pro-code-form">
          <input data-bq-code type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="BR-XXXX-XXXX-XXXX-XXXX" aria-label="${L('Code d’activation', 'Activation code')}">
          <button type="submit">${L('Activer', 'Activate')}</button>
        </form>
        <p data-bq-msg class="small" role="status"></p>
      </details>
      ${adminHtml()}
      <p class="small muted bq-pied">${L('Paiement unique', 'One-off payment')} · <a href="#/legal/cgv">${L('Conditions de vente', 'Terms of sale')}</a> · <a href="#/legal/confidentialite">${L('Confidentialité', 'Privacy')}</a></p>
    </div>`;
  if (!comptes) chargerComptes().then(() => { if (!el.classList.contains('hidden')) el.querySelector('.bq-corps').innerHTML = corpsHtml(); });
  if (pro) chargerRepertoire().then(() => {
    const actif = el.querySelector('[data-bq-actif]');
    if (!actif || !fichesApercu.size) return;
    actif.insertAdjacentHTML('afterend', `<p class="small error-text" data-bq-manque>${esc(manqueHtml())}</p>`);
  }).catch(() => null);
  brancherAdmin(el);
  el.querySelector('[data-bq-form]').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const msg = el.querySelector('[data-bq-msg]');
    const { ok, message, avert } = await unlockWithCode(el.querySelector('[data-bq-code]').value);
    msg.textContent = !ok ? message : avert ? messageAvert(avert) : L('✔ BlitzRefute Pro est activé sur cet appareil.', '✔ BlitzRefute Pro is active on this device.');
    msg.className = ok && !avert ? 'small ok-text' : 'small error-text';
    if (ok && !avert) setTimeout(() => afficherBoutique(el), 900);
  });
}

// Pro sur un autre appareil : pas de clé affichée (elle ne circule pas) ; l'acheteur écrit au support
// et reçoit un code d'activation à usage unique (créé par l'administratrice, voir adminHtml).
function autreAppareilHtml() {
  return `<p class="small muted" data-autre-appareil>${L('Pro sur un autre appareil (3 au total) ou nouveau téléphone : écris-nous avec l’e-mail de ton achat', 'Pro on another device (3 in all) or a new phone: write to us with your purchase e-mail')}${SUPPORT_EMAIL ? ` (${esc(SUPPORT_EMAIL)})` : ''}${L(', tu recevras un code d’activation.', ', you will receive an activation code.')}</p>`;
}

const estAdmin = () => { try { return !!JSON.parse(localStorage.getItem(KEY) || 'null')?.pro; } catch { return false; } };

// Outils de l'administratrice (seulement après son code Pro sur cet appareil). Le code est redemandé
// à chaque action et n'est jamais enregistré.
function adminHtml() {
  if (!estAdmin()) return '';
  return `<details class="pro-code bq-admin" data-admin>
    <summary class="small">Gérer les achats (administratrice)</summary>
    <form data-admin-form class="bq-admin-form">
      <input data-admin-code type="password" autocomplete="off" placeholder="Ton code Pro" aria-label="Ton code Pro">
      <input data-admin-email type="text" inputmode="email" autocomplete="off" placeholder="E-mail de l’acheteur" aria-label="E-mail de l’acheteur">
      <button type="submit">Chercher</button>
      <button type="button" data-admin-cadeau>Offrir un accès</button>
    </form>
    <div data-admin-res class="small" role="status"></div>
  </details>`;
}

function brancherAdmin(el) {
  const box = el.querySelector('[data-admin]');
  if (!box) return;
  const res = box.querySelector('[data-admin-res]');
  const code = () => box.querySelector('[data-admin-code]').value.trim();
  const email = () => box.querySelector('[data-admin-email]').value.trim();
  const montrerCode = (c) => `<p class="ok-text">Code d’activation à envoyer (1 seul usage, 7 jours) :</p><p class="bq-cle-txt"><code>${esc(c)}</code></p><p class="muted">La personne le colle dans panier → « J’ai un code d’activation ».</p>`;
  const lister = async () => {
    res.textContent = '…';
    const r = await actionAdmin(code(), 'chercher', { email: email() });
    if (!r.ok) { res.innerHTML = `<p class="error-text">${esc(r.message)}</p>`; return; }
    if (!r.cles.length) { res.innerHTML = '<p>Aucun achat avec cet e-mail.</p>'; return; }
    res.innerHTML = r.cles.map((c, i) => `<div class="bq-admin-achat"><p><b>${esc(new Date(c.creeLe).toLocaleDateString('fr-FR'))}</b> · ${esc(c.source)} · ${c.appareils.length} appareil${c.appareils.length > 1 ? 's' : ''}${c.revoquee ? ' · <span class="error-text">désactivé</span>' : ''}</p>
      <p><button type="button" data-a="code" data-i="${i}">Code pour un nouvel appareil</button> <button type="button" data-a="liberer" data-i="${i}">Libérer les appareils</button> <button type="button" data-a="${c.revoquee ? 'retablir' : 'revoquer'}" data-i="${i}">${c.revoquee ? 'Réactiver' : 'Désactiver'}</button></p><div data-sortie="${i}"></div></div>`).join('');
    res.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', async () => {
      const c = r.cles[+b.dataset.i];
      const out = res.querySelector(`[data-sortie="${b.dataset.i}"]`);
      const x = await actionAdmin(code(), b.dataset.a, { cle: c.cle });
      if (!x.ok) { out.innerHTML = `<p class="error-text">${esc(x.message)}</p>`; return; }
      if (x.code) out.innerHTML = montrerCode(x.code);
      else lister();
    }));
  };
  box.querySelector('[data-admin-form]').addEventListener('submit', (ev) => { ev.preventDefault(); lister(); });
  box.querySelector('[data-admin-cadeau]').addEventListener('click', async () => {
    const r = await actionAdmin(code(), 'creer', { email: email() || undefined });
    res.innerHTML = r.ok ? montrerCode(r.code) : `<p class="error-text">${esc(r.message)}</p>`;
  });
}

// Retour de paiement (?session_id=… ajouté par le lien de paiement) : la clé est créée par le serveur
// après contrôle du paiement et gardée sur l'appareil, sans jamais être affichée.
export async function recevoirAchat(session) {
  const dlg = document.createElement('dialog');
  dlg.className = 'dlg-cle';
  dlg.setAttribute('data-dlg-achat', '');
  dlg.innerHTML = `<h2>${L('Merci !', 'Thank you!')}</h2><div data-achat-corps><p>${L('Activation de BlitzRefute Pro…', 'Activating BlitzRefute Pro…')}</p></div>
    <div class="pro-actions"><button type="button" data-achat-ok>${L('C’est noté', 'Got it')}</button></div>`;
  document.body.append(dlg);
  dlg.querySelector('[data-achat-ok]').addEventListener('click', () => dlg.close());
  dlg.addEventListener('close', () => dlg.remove());
  try { dlg.showModal(); } catch { dlg.setAttribute('open', ''); }
  const corps = dlg.querySelector('[data-achat-corps]');
  const r = await activerAchat(session);
  if (r.ok) {
    corps.innerHTML = `<p class="ok-text">✔ ${L('BlitzRefute Pro est actif sur cet appareil.', 'BlitzRefute Pro is active on this device.')}</p>${autreAppareilHtml()}`;
    renderPlan();
    history.replaceState(null, '', location.pathname + location.hash); // plus de session dans l'adresse
  } else {
    // L'adresse garde la session : « Réessayer » (rechargement) redemande la même clé, sans double achat.
    corps.innerHTML = `<p class="error-text">${esc(r.message)}</p>
      <p class="small">${L('Si ton paiement est passé, réessaie dans un instant ; sinon écris-nous', 'If your payment went through, try again in a moment; otherwise write to us')}${SUPPORT_EMAIL ? ` (${esc(SUPPORT_EMAIL)})` : ''}.</p>
      <p><button type="button" data-achat-reessayer>${L('Réessayer', 'Try again')}</button></p>`;
    corps.querySelector('[data-achat-reessayer]').addEventListener('click', () => location.reload());
  }
}

// « Préviens-moi à l'ouverture » : e-mail préparé vers l'adresse de support (aucun serveur, aucune liste).
export function lienPrevenir() {
  if (!SUPPORT_EMAIL) return '';
  return `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(L('Préviens-moi à l’ouverture de BlitzRefute Pro', 'Let me know when BlitzRefute Pro opens'))}&body=${encodeURIComponent(L('Bonjour, je souhaite être prévenu(e) quand l’achat de BlitzRefute Pro sera ouvert. Merci !', 'Hello, I would like to be told when BlitzRefute Pro can be bought. Thanks!'))}`;
}

export function bindPaywall() {
  const dlg = document.getElementById('dlg-pro');
  if (!dlg || dlg.dataset.bound) return;
  dlg.dataset.bound = '1';
  dlg.querySelector('[data-pro-close]').addEventListener('click', () => dlg.close());
  dlg.querySelectorAll('[data-pro-cgv]').forEach((a) => a.addEventListener('click', () => dlg.close()));
  dlg.querySelector('[data-pro-form]').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const msg = dlg.querySelector('[data-pro-msg]');
    const { ok, message, avert } = await unlockWithCode(dlg.querySelector('[data-pro-code]').value);
    msg.textContent = !ok ? message : avert ? messageAvert(avert) : L('✔ BlitzRefute Pro est activé sur cet appareil.', '✔ BlitzRefute Pro is active on this device.');
    msg.className = ok && !avert ? 'small ok-text' : 'small error-text';
    if (ok && !avert) setTimeout(() => dlg.close(), 900);
  });
}

// Badge de formule et bouton « Passer Pro » du header.
export function renderPlan() {
  const pro = isPro();
  const pill = document.getElementById('plan-pill');
  if (pill) { pill.textContent = pro ? 'Pro' : L('Gratuit', 'Free'); pill.classList.toggle('pro', pro); }
  const btn = document.getElementById('btn-pro');
  if (btn) btn.hidden = pro;
}
