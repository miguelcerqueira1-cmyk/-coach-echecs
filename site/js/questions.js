// « Une question rapide » : affiche la prochaine question en attente (questions-core.js) dans un conteneur
// (écran « Bravo », routine du jour) et enregistre la réponse dans le profil de la routine. Rien ne quitte l'appareil.
import { langue } from './i18n.js';
import { prochaine, repondue, reporter, appliquer } from './questions-core.js';
import { charger, enregistrer, normaliserProfil, BESOINS, SITES, CADENCES } from './routine-core.js';
const L = (fr, en) => (langue() === 'en' ? en : fr);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const TEMPS_RAPIDES = [10, 15, 20, 30, 45, 60];
const TITRES = {
  temps: () => L('Combien de temps as-tu pour t’entraîner, par jour ?', 'How much time do you have to practise each day?'),
  besoins: () => L('Tu perds surtout à cause de…', 'You mostly lose because of…'),
  jeu: () => L('Où joues-tu tes parties ?', 'Where do you play your games?'),
};
const SOUS = {
  temps: () => L('Ton plan du jour sera fait pour ce temps-là.', 'Your plan for today will fit that time.'),
  besoins: () => L('Plusieurs choix possibles : chacun ajoute un exercice à ton plan du jour.', 'Several choices allowed: each one adds an exercise to your daily plan.'),
  jeu: () => L('Ton plan du jour te proposera les bons liens et le bon rythme.', 'Your daily plan will suggest the right links and pace.'),
};

// HTML de la question en attente (ou '' s'il n'y a rien à demander).
export function questionHtml() {
  const id = prochaine();
  if (!id) return '';
  const carte = (rt, val, nom, sous = '') => `<button type="button" class="choix-card ${sous ? 'choix-besoin' : 'choix-mini'}" data-qr="${rt}" data-val="${esc(val)}" aria-pressed="false"><strong>${esc(nom)}</strong>${sous ? `<span class="small muted">${esc(sous)}</span>` : ''}<span class="choix-check" aria-hidden="true"></span></button>`;
  let corps = '';
  if (id === 'temps') corps = `<div class="choix-grid choix-grid-mini">${TEMPS_RAPIDES.map((t) => carte('temps', t, `${t} min`)).join('')}</div>`;
  // Objectif « Ne plus donner de pièces » : « Pièces oubliées » n'est pas reproposé (même chose, 23 déc.).
  const objectif = charger().profil?.objectif;
  if (id === 'besoins') corps = `<div class="choix-grid choix-grid-besoins">${Object.entries(BESOINS).filter(([k]) => !(objectif === 'pieces' && k === 'pieces')).map(([k, o]) => carte('besoins', k, o.nom, o.sous)).join('')}</div>`;
  if (id === 'jeu') {
    corps = `<div class="choix-grid choix-grid-mini">${Object.entries(SITES).map(([k, l]) => carte('sites', k, l)).join('')}${carte('horsligne', '1', L('Je ne joue pas encore en ligne', 'I don’t play online yet'))}</div>
      <p class="small muted" data-qr-cad-titre>${L('À quelle cadence ?', 'At what time control?')}</p>
      <div class="choix-grid choix-grid-mini" data-qr-cadences>${Object.entries(CADENCES).map(([k, l]) => carte('cadences', k, l)).join('')}</div>`;
  }
  const valider = id === 'temps' ? '' : `<button type="button" class="primary small-btn" data-qr-ok>${L('Valider', 'Confirm')}</button>`;
  return `<section class="card choix question-rapide" data-question="${id}">
    <p class="question-sur small">${L('Une question rapide', 'A quick question')}</p>
    <h3>${esc(TITRES[id]())}</h3>
    <p class="small muted">${esc(SOUS[id]())}</p>
    ${corps}
    <p class="error-text small" data-qr-err role="alert"></p>
    <div class="actions">${valider}<button type="button" class="link-btn" data-qr-plus-tard>${L('Plus tard', 'Later')}</button></div>
  </section>`;
}

// Branche les boutons de la question affichée dans `racine` ; `apres()` est appelé une fois la question réglée.
export function brancherQuestion(racine, apres = () => {}) {
  const sec = racine.querySelector('[data-question]');
  if (!sec) return;
  const id = sec.dataset.question;
  const choix = { besoins: [], sites: [], cadences: [], horsLigne: false };
  const err = sec.querySelector('[data-qr-err]');
  const fin = (texte) => {
    sec.innerHTML = `<p class="small question-merci" data-qr-merci>${esc(texte)}</p>`;
    apres();
  };
  const enregistrerReponse = (valeur) => {
    const d = charger();
    d.profil = normaliserProfil(appliquer(d.profil || {}, id, valeur));
    enregistrer(d);
    repondue(id);
    fin(L('✔ Noté, ton plan du jour est ajusté. Tu peux le changer quand tu veux dans S’entraîner.', '✔ Noted, your daily plan is adjusted. You can change it any time in Practice.'));
  };
  const majBoutons = () => sec.querySelectorAll('[data-qr]').forEach((b) => {
    const { qr, val } = b.dataset;
    const on = qr === 'horsligne' ? choix.horsLigne : (choix[qr] || []).includes(val);
    b.setAttribute('aria-pressed', String(on));
    b.querySelector('.choix-check').textContent = on ? '✔' : '';
  });
  sec.querySelectorAll('[data-qr]').forEach((b) => b.addEventListener('click', () => {
    const { qr, val } = b.dataset;
    err.textContent = '';
    if (qr === 'temps') { enregistrerReponse(Number(val)); return; }
    if (qr === 'horsligne') { choix.horsLigne = !choix.horsLigne; if (choix.horsLigne) { choix.sites = []; choix.cadences = []; } }
    else if (qr === 'besoins') choix.besoins = choix.besoins.includes(val) ? choix.besoins.filter((x) => x !== val) : val === 'inconnu' ? ['inconnu'] : [...choix.besoins.filter((x) => x !== 'inconnu'), val];
    else { choix.horsLigne = false; choix[qr] = choix[qr].includes(val) ? choix[qr].filter((x) => x !== val) : [...choix[qr], val]; }
    const cad = sec.querySelector('[data-qr-cadences]');
    if (cad) { cad.hidden = choix.horsLigne; sec.querySelector('[data-qr-cad-titre]').hidden = choix.horsLigne; }
    majBoutons();
  }));
  sec.querySelector('[data-qr-ok]')?.addEventListener('click', () => {
    if (id === 'besoins') {
      if (!choix.besoins.length) { err.textContent = L('Choisis au moins une réponse (ou « Je ne sais pas »).', 'Choose at least one answer (or “I don’t know”).'); return; }
      enregistrerReponse(choix.besoins);
    } else if (id === 'jeu') {
      if (!choix.horsLigne && (!choix.sites.length || !choix.cadences.length)) { err.textContent = L('Choisis au moins un site et une cadence.', 'Choose at least one site and one time control.'); return; }
      enregistrerReponse(choix);
    }
  });
  sec.querySelector('[data-qr-plus-tard]').addEventListener('click', () => {
    reporter(id);
    fin(L('D’accord, on en reparle plus tard.', 'OK, we’ll ask again later.'));
  });
}
