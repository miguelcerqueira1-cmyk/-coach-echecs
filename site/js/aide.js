// Aide : questions fréquentes, contact et « Signaler un problème ». Aucun serveur : le message est
// préparé dans l'application, puis envoyé par la messagerie de l'utilisateur (adresse de support
// publiée dans config.json → supportEmail) ou copié. Le diagnostic joint ne contient aucune donnée
// personnelle : page, version, navigateur, taille d'écran, état du moteur.

import { langue } from './i18n.js';
import { demanderEntrainement } from './demande-entrainement.js';
import { aChoisi } from './mon-repertoire.js';
import { openPaywall } from './pro.js';
const L = (fr, en) => (langue() === 'en' ? en : fr);

// « Bien démarrer » (2026-12-03, maquette validée) : les questions d'un nouveau joueur, réponse en 2 lignes
// et un bouton « Y aller » qui ouvre le bon écran. [question, réponse, libellé du bouton, action].
export const DEMARRER = [
  [L('Par où je commence ?', 'Where do I start?'), L('Sur l’Accueil, touche le gros bouton vert « Ta prochaine étape ». Chaque jour, l’appli te dit quoi faire : une leçon, des problèmes ou une partie.', 'On Home, tap the big green “Your next step” button. Every day, the app tells you what to do: a lesson, puzzles or a game.'), L('Y aller', 'Take me there'), () => (aChoisi() ? demanderEntrainement({ type: 'continuer' }) : (location.hash = '#/ouvertures'))],
  [L('Où sont mes leçons ?', 'Where are my lessons?'), L('Onglet « Apprendre » : tes ouvertures, et pour chacune ses leçons dans l’ordre.', '“Learn” tab: your openings, and for each one its lessons in order.'), L('Y aller', 'Take me there'), () => { location.hash = '#/repertoire'; }],
  [L('Comment jouer contre Miguel ?', 'How do I play against Miguel?'), L('Accueil → « Jouer contre Miguel ». Choisis ton Miguel (6 versions, du plus gentil au plus redoutable : la suivante se débloque quand tu tiens la précédente sans lui donner de pièce), ta couleur et la pendule, puis « Jouer ». Ses coups sont calculés par Stockfish. Tu peux aussi partir de la fin d’une de tes leçons.', 'Home → “Play against Miguel”. Pick your Miguel (6 versions, from the gentlest to the most fearsome: the next unlocks when you hold the previous one without giving him a piece), your colour and the clock, then “Play”. His moves are calculated by Stockfish. You can also start from the end of one of your lessons.'), L('Y aller', 'Take me there'), () => { location.hash = '#/entrainement/jouer'; }],
  [L('Où faire des problèmes ?', 'Where can I solve puzzles?'), L('Onglet « S’entraîner » → « Problèmes » : problèmes par thème, finales et parcours débutant. Tu règles le niveau, de Très facile à Très difficile.', '“Train” tab → “Puzzles”: puzzles by theme, endgames and the beginner path. You set the level, from Very easy to Very hard.'), L('Y aller', 'Take me there'), () => demanderEntrainement({ type: 'zone', zone: 'plus' })],
  [L('Comment voir mes parties Lichess ou Chess.com ?', 'How do I see my Lichess or Chess.com games?'), L('Onglet « Mes parties » : connecte-toi à Lichess ou tape ton pseudo Chess.com, puis « Charger ». L’appli te montre où tu es sorti de ta ligne.', '“My games” tab: sign in to Lichess or type your Chess.com username, then “Load”. The app shows where you left your line.'), L('Y aller', 'Take me there'), () => { location.hash = '#/parties'; }],
  [L('Je veux changer d’ouverture', 'I want to change openings'), L('« Modifier mes ouvertures » : tu peux en choisir d’autres à tout moment, ta progression est gardée.', '“Change my openings”: you can pick others at any time, your progress is kept.'), L('Y aller', 'Take me there'), () => { location.hash = '#/ouvertures'; }],
  [L('C’est gratuit ?', 'Is it free?'), L('Oui pour commencer : 3 leçons par ouverture, le parcours débutant, des problèmes et les parties contre Miguel. Pro débloque toutes les leçons, en un seul paiement.', 'Yes to start: 3 lessons per opening, the beginner path, puzzles and games against Miguel. Pro unlocks every lesson, with a single payment.'), L('Voir Pro', 'See Pro'), () => openPaywall({ boutique: true })],
];

export const FAQ = [
  [L('Comment installer l’appli sur mon téléphone ?', 'How do I install the app on my phone?'), L('iPhone : ouvre le site dans Safari, touche le bouton Partager puis « Sur l’écran d’accueil ». Android : dans Chrome, menu ⋮ puis « Installer l’application ». L’appli s’ouvre ensuite comme les autres, même hors connexion pour l’essentiel. Le guide illustré est dans ⚙ Réglages → « 📲 Comment installer l’appli ».', 'iPhone: open the site in Safari, tap the Share button, then “Add to Home Screen”. Android: in Chrome, menu ⋮ then “Install app”. The app then opens like any other, mostly even offline. The illustrated guide is in ⚙ Settings → “📲 How to install the app”.')],
  [L('Où sont enregistrées mes données ?', 'Where is my data stored?'), L('Uniquement sur ton appareil : progression, plan du jour, réglages. Rien n’est envoyé sur un serveur (sauf si tu actives la synchronisation, chiffrée : le serveur ne peut pas la lire). Seul un compteur de visites anonyme, sans cookies (Cloudflare Web Analytics et le serveur de l’appli), compte les pages vues : il ne sait pas qui tu es et ne voit aucune de tes données. Pense à faire une sauvegarde de temps en temps (⚙ Réglages → Mes données → Exporter) : sur iPhone, Safari peut effacer les données d’un site non installé après quelques semaines sans visite. Pour passer sur un autre appareil : ⚙ Réglages → Mes données → Exporter, puis Importer sur le nouvel appareil.', 'Only on your device: progress, routine, settings. Nothing is sent to a server (unless you turn on sync, which is encrypted: the server cannot read it). Only an anonymous, cookie-free visit counter (Cloudflare Web Analytics and the app’s server) counts page views: it does not know who you are and sees none of your data. Remember to make a backup now and then (⚙ Settings → My data → Export): on iPhone, Safari may erase the data of a site that is not installed after a few weeks without a visit. To move to another device: ⚙ Settings → My data → Export, then Import on the new device.')],
  [L('Comment charger mes parties ?', 'How do I load my games?'), L('Page « Mes parties » : touche « Se connecter avec Lichess » (connexion officielle, ton mot de passe n’est jamais vu par l’appli) et/ou indique ton pseudo Chess.com, puis « Charger mes parties ».', '“My games” page: tap “Log in with Lichess” (official login, the app never sees your password) and/or enter your Chess.com username, then “Load my games”.')],
  [L('D’où viennent les coups conseillés et les évaluations ?', 'Where do the suggested moves and evaluations come from?'), L('Du moteur Stockfish, qui calcule sur ton appareil. Les lignes des leçons sont vérifiées par Stockfish ; les problèmes viennent de la base publique de Lichess. Rien n’est inventé.', 'From the Stockfish engine, which calculates on your device. The lines are checked by Stockfish; the puzzles come from the public Lichess database. Nothing is made up.')],
  [L('Comment changer ton plan du jour ?', 'How do I change your plan for today?'), L('S’entraîner → Ton plan du jour → « ⚙ Modifier » : temps par jour, sites et cadences.', 'Train → Your plan for today → “⚙ Edit”: time per day, sites and time controls.')],
  [L('Qu’apporte la version Pro ?', 'What does the Pro version add?'), L('Toutes les variantes de tes ouvertures, toutes les leçons, l’entraînement en répétition espacée, les réflexes contre les coups douteux et les positions tirées de tes parties. La version gratuite garde le moteur, Mes parties, le plan du jour et trois variantes par ouverture.', 'All the lines of your openings, all the lessons, spaced-repetition training, reflexes against dubious moves and positions taken from your games. The free version keeps the engine, My games, the routine and three lines per opening.')],
  [L('Est-ce un abonnement ?', 'Is it a subscription?'), L('Non. BlitzRefute Pro se paie une seule fois et reste à toi à vie, mises à jour et nouvelles variantes comprises. Aucun prélèvement automatique.', 'No. BlitzRefute Pro is paid once and stays yours for life, updates and new lines included. No automatic charges.')],
  [L('Puis-je être remboursé ?', 'Can I get a refund?'), L('Oui : si Pro ne te convient pas, écris-nous dans les 14 jours suivant l’achat et nous te remboursons, sans justification. Détails dans les conditions de vente (lien en bas de page).', 'Yes: if Pro doesn’t suit you, write to us within 14 days of purchase and we refund you, no questions asked. Details in the terms of sale (link at the bottom of the page).')],
  [L('Je change de téléphone : est-ce que je perds Pro et ma progression ?', 'I’m changing phones: do I lose Pro and my progress?'), L('Non. Pro : écris-nous avec l’e-mail de ton achat, tu reçois un code d’activation à coller sur le nouvel appareil (panier → « J’ai un code d’activation » ; 3 appareils par achat). Progression : ⚙ Réglages → Mes données → Exporter sur l’ancien appareil, puis Importer sur le nouveau (ou active la synchronisation chiffrée).', 'No. Pro: write to us with your purchase e-mail and you will receive an activation code to paste on the new device (cart → “I have an activation code”; 3 devices per purchase). Progress: ⚙ Settings → My data → Export on the old device, then Import on the new one (or turn on encrypted sync).')],
  [L('Le paiement est-il sécurisé ?', 'Is payment secure?'), L('Oui. Le paiement est traité par Stripe, revendeur spécialisé qui émet la facture et gère la TVA. BlitzRefute ne voit jamais tes coordonnées bancaires.', 'Yes. Payment is handled by Stripe, a specialist reseller that issues the invoice and handles VAT. BlitzRefute never sees your bank details.')],
  [L('BlitzRefute fait-il partie de Lichess ou de Chess.com ?', 'Is BlitzRefute part of Lichess or Chess.com?'), L('Non. BlitzRefute est une application indépendante. Elle utilise les services publics de Lichess (problèmes, statistiques, évaluations, import de tes parties) et de Chess.com (import de tes parties), toujours cités comme sources, mais n’est ni affiliée ni approuvée par eux.', 'No. BlitzRefute is an independent app. It uses the public services of Lichess (puzzles, statistics, evaluations, importing your games) and Chess.com (importing your games), always credited as sources, but it is neither affiliated with nor endorsed by them.')],
  [L('L’appli marche-t-elle sans Internet ?', 'Does the app work without Internet?'), L('Oui après une première visite : échiquier, moteur et leçons. Il faut Internet pour les problèmes Lichess, charger ses parties et les statistiques en ligne.', 'Yes, after a first visit: board, engine, lines and lessons. Internet is needed for Lichess puzzles, loading your games and online statistics.')],
  [L('Le moteur affiche « en panne » ou ne répond plus', 'The engine shows “down” or stops responding'), L('Recharge la page (ou ferme et rouvre l’appli). Sur un téléphone très chargé, fermer d’autres applis libère de la mémoire pour Stockfish.', 'Reload the page (or close and reopen the app). On a busy phone, closing other apps frees memory for Stockfish.')],
];

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function diagnostic({ build = '', page = '', ua = '', ecran = '', moteur = '' } = {}) {
  return `---\nPage : ${page || '?'}\nVersion : ${build || '?'}\nNavigateur : ${ua || '?'}\nÉcran : ${ecran || '?'}\nMoteur : ${moteur || '?'}`;
}

// Lien « mailto: » vers le support (null si aucune adresse valide n'est publiée).
export function lienMail(email, sujet, corps) {
  if (!/^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i.test(email || '')) return null;
  return `mailto:${email}?subject=${encodeURIComponent(sujet)}&body=${encodeURIComponent(corps)}`;
}

// Avis envoyé par e-mail (note de 1 à 5, texte libre, version de l'appli) : jamais publié.
export function messageAvis({ note = 0, texte = '', build = '' } = {}) {
  return `${note ? `${L('Note :', 'Rating:')} ${'★'.repeat(note)}${'☆'.repeat(5 - note)} (${note}/5)\n` : ''}${texte}\n\n---\n${L('Version :', 'Version:')} ${build || '?'}`;
}

export function ouvrirAide({ supportEmail = '', infos = () => ({}), section = '' } = {}) {
  const dlg = document.getElementById('dlg-aide');
  if (!dlg) return;
  const contact = /@/.test(supportEmail)
    ? `<p>${L('Une question ? Écris-nous :', 'A question? Write to us:')} <a href="mailto:${esc(supportEmail)}">${esc(supportEmail)}</a></p>`
    : `<p class="muted small">${L('L’adresse de contact sera publiée ici très bientôt. En attendant, le formulaire ci-dessous prépare ton message à copier.', 'The contact address will be published here very soon. Meanwhile, the form below prepares your message to copy.')}</p>`;
  dlg.querySelector('[data-aide-corps]').innerHTML = `
    <h3>${L('Bien démarrer', 'Getting started')}</h3>
    <div class="aide-demarrer">${DEMARRER.map(([q, r, b], i) => `<details class="faq" ${i ? '' : 'open'}><summary>${esc(q)}</summary><p>${esc(r)}</p><button type="button" class="primary small-btn" data-aide-aller="${i}">${esc(b)}</button></details>`).join('')}</div>
    <h3>${L('Autres questions', 'Other questions')}</h3>
    ${FAQ.map(([q, r]) => `<details class="faq"><summary>${esc(q)}</summary><p>${esc(r)}</p></details>`).join('')}
    <h3>${L('Contact', 'Contact')}</h3>${contact}
    <h3 id="aide-avis">⭐ ${L('Donne ton avis', 'Give your opinion')}</h3>
    <p class="small">${L('Ton avis nous aide à améliorer BlitzRefute. Il nous arrive par e-mail : il n’est jamais publié sur le site.', 'Your opinion helps us improve BlitzRefute. It reaches us by e-mail: it is never published on the site.')}</p>
    <div class="avis-etoiles" role="group" aria-label="${L('Note de 1 à 5', 'Rating from 1 to 5')}">${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="avis-etoile" data-avis-note="${n}" aria-pressed="false" aria-label="${n} / 5">☆</button>`).join('')}</div>
    <label>${L('Ce que tu aimes, ce qui manque :', 'What you like, what is missing:')} <textarea data-avis rows="3"></textarea></label>
    <div class="dlg-actions left"><button type="button" class="primary" data-avis-envoyer>${/@/.test(supportEmail) ? L('Envoyer par e-mail', 'Send by e-mail') : L('Copier le message', 'Copy the message')}</button></div>
    <p class="small" data-avis-msg role="status"></p>
    <h3>🐞 ${L('Signaler un problème', 'Report a problem')}</h3>
    <label>${L('Qu’est-ce qui ne va pas ?', 'What’s wrong?')} <textarea data-bug rows="4" placeholder="${L('Ex. : sur la page Entraînement, le bouton … ne fait rien quand…', 'E.g.: on the Training page, the … button does nothing when…')}"></textarea></label>
    <p class="muted tiny">${L('Un petit diagnostic est joint (page, version, navigateur, écran) : aucune donnée personnelle, ni tes parties ni ta progression.', 'A short diagnostic is attached (page, version, browser, screen): no personal data, neither your games nor your progress.')}</p>
    <div class="dlg-actions left"><button type="button" class="primary" data-bug-envoyer>${/@/.test(supportEmail) ? L('Envoyer par e-mail', 'Send by e-mail') : L('Copier le message', 'Copy the message')}</button></div>
    <p class="small" data-bug-msg role="status"></p>`;
  dlg.querySelectorAll('[data-aide-aller]').forEach((b) => b.addEventListener('click', () => { dlg.close(); DEMARRER[Number(b.dataset.aideAller)][3](); }));
  let note = 0;
  dlg.querySelectorAll('[data-avis-note]').forEach((b) => b.addEventListener('click', () => {
    note = Number(b.dataset.avisNote);
    dlg.querySelectorAll('[data-avis-note]').forEach((x) => { const on = Number(x.dataset.avisNote) <= note; x.textContent = on ? '★' : '☆'; x.setAttribute('aria-pressed', String(Number(x.dataset.avisNote) === note)); });
  }));
  dlg.querySelector('[data-avis-envoyer]').addEventListener('click', async () => {
    const txt = dlg.querySelector('[data-avis]').value.trim();
    const msg = dlg.querySelector('[data-avis-msg]');
    if (!note && !txt) { msg.textContent = L('Choisis une note ou écris quelques mots.', 'Pick a rating or write a few words.'); msg.className = 'small error-text'; return; }
    const corps = messageAvis({ note, texte: txt, build: infos().build });
    const mail = lienMail(supportEmail, L(`BlitzRefute : mon avis${note ? ` (${note}/5)` : ''}`, `BlitzRefute: my opinion${note ? ` (${note}/5)` : ''}`), corps);
    if (mail) { location.href = mail; msg.textContent = L('Ta messagerie s’ouvre avec le message prêt : il ne reste qu’à l’envoyer. Merci !', 'Your mail app opens with the message ready: just send it. Thank you!'); msg.className = 'small ok-text'; return; }
    try {
      await navigator.clipboard.writeText(corps);
      msg.textContent = L('✔ Message copié : colle-le où tu veux nous l’envoyer. Merci !', '✔ Message copied: paste it wherever you want to send it to us. Thank you!');
      msg.className = 'small ok-text';
    } catch {
      msg.textContent = L('Copie impossible : sélectionne le texte à la main.', 'Copy failed: select the text by hand.');
      msg.className = 'small error-text';
    }
  });
  dlg.querySelector('[data-bug-envoyer]').addEventListener('click', async () => {
    const txt = dlg.querySelector('[data-bug]').value.trim();
    const msg = dlg.querySelector('[data-bug-msg]');
    if (!txt) { msg.textContent = L('Décris le problème en quelques mots.', 'Describe the problem in a few words.'); msg.className = 'small error-text'; return; }
    const corps = `${txt}\n\n${diagnostic(infos())}`;
    const mail = lienMail(supportEmail, L('BlitzRefute : problème signalé', 'BlitzRefute: problem report'), corps);
    if (mail) { location.href = mail; msg.textContent = L('Ta messagerie s’ouvre avec le message prêt : il ne reste qu’à l’envoyer.', 'Your mail app opens with the message ready: just send it.'); msg.className = 'small ok-text'; return; }
    try {
      await navigator.clipboard.writeText(corps);
      msg.textContent = L('✔ Message copié : colle-le où tu veux nous l’envoyer.', '✔ Message copied: paste it wherever you want to send it to us.');
      msg.className = 'small ok-text';
    } catch {
      msg.textContent = L('Copie impossible : sélectionne le texte à la main.', 'Copy failed: select the text by hand.');
      msg.className = 'small error-text';
    }
  });
  if (!dlg.open) dlg.showModal();
  if (section) dlg.querySelector(`#${section}`)?.scrollIntoView({ block: 'start' });
}
