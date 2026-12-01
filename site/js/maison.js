// Écran « Accueil » de l'appli (#/maison, refonte 2026-12) : peu d'informations, le détail au clic.
// « Bonjour », 3 chiffres (série de jours, problèmes réussis, maîtrise), la grande carte « Ta prochaine
// étape » (même choix que « Continuer » de l'Entraînement), 5 actions rondes (dont « Découvrir »), puis tes ouvertures.
// Tous les chiffres viennent des données de l'appareil (progression, problèmes, révision).
import { langue } from './i18n.js';
import { loadProgress, dashboard, streak } from './progress.js';
import { lire as lireProblemes } from './problemes-core.js';
import { aChoisi, REPERTOIRES } from './mon-repertoire.js';
import { demanderEntrainement } from './demande-entrainement.js';
import { svgIcone } from './icones.js';

const L = (fr, en) => (langue() === 'en' ? en : fr);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function dateDuJour(d = new Date(), lang = langue()) {
  const t = d.toLocaleDateString(lang === 'en' ? 'en-GB' : 'fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  return t.charAt(0).toUpperCase() + t.slice(1);
}

export class MaisonPage {
  constructor({ el, getTraining }) {
    this.el = el;
    this.getTraining = getTraining;
  }

  async show() {
    const tr = this.getTraining();
    const ok = await tr.charger();
    const p = loadProgress();
    const actifs = ok ? tr.actifs() : [];
    const board = ok ? dashboard(tr.data, tr.revision, p) : null;
    const pctRep = (id) => board?.byRep[id]?.pct ?? 0;
    const maitrise = actifs.length ? Math.round(actifs.reduce((a, id) => a + pctRep(id), 0) / actifs.length) : 0;
    const pb = Object.values(lireProblemes().themes || {}).reduce((a, t) => a + (t.ok || 0), 0);
    const jours = streak(p);
    const suite = ok && aChoisi() ? tr.prochaineAction() : null;
    this.suite = suite;

    const chiffre = (ico, val, txt) => `<div class="m-chiffre">${svgIcone(ico)}<strong>${val}</strong><span>${txt}</span></div>`;
    const action = (ico, txt, attr) => `<button type="button" class="m-action" ${attr}><span class="m-rond">${svgIcone(ico)}</span><span>${txt}</span></button>`;
    const barre = (pct) => `<span class="m-barre"><span style="width:${Math.max(0, Math.min(100, pct))}%"></span></span>`;
    let carte;
    if (!aChoisi()) {
      carte = `<a class="m-etape" href="#/ouvertures" data-m-etape>
        <span class="m-etape-haut"><span class="m-sur">${L('Ta prochaine étape', 'Your next step')}</span><span class="m-go">${svgIcone('fleche')}</span></span>
        <span class="m-etape-titre">${L('Choisis tes ouvertures', 'Choose your openings')}</span>
        <span class="m-etape-sous">${L('Quelques secondes, ou laisse-toi conseiller', 'A few seconds, or get advice')}</span></a>`;
    } else if (suite) {
      const titre = suite.titre || suite.label.replace(/^[^:]+:\s*/, '');
      const sous = suite.sous || (suite.label.includes(':') ? suite.label.split(':')[0] : L('Ta séance du jour', 'Today’s session'));
      const prog = suite.objectif ? `<span class="m-etape-prog">${barre(100 * suite.ok / suite.objectif)}<span>${L(`${suite.ok} réussi(s) sur ${suite.objectif}`, `${suite.ok} done out of ${suite.objectif}`)}</span></span>` : '';
      carte = `<button type="button" class="m-etape" data-m-etape>
        <span class="m-etape-haut"><span class="m-sur">${L('Ta prochaine étape', 'Your next step')}</span><span class="m-go">${svgIcone('fleche')}</span></span>
        <span class="m-etape-titre">${esc(titre)}</span>
        <span class="m-etape-sous">${esc(sous)}</span>${prog}</button>`;
    } else {
      carte = `<p class="errbox">${L('Impossible de charger le répertoire.', 'Could not load the repertoire.')}</p>`;
    }
    const ouv = actifs.map((id) => {
      const r = REPERTOIRES[id];
      const pct = pctRep(id);
      return `<a class="m-ouv" href="#/repertoire" data-m-rep="${id}"><img src="pieces/${r.couleur === 'w' ? 'wP' : 'bP'}.svg" alt="" width="34" height="34">
        <span class="m-ouv-txt"><strong>${esc(r.titre)}</strong>${barre(pct)}</span><span class="m-pct">${pct} %</span></a>`;
    }).join('');

    this.el.innerHTML = `<div class="maison">
      <header class="m-tete">
        <span class="m-date">${dateDuJour()}</span>
        <h1>${L('Bonjour', 'Hello')}</h1>
        <span class="m-phrase">${L('Ta séance du jour t’attend.', 'Today’s session is waiting for you.')}</span>
      </header>
      <div class="m-chiffres">
        ${chiffre('flamme', L(`${jours} jour${jours > 1 ? 's' : ''}`, `${jours} day${jours === 1 ? '' : 's'}`), L('Série en cours', 'Current streak'))}
        ${chiffre('coche', pb, L('Problèmes réussis', 'Puzzles solved'))}
        ${chiffre('graphique', `${maitrise} %`, L('Maîtrise', 'Mastery'))}
      </div>
      ${carte}
      <nav class="m-actions" aria-label="${L('Actions rapides', 'Quick actions')}">
        ${action('jouer', L('Jouer', 'Play'), 'data-m-jouer')}
        ${action('livre', L('Apprendre', 'Learn'), 'data-m-apprendre')}
        ${action('eclair', 'Rush', 'data-m-rush')}
        ${action('graphique', L('Répertoire', 'Repertoire'), 'data-m-repertoire')}
        ${action('loupe', L('Découvrir', 'Discover'), 'data-m-decouvrir')}
      </nav>
      ${ouv ? `<section class="m-section"><div class="m-section-tete"><h2>${L('Tes ouvertures', 'Your openings')}</h2><a href="#/ouvertures">${L('Modifier', 'Change')}</a></div>${ouv}</section>` : ''}
    </div>`;

    const vers = (hash, demande) => { if (demande) demanderEntrainement(demande); location.hash = hash; };
    this.el.querySelector('button[data-m-etape]')?.addEventListener('click', () => vers('#/entrainement', { type: 'continuer' }));
    this.el.querySelector('[data-m-jouer]').addEventListener('click', () => vers('#/moteur'));
    this.el.querySelector('[data-m-apprendre]').addEventListener('click', () => vers('#/entrainement', { type: 'zone', zone: 'apprendre' }));
    this.el.querySelector('[data-m-rush]').addEventListener('click', () => vers('#/entrainement', { type: 'rush' }));
    this.el.querySelector('[data-m-repertoire]').addEventListener('click', () => vers('#/repertoire'));
    this.el.querySelector('[data-m-decouvrir]').addEventListener('click', () => vers('#/decouvrir'));
  }
}
