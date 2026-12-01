// Accueil de BlitzRefute (#/maison ; #/accueil y renvoie) — un seul écran pour tout le monde (2026-12) :
// en-tête (logo, nom, slogan ; panier → boutique = fenêtre Pro avec le tableau des forfaits), encadré vert
// « Mes ouvertures » (Choisir / Modifier), puis 4 boutons crème : Commencer (questionnaire pour un nouveau
// visiteur, sinon « Ta prochaine étape »), Jouer contre l'ordinateur, Résoudre ce problème (défi du piège
// de la Partie viennoise), Parcourir les ouvertures (« Je découvre »). Animation de « Commencer » : transitions.js.
import { langue } from './i18n.js';
import { aChoisi, choisis, resume } from './mon-repertoire.js';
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
  constructor({ el }) {
    this.el = el;
  }

  show() {
    const choisi = aChoisi();
    const mes = choisi ? resume(choisis()) : '';
    this.el.innerHTML = `<div class="maison">
      <header class="m-entete">
        <a class="m-marque" href="#/maison" aria-label="BlitzRefute">
          <span class="brand-mark" aria-hidden="true">${svgIcone('cavalier', 'acc-mark-svg')}</span>
          <span class="m-marque-txt"><span class="m-nom">BlitzRefute</span><span class="m-slogan">${L('Ouvertures & pièges · Blitz et Rapide', 'Openings & traps · Blitz and Rapid')}</span></span>
        </a>
        <button type="button" class="m-panier" data-m-panier aria-label="${L('Boutique : forfaits et tarifs', 'Shop: plans and prices')}">${PANIER}</button>
      </header>
      <section class="m-ouvertures" data-m-ouvertures>
        <span class="m-ouv-sur">${L('Mes ouvertures', 'My openings')}</span>
        <p class="m-ouv-liste">${choisi ? esc(mes) : L('Aucune ouverture choisie pour l’instant.', 'No opening chosen yet.')}</p>
        <a class="m-ouv-btn" href="#/ouvertures" data-m-choix>${choisi ? L('Modifier mes ouvertures', 'Change my openings') : L('Choisir mes ouvertures', 'Choose my openings')}</a>
      </section>
      <div class="m-feuille"><nav class="m-boutons" aria-label="${L('Que veux-tu faire ?', 'What do you want to do?')}">
        <button type="button" class="m-bouton m-principal" data-m-commencer>${L('Commencer', 'Start')}</button>
        <button type="button" class="m-bouton" data-m-jouer>${L('Jouer contre l’ordinateur', 'Play against the computer')}</button>
        <button type="button" class="m-bouton" data-m-probleme>${L('Résoudre ce problème', 'Solve this puzzle')}</button>
        <button type="button" class="m-bouton" data-m-decouvrir>${L('Parcourir les ouvertures', 'Browse the openings')}</button>
      </nav></div>
    </div>`;
    const q = (s) => this.el.querySelector(s);
    q('[data-m-panier]').addEventListener('click', () => openPaywall({ boutique: true }));
    const commencer = q('[data-m-commencer]');
    commencer.addEventListener('click', () => {
      if (this.enCours) return;
      this.enCours = true;
      // Nouveau visiteur : le questionnaire (règles, ouvertures, routine) ; sinon la prochaine étape.
      const aller = () => (aChoisi() ? demanderEntrainement({ type: 'continuer' }) : (location.hash = '#/ouvertures'));
      transitionEchiquier(commencer, aller).finally(() => { this.enCours = false; });
    });
    q('[data-m-jouer]').addEventListener('click', () => { location.hash = '#/entrainement/jouer'; });
    q('[data-m-probleme]').addEventListener('click', () => { location.hash = PROBLEME; });
    q('[data-m-decouvrir]').addEventListener('click', () => { location.hash = '#/decouvrir'; });
  }
}
