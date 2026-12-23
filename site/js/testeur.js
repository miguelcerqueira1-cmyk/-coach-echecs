// Page cachée « Testeur » (#/testeur, 21 déc., demande de l'utilisateur) : aucun lien dans l'appli. Chaque bouton
// efface la progression de l'appareil (les secrets, la formule Pro et la langue sont gardés) puis place le joueur
// directement à l'endroit voulu : un monde, une étape du parcours débutant, un joueur confirmé, Miguel débloqué.
// Ne donne JAMAIS la formule Pro.
import { langue } from './i18n.js';
import { SECRETS } from './transfer.js';
import { MONDES, COURS, KEY as KEY_MONDES } from './mondes-core.js';
import { ETAPES, KEY as KEY_DEBUTANT, NB_PROBLEMES } from './debutant-core.js';
import { VERSIONS, KEY as KEY_MIGUEL } from './miguel-core.js';
import { normaliserProfil, charger as chargerRoutine, enregistrer as enregistrerRoutine } from './routine-core.js';
import { PROVISOIRE } from './questions-core.js';

const L = (fr, en) => (langue() === 'en' ? en : fr);
const P = 'coach-echecs:';
const GARDER = [...SECRETS, `${P}pro`, `${P}appareil`, `${P}langue`, `${P}essai-v1`, `${P}installation-v1`];
const jour = (decalage = 0) => { const d = new Date(Date.now() + decalage * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const ecrire = (k, v) => localStorage.setItem(P + k, JSON.stringify(v));

export function toutEffacer(store = localStorage) {
  const cles = [];
  for (let i = 0; i < store.length; i++) { const k = store.key(i); if (k?.startsWith(P) && !GARDER.includes(k)) cles.push(k); }
  cles.forEach((k) => store.removeItem(k));
}

// Pas de bulles d'aide ni de visite guidée : le testeur va droit au but.
function sansBulles() { ecrire('bulles-v1', { actif: false, off: true, vues: [] }); localStorage.setItem(`${P}visite`, 'faite'); }

// Mondes : ceux d'avant réussis (cours à 3 étoiles, révision lointaine) ; `tousCours` = cours du monde n faits aussi.
export function etatMondes(n, { tousCours = false, fini = false } = {}) {
  const f = { etoiles: 3, fait: jour(-3), prochaine: '2099-01-01', reussites: 0 };
  const cours = {}; const examens = {}; const examensExos = {};
  for (const m of MONDES) {
    const avant = fini || m.n < n;
    if (avant || (m.n === n && tousCours)) for (const c of COURS[m.n] || []) cours[`${m.n}:${c.id}`] = f;
    if (avant) { examens[m.n] = true; examensExos[m.n] = true; }
  }
  const finis = Object.keys(examens).length;
  return { actif: !fini, introVue: true, cours, examens, examensExos, fini, rangeeVue: Math.min(8, 2 + finis) };
}

// Joueur qui a fait le questionnaire (sans y repasser).
function joueur({ debutant, ids }) {
  ecrire('mon-repertoire', { ids, auto: !!debutant, at: new Date().toISOString() });
  const d = chargerRoutine();
  d.profil = normaliserProfil({ ...PROVISOIRE, objectif: debutant ? 'bases' : 'points' });
  d.niveau = debutant ? 'easiest' : 'easier';
  enregistrerRoutine(d);
  if (debutant) ecrire('parcours-v1', { propose: true });
  const reg = JSON.parse(localStorage.getItem(`${P}reglages:v1`) || '{}');
  ecrire('reglages:v1', { ...reg, level: debutant ? 'debutant' : 'intermediaire' });
  // Niveau 0 à 4 (prefs-core) : 400–600 pour un débutant, 800–1200 pour un joueur confirmé.
  ecrire('prefs-v1', { level: debutant ? 1 : 3, intent: debutant ? 'pieces' : 'gagner', showTechnicalDetails: false, calibratedAt: new Date().toISOString() });
  if (!debutant) ecrire('mondes-v1', { actif: false, introVue: true, cours: {}, examens: {} });
}

// Parcours débutant : étapes d'avant réussies ; étape visée au temps voulu (idee | pb | match).
export function etatDebutant(id, temps = 'idee') {
  const d = { idee: {}, pb: {}, match: {} };
  for (const e of ETAPES) {
    const avant = id === 'fini' || ETAPES.findIndex((x) => x.id === e.id) < ETAPES.findIndex((x) => x.id === id);
    const ici = e.id === id;
    if (avant || (ici && temps !== 'idee')) d.idee[e.id] = true;
    if (avant || (ici && temps === 'match')) d.pb[e.id] = Array.from({ length: NB_PROBLEMES }, (_, i) => `testeur${i}`);
    if (avant) d.match[e.id] = { etoiles: 3, ok: true, date: jour(-1) };
  }
  return d;
}

const partiesMiguel = () => [4, 3, 3, 2, 1, 2, 0, 1, 0].map((n, i) => ({ d: jour(i - 9), n, c: 20 + i }));

export class TesteurPage {
  constructor({ el }) { this.el = el; }

  aller(hash, faire) {
    toutEffacer();
    faire?.();
    location.hash = hash;
    location.reload();
  }

  show() {
    const b = (id, txt) => `<button type="button" class="small-btn" data-t="${id}">${txt}</button>`;
    const monde = (m) => `<li><strong>${m.n}. ${m.titre[langue() === 'en' ? 1 : 0]}</strong>
      <span class="actions">${b(`m${m.n}`, L('Début', 'Start'))}${b(`mx${m.n}`, L('Tous les cours + examen', 'All lessons + exam'))}</span></li>`;
    this.el.innerHTML = `<div class="card testeur">
      <h1>${L('Testeur', 'Tester')}</h1>
      <p class="small muted">${L('Page cachée pour tester. Chaque bouton efface ta progression sur cet appareil (pas ta formule Pro) et t’emmène directement au bon endroit.', 'Hidden page for testing. Each button erases your progress on this device (not your Pro plan) and takes you straight to the right place.')}</p>
      <h2>${L('Départ', 'Start')}</h2>
      <p class="actions">${b('zero', L('Nouveau visiteur (tout effacer)', 'New visitor (erase everything)'))}${b('questionnaire', L('Questionnaire de départ', 'Starting questionnaire'))}</p>
      <h2>${L('Apprendre à jouer (mondes)', 'Learn to play (worlds)')}</h2>
      <ul class="testeur-liste">${MONDES.map(monde).join('')}</ul>
      <p class="actions">${b('mfini', L('Les 5 mondes finis → questionnaire', 'All 5 worlds done → questionnaire'))}${b('mjour', L('Après les mondes : « Monde sans faute » du jour', 'After the worlds: today’s “flawless world”'))}</p>
      <h2>${L('Parcours débutant', 'Beginner path')}</h2>
      <label class="small">${L('Étape', 'Step')}
        <select data-t-etape>${ETAPES.map((e, i) => `<option value="${e.id}">${i + 1}. ${e.titre}</option>`).join('')}</select></label>
      <p class="actions">${b('pidee', L('L’idée', 'The idea'))}${b('ppb', L('Les problèmes', 'The puzzles'))}${b('pmatch', L('Le match', 'The match'))}</p>
      <p class="actions">${b('pfini', L('Parcours fini', 'Path finished'))}</p>
      <h2>${L('Joueur confirmé', 'Experienced player')}</h2>
      <p class="actions">${b('confirme', L('Routine du jour, 3 leçons faites', 'Daily routine, 3 lessons done'))}${b('miguel', L('Miguel : 6 versions + 9 parties', 'Miguel: 6 versions + 9 games'))}</p>
    </div>`;
    const etape = () => this.el.querySelector('[data-t-etape]').value;
    const actions = {
      zero: () => this.aller('#/maison'),
      questionnaire: () => this.aller('#/ouvertures', sansBulles),
      mfini: () => this.aller('#/ouvertures', () => { sansBulles(); ecrire(KEY_MONDES.slice(P.length), { ...etatMondes(6, { fini: true }), actif: false }); }),
      mjour: () => this.aller('#/maison', () => { sansBulles(); joueur({ debutant: false, ids: ['londres', 'ck'] }); ecrire(KEY_MONDES.slice(P.length), { ...etatMondes(6, { fini: true }), actif: false }); }),
      pidee: () => this.parcours(etape(), 'idee'),
      ppb: () => this.parcours(etape(), 'pb'),
      pmatch: () => this.parcours(etape(), 'match'),
      pfini: () => this.parcours('fini'),
      confirme: () => this.aller('#/maison', () => {
        sansBulles(); joueur({ debutant: false, ids: ['londres', 'ck'] });
        const t = Date.now() - 864e5;
        ecrire('progression-v1', { cours: Object.fromEntries(['lon-classique', 'lon-db6', 'ck-avance-short'].map((id) => [id, { vue: t, n: 1 }])) });
      }),
      miguel: () => this.aller('#/entrainement', () => {
        sansBulles(); joueur({ debutant: false, ids: ['londres', 'ck'] });
        ecrire(KEY_MIGUEL.slice(P.length), { tenues: Object.fromEntries(VERSIONS.map((v) => [v.id, jour(-1)])), parties: partiesMiguel() });
        sessionStorage.setItem('testeur-jouer', '1');
      }),
    };
    for (const m of MONDES) {
      actions[`m${m.n}`] = () => this.aller(`#/regles/${m.n}`, () => { sansBulles(); ecrire(KEY_MONDES.slice(P.length), etatMondes(m.n)); });
      actions[`mx${m.n}`] = () => this.aller(`#/regles/${m.n}`, () => { sansBulles(); ecrire(KEY_MONDES.slice(P.length), etatMondes(m.n, { tousCours: true })); });
    }
    this.el.querySelectorAll('[data-t]').forEach((x) => x.addEventListener('click', () => actions[x.dataset.t]?.()));
  }

  parcours(id, temps) {
    this.aller(id === 'fini' ? '#/parcours' : `#/parcours/${id}`, () => {
      sansBulles();
      joueur({ debutant: true, ids: ['londres', 'scandinave'] });
      ecrire(KEY_DEBUTANT.slice(P.length), etatDebutant(id, temps));
    });
  }
}
