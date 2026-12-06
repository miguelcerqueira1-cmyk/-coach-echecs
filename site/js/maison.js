// Accueil de BlitzRefute (#/maison ; #/accueil y renvoie) — un seul écran pour tout le monde (2026-12) :
// en-tête (logo, nom, slogan ; panier → boutique = fenêtre Pro avec le tableau des forfaits), puis 4 boutons
// (« Mes ouvertures » retiré le 2026-12-01 : les débutants n'en ont pas encore ; ⚙ Réglages et Répertoire) : Commencer (questionnaire pour un nouveau
// visiteur ; sinon il devient la carte « Ta prochaine étape » avec son titre), Jouer contre l'ordinateur, Le problème du jour (défi du piège
// de la Partie viennoise), Parcourir les ouvertures (« Je découvre », 2e bouton, mis en avant le 2026-12-04). Animation de « Commencer » : transitions.js.
import { langue } from './i18n.js';
import { aChoisi } from './mon-repertoire.js';
import { demanderEntrainement } from './demande-entrainement.js';
import { openPaywall } from './pro.js';
import { svgIcone } from './icones.js';
import { transitionEchiquier } from './transitions.js';

const L = (fr, en) => (langue() === 'en' ? en : fr);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Problème proposé : la punition gratuite de la Partie viennoise (6…Cxb5 ? 7.Dxf7#), vérifiée par Stockfish.
export const PROBLEME = '#/defi/vie-fc4-cxe4/p';

const PANIER = '<svg class="ico-svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 4h2l2.2 10.2a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.5-1.1L21 8H6.2"/><circle cx="9.5" cy="19.5" r="1.3"/><circle cx="17" cy="19.5" r="1.3"/></svg>';

export class MaisonPage {
  // prochaine() : promesse de { titre, sous, premiersPas (liste HTML ou '') } (« Ta prochaine étape », calculée par l'Entraînement), ou null.
  constructor({ el, prochaine = null }) {
    this.el = el;
    this.prochaine = prochaine;
  }

  show() {
    this.probleme = null;
    this.el.innerHTML = `<div class="maison">
      <header class="m-entete">
        <a class="m-marque" href="#/maison" aria-label="BlitzRefute">
          <span class="brand-mark" aria-hidden="true">${svgIcone('cavalier', 'acc-mark-svg')}</span>
          <span class="m-marque-txt"><span class="m-nom">BlitzRefute</span><span class="m-slogan">${L('Ouvertures & pièges · Blitz et Rapide', 'Openings & traps · Blitz and Rapid')}</span></span>
        </a>
        <span class="m-entete-btns"><button type="button" class="m-panier m-langue" data-m-langue data-no-i18n aria-label="${L('Switch to English', 'Passer en français')}">${L('EN', 'FR')}</button>
        <button type="button" class="m-panier m-aide" data-m-aide aria-label="${L('Aide : comment marche l’appli', 'Help: how the app works')}">?</button>
        <button type="button" class="m-panier" data-m-panier aria-label="${L('Boutique : forfaits et tarifs', 'Shop: plans and prices')}">${PANIER}</button>
        <button type="button" class="m-panier m-reglages" data-m-reglages aria-label="${L('Réglages', 'Settings')}">⚙</button></span>
      </header>
      <div class="m-feuille"><span class="m-sur" aria-hidden="true">${L('Que veux-tu faire ?', 'What do you want to do?')}</span><nav class="m-boutons" aria-label="${L('Que veux-tu faire ?', 'What do you want to do?')}">
        ${aChoisi()
    // Ouvertures déjà choisies : le bouton principal devient « Ta prochaine étape » (une seule action, qui change toute seule).
    ? `<button type="button" class="m-bouton m-principal m-suite" data-m-commencer data-m-suite><span class="m-suite-txt"><span class="m-suite-sur">${L('Ta prochaine étape', 'Your next step')}</span><span class="m-suite-titre" data-m-titre>${L('Continuer', 'Continue')}</span><span class="m-suite-sous" data-m-sous></span></span></button>`
    : `<button type="button" class="m-bouton m-principal" data-m-commencer>${L('Commencer', 'Start')}</button>`}
        <button type="button" class="m-bouton m-decouvrir" data-m-decouvrir><span class="m-dec-txt"><span class="m-dec-titre">${L('Parcourir les ouvertures', 'Browse the openings')}</span><span class="m-dec-sous">${L('Joue un coup : l’appli te dit son nom', 'Play a move: the app tells you its name')}</span></span></button>
        <button type="button" class="m-bouton" data-m-jouer>${L('Jouer contre l’ordinateur', 'Play against the computer')}</button>
        <button type="button" class="m-bouton" data-m-probleme>${L('Le problème du jour', 'Today’s puzzle')}</button>
      </nav></div>
    </div>`;
    const q = (s) => this.el.querySelector(s);
    q('[data-m-panier]').addEventListener('click', () => openPaywall({ boutique: true }));
    q('[data-m-langue]').addEventListener('click', () => document.getElementById('btn-langue')?.click());
    q('[data-m-reglages]').addEventListener('click', () => document.getElementById('btn-settings')?.click());
    q('[data-m-aide]').addEventListener('click', () => window.dispatchEvent(new CustomEvent('ouvrir-aide')));
    const commencer = q('[data-m-commencer]');
    commencer.addEventListener('click', () => {
      if (this.enCours) return;
      this.enCours = true;
      // Nouveau visiteur : le questionnaire (règles, ouvertures, routine) ; sinon la prochaine étape.
      const aller = () => (aChoisi() ? demanderEntrainement({ type: 'continuer' }) : (location.hash = '#/ouvertures'));
      transitionEchiquier(commencer, aller).finally(() => { this.enCours = false; });
    });
    if (aChoisi() && this.prochaine) {
      const jeton = (this.jeton = (this.jeton || 0) + 1);
      this.prochaine().then((a) => {
        if (!a || jeton !== this.jeton || !commencer.isConnected) return;
        q('[data-m-titre]').textContent = a.titre;
        // Journée faite (« Ta journée est faite ✔ ») ou pratique à refaire (« ↺ Rejouer ») : autre sur-titre.
        if (a.sur) q('.m-suite-sur').textContent = a.sur;
        q('[data-m-sous]').textContent = a.sous || '';
        // Nouveau joueur : « Tes premiers pas » (repliés) juste sous la carte.
        if (a.premiersPas) commencer.insertAdjacentHTML('afterend', a.premiersPas);
        // Problème tiré des ouvertures choisies (sinon celui de la Partie viennoise).
        if (a.probleme) this.probleme = a.probleme;
        commencer.setAttribute('aria-label', `${L('Ta prochaine étape', 'Your next step')} : ${a.titre}`);
      }).catch(() => { /* titre générique gardé */ });
    }
    q('[data-m-jouer]').addEventListener('click', () => { location.hash = '#/entrainement/jouer'; });
    q('[data-m-probleme]').addEventListener('click', () => { location.hash = `${this.probleme || PROBLEME}/jour`; });
    q('[data-m-decouvrir]').addEventListener('click', () => { location.hash = '#/decouvrir'; });
  }
}
