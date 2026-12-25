// Page « Ma progression » (#/progression) : classements Lichess (historique public) et Chess.com
// (classement actuel + parties importées), routine sur 4 semaines, chiffres de l'entraînement.
import {
  seriesLichess, seriesParties, statsChessCom, chargerClassements, routineParSemaine, tendance, cheminCourbe,
} from './progression-core.js';
import { charger as chargerRoutine, blocsDuJour, profilDe, jour } from './routine-core.js';
import { loadProgress, vraiesErreurs, dashboard, chargerRevision } from './progress.js';
import { echelleHtml, carteRangHtml } from './rangs.js';
import { initialiser as initXp, enregistrer as enregistrerXp, xpDuJour, BADGES, OBJECTIFS } from './succes-core.js';
import { filtrerData, REPERTOIRES } from './mon-repertoire.js';
import { chargerFinales } from './finales.js';
import FINALES from '../data/finales.js';
import { lire as lireObjectif, ecrire as ecrireObjectif, creer as creerObjectif, avancement, coteDe, PERFS_OBJECTIF } from './objectif-core.js';
import { lire as lireRappels, ecrire as ecrireRappels, capacite, heureValide } from './rappels-core.js';
import { environnement, activerNotifications, synchroniser as synchroniserRappels } from './rappels.js';
import { langue, pl } from './i18n.js';
import { progresHtml } from './progres.js';
import { chargerRepertoire } from './repertoire-data.js';
const L = (fr, en) => (langue() === 'en' ? en : fr);

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const PERIODES = [[182, L('6 mois', '6 months')], [365, L('1 an', '1 year')], [0, L('Tout', 'All')]];
const signe = (d) => (d == null ? '—' : `${d > 0 ? '▲ +' : d < 0 ? '▼ −' : '= '}${Math.abs(d)}`);
const cls = (d) => (d == null || d === 0 ? '' : d > 0 ? 'ok-text' : 'error-text');

export class ProgressionPage {
  constructor({ el, client }) {
    this.el = el;
    this.client = client;
    this.periode = 182;
    this.onglet = 'progres'; // Profil allégé (25 déc.) : progres | rang | objectifs
    this.lichess = null; // { etat, series, erreur }
    this.chesscom = null;
  }

  pseudos() {
    try { const p = JSON.parse(localStorage.getItem('coach-echecs:mes-parties') || '{}'); return { lichess: (p.lichess || '').trim(), chesscom: (p.chesscom || '').trim() }; } catch { return { lichess: '', chesscom: '' }; }
  }

  show() {
    const m = (location.hash || '').match(/^#\/progression\/(progres|rang|objectifs)/);
    if (m) this.onglet = m[1];
    if (!this.data) {
      // Maîtrise par ouverture (même calcul que l'Entraînement) : répertoire des ouvertures choisies.
      chargerRepertoire().then((j) => { this.data = filtrerData(j); this.render(); }).catch(() => {});
    }
    const { lichess, chesscom } = this.pseudos();
    if (lichess && this.lichess?.pseudo !== lichess) this.chargerLichess(lichess);
    if (chesscom && this.chesscom?.pseudo !== chesscom) this.chargerChessCom(chesscom);
    this.render();
  }

  async chargerLichess(pseudo) {
    this.lichess = { pseudo, etat: 'chargement' };
    try {
      const r = await this.client.queue.run(`https://lichess.org/api/user/${encodeURIComponent(pseudo)}/rating-history`, { headers: { accept: 'application/json' } });
      if (!r.res.ok) throw new Error(r.res.status === 404 ? L('compte introuvable', 'account not found') : L(`erreur ${r.res.status}`, `error ${r.res.status}`));
      this.lichess = { pseudo, etat: 'ok', series: seriesLichess(await r.res.json()) };
    } catch (e) {
      this.lichess = { pseudo, etat: 'erreur', erreur: e.message };
    }
    this.render();
  }

  async chargerChessCom(pseudo) {
    this.chesscom = { pseudo, etat: 'chargement' };
    try {
      const r = await fetch(`https://api.chess.com/pub/player/${encodeURIComponent(pseudo.toLowerCase())}/stats`);
      if (!r.ok) throw new Error(r.status === 404 ? L('compte introuvable', 'account not found') : L(`erreur ${r.status}`, `error ${r.status}`));
      this.chesscom = { pseudo, etat: 'ok', stats: statsChessCom(await r.json()) };
    } catch (e) {
      this.chesscom = { pseudo, etat: 'erreur', erreur: /fetch|network/i.test(e.message) ? L('Chess.com injoignable', 'Chess.com unreachable') : e.message };
    }
    this.render();
  }

  courbe(serie) {
    const lim = this.periode ? Date.now() - this.periode * 86400000 : 0;
    const pts = serie.points.filter((p) => p.t >= lim);
    if (pts.length < 2) return `<p class="muted tiny">${L('Pas assez de parties sur la période pour tracer une courbe.', 'Not enough games in this period to draw a curve.')}</p>`;
    const rs = pts.map((p) => p.r);
    return `<svg class="prog-courbe" viewBox="0 0 300 70" preserveAspectRatio="none" role="img" aria-label="${L(`Évolution du classement ${esc(serie.nom)}`, `${esc(serie.nom)} rating history`)}"><path d="${cheminCourbe(pts)}" /></svg>
      <p class="muted tiny prog-bornes"><span>${new Date(pts[0].t).toLocaleDateString(L('fr-FR', 'en-GB'), { month: 'short', year: 'numeric' })} · ${pts[0].r}</span><span>min ${Math.min(...rs)} · max ${Math.max(...rs)}</span><span>${pts.at(-1).r}</span></p>`;
  }

  carteSerie(s) {
    return `<div class="prog-serie"><h4>${esc(s.nom)} <span class="prog-actuel">${s.actuel ?? '—'}</span></h4>
      <p class="small">${L('30 jours :', '30 days:')} <strong class="${cls(s.d30)}">${signe(s.d30)}</strong> · ${L('90 jours :', '90 days:')} <strong class="${cls(s.d90)}">${signe(s.d90)}</strong>${s.max ? ` · ${L('record', 'peak')} ${s.max}` : ''}</p>
      ${this.courbe(s)}</div>`;
  }

  lichessHtml() {
    const { lichess: pseudo } = this.pseudos();
    if (!pseudo) return L('<p class="small muted">Indique ton pseudo Lichess (ou connecte-toi) dans <a href="#/parties">Mes parties</a> pour voir ta courbe.</p>', '<p class="small muted">Enter your Lichess username (or log in) in <a href="#/parties">My games</a> to see your curve.</p>');
    const l = this.lichess;
    if (!l || l.etat === 'chargement') return `<p class="state small"><span class="spinner"></span> ${L('Chargement de ton historique Lichess…', 'Loading your Lichess history…')}</p>`;
    if (l.etat === 'erreur') return `<p class="small error-text">${L('Lichess :', 'Lichess:')} ${esc(l.erreur)}.</p>`;
    if (!l.series.length) return `<p class="small muted">${L('Aucune partie classée sur ce compte.', 'No rated games on this account.')}</p>`;
    return l.series.slice(0, 3).map((s) => this.carteSerie(s)).join('');
  }

  chessComHtml() {
    const { chesscom: pseudo } = this.pseudos();
    if (!pseudo) return L('<p class="small muted">Indique ton pseudo Chess.com dans <a href="#/parties">Mes parties</a>.</p>', '<p class="small muted">Enter your Chess.com username in <a href="#/parties">My games</a>.</p>');
    const c = this.chesscom;
    const series = seriesParties(chargerClassements(), 'Chess.com');
    const stats = c?.etat === 'ok' && c.stats.length
      ? `<ul class="prog-stats">${c.stats.map((s) => `<li><strong>${esc(s.nom)}</strong> : ${s.actuel}${s.max ? ` <span class="muted">(${L('record', 'peak')} ${s.max})</span>` : ''}${s.bilan ? ` <span class="muted tiny">· ${L(`${s.bilan.v} V / ${s.bilan.n} N / ${s.bilan.d} D`, `${s.bilan.v} W / ${s.bilan.n} D / ${s.bilan.d} L`)}</span>` : ''}</li>`).join('')}</ul>`
      : c?.etat === 'erreur' ? `<p class="small error-text">${L('Chess.com :', 'Chess.com:')} ${esc(c.erreur)}.</p>` : `<p class="state small"><span class="spinner"></span> ${L('Chargement…', 'Loading…')}</p>`;
    const courbes = series.length
      ? series.slice(0, 2).map((s) => this.carteSerie(s)).join('')
      : `<p class="muted tiny">${L('Chess.com ne donne pas l’historique de ton classement : la courbe se construit avec les parties que tu charges dans Mes parties.', 'Chess.com doesn’t provide your rating history: the curve is built from the games you load in My games.')}</p>`;
    return `${stats}${courbes}`;
  }

  routineHtml() {
    const data = chargerRoutine();
    const profil = profilDe(data);
    const sem = routineParSemaine(data.jours, (d) => blocsDuJour(d, profil).blocs.length, jour());
    const t = (champ, plus, nom) => {
      const v = tendance(sem, champ, plus);
      return v ? `<li>${nom} : <strong class="${v === 'mieux' ? 'ok-text' : v === 'moins bien' ? 'error-text' : ''}">${v === 'mieux' ? L('↗ en progrès', '↗ improving') : v === 'moins bien' ? L('↘ en baisse', '↘ declining') : L('→ stable', '→ stable')}</strong></li>` : '';
    };
    const v = (x) => (x == null ? '—' : String(x).replace('.', ','));
    const tendances = [t('problemes', true, L('Problèmes réussis', 'Puzzles solved')), t('menaces', false, L('Menaces ratées', 'Missed threats')), t('temps', false, L('Blitz perdus au temps', 'Blitz games lost on time'))].join('');
    return `<table class="routine-table prog-table"><thead><tr><th>${L('Semaine', 'Week')}</th><th>${L('Jours actifs', 'Active days')}</th><th>${L('Complets', 'Complete')}</th><th>${L('Problèmes /10', 'Puzzles /10')}</th><th>${L('Menaces ratées', 'Missed threats')}</th><th>${L('Au temps', 'On time')}</th></tr></thead>
      <tbody>${sem.map((s, i) => `<tr><td>${i === sem.length - 1 ? L('Cette semaine', 'This week') : L(`Il y a ${sem.length - 1 - i} sem.`, `${sem.length - 1 - i} wk ago`)}</td><td>${s.actifs}/7</td><td>${s.complets}</td><td>${v(s.problemes)}</td><td>${v(s.menaces)}</td><td>${v(s.temps)}</td></tr>`).join('')}</tbody></table>
      ${tendances ? `<ul class="small">${tendances}</ul>` : `<p class="muted tiny">${L('Remplis tes chiffres du soir dans ton plan du jour : les tendances apparaîtront ici.', 'Fill in your evening numbers in the routine: trends will appear here.')}</p>`}`;
  }

  entrainementHtml() {
    const p = loadProgress();
    const f = chargerFinales();
    const apprises = Object.keys(p.cours || {}).length;
    const finales = FINALES.filter((x) => f[x.id]?.ok).length;
    const corrigees = (p.sorties || []).filter((x) => x.corrige).length;
    const aCorriger = vraiesErreurs(p).length;
    return `<div class="prog-chiffres">
      <div><span class="hub-big">${apprises}</span><span class="muted small">${L(pl(apprises, 'variante apprise', 'variantes apprises'), pl(apprises, 'line learned', 'lines learned'))}</span></div>
      <div><span class="hub-big">${finales}/${FINALES.length}</span><span class="muted small">${L('finales réussies', 'endgames passed')}</span></div>
      <div><span class="hub-big">${corrigees}</span><span class="muted small">${L(pl(corrigees, 'position de mes parties corrigée', 'positions de mes parties corrigées'), pl(corrigees, 'position from my games fixed', 'positions from my games fixed'))}${aCorriger ? ` · ${aCorriger} ${L('à faire', 'to do')}` : ''}</span></div>
    </div>`;
  }

  // ---------- 🎯 Objectif de cote ----------
  // Cote actuelle d'un site et d'une cadence (null si pas encore chargée ou inconnue).
  coteActuelle(site, perf) {
    if (site === 'lichess') return this.lichess?.etat === 'ok' ? coteDe(this.lichess.series, perf) : null;
    return this.chesscom?.etat === 'ok' ? coteDe(this.chesscom.stats, perf) : null;
  }

  objectifHtml() {
    const o = lireObjectif();
    const ps = this.pseudos();
    const nomSite = { lichess: 'Lichess', chesscom: 'Chess.com' };
    const nomPerf = { blitz: 'Blitz', rapid: L('Rapide', 'Rapid'), bullet: 'Bullet' };
    if (o && !this.editObjectif) {
      const a = avancement(o, this.coteActuelle(o.site, o.perf));
      const titre = `${nomPerf[o.perf]} ${nomSite[o.site]}`;
      const corps = a
        ? `<p class="prog-objectif-ligne"><span>${L('Départ', 'Start')} <strong>${a.depart}</strong></span><span>${L('Aujourd’hui', 'Today')} <strong class="${a.gagne > 0 ? 'ok-text' : a.gagne < 0 ? 'error-text' : ''}">${a.actuel}</strong></span><span>${L('Objectif', 'Goal')} <strong>${a.cible}</strong></span></p>
          <div class="xp-bar obj" role="img" aria-label="${L(`${a.pct} % du chemin`, `${a.pct}% of the way`)}"><span style="width:${a.pct}%"></span></div>
          <p class="small">${a.atteint ? L('🎉 <strong>Objectif atteint !</strong> Fixe-toi le suivant quand tu veux.', '🎉 <strong>Goal reached!</strong> Set the next one whenever you like.') : L(`Encore <strong>${a.reste} ${pl(a.reste, 'point', 'points')}</strong> : ${signe(a.gagne)} depuis le ${esc(new Date(o.debut).toLocaleDateString('fr-FR'))}.`, `<strong>${a.reste} ${pl(a.reste, 'point', 'points')}</strong> to go: ${signe(a.gagne)} since ${esc(new Date(o.debut).toLocaleDateString('en-GB'))}.`)}</p>`
        : `<p class="small muted">${L(`Cote ${titre} en cours de chargement (ou pseudo manquant dans Mes parties). Objectif : ${o.cible}, départ ${o.depart}.`, `${titre} rating loading (or username missing in My games). Goal: ${o.cible}, start ${o.depart}.`)}</p>`;
      return `<h3>🎯 ${L('Mon objectif', 'My goal')} · ${esc(titre)}</h3>${corps}
        <div class="actions"><button type="button" data-obj-modifier>${L('Changer d’objectif', 'Change goal')}</button><button type="button" class="link-btn" data-obj-suppr>${L('Supprimer', 'Delete')}</button></div>
        <p class="muted tiny">${L('Cote lue sur le site (historique public Lichess, classement actuel Chess.com) : aucune prévision.', 'Rating read from the site (Lichess public history, current Chess.com rating): no forecast.')}</p>`;
    }
    const sites = ['lichess', 'chesscom'].filter((x) => ps[x]);
    if (!sites.length) return `<h3>🎯 ${L('Mon objectif de classement', 'My rating goal')}</h3>${L('<p class="small muted">Indique ton pseudo Lichess ou Chess.com dans <a href="#/parties">Mes parties</a> : l’appli suivra ta vraie cote jusqu’à ton objectif.</p>', '<p class="small muted">Enter your Lichess or Chess.com username in <a href="#/parties">My games</a>: the app will follow your real rating up to your goal.</p>')}`;
    const f = this.formObjectif ||= { site: o?.site && sites.includes(o.site) ? o.site : sites[0], perf: o?.perf || 'blitz' };
    if (!sites.includes(f.site)) f.site = sites[0];
    const actuel = this.coteActuelle(f.site, f.perf);
    return `<h3>🎯 ${L('Mon objectif de cote', 'My rating goal')}</h3>
      <p class="small">${L('Choisis un but : l’appli suit ta vraie cote jusqu’à ce que tu l’atteignes.', 'Choose a goal: the app follows your real rating until you reach it.')}</p>
      <label class="row">${L('Site', 'Site')} <select data-obj-site>${sites.map((x) => `<option value="${x}" ${x === f.site ? 'selected' : ''}>${nomSite[x]}</option>`).join('')}</select></label>
      <label class="row">${L('Cadence', 'Time control')} <select data-obj-perf>${PERFS_OBJECTIF.map((x) => `<option value="${x}" ${x === f.perf ? 'selected' : ''}>${nomPerf[x]}</option>`).join('')}</select></label>
      <p class="small">${actuel != null ? L(`Ta cote actuelle : <strong data-obj-actuel>${actuel}</strong>`, `Your current rating: <strong data-obj-actuel>${actuel}</strong>`) : L('<span class="muted">Pas encore de classement ici : joue une partie classée sur ce site.</span>', '<span class="muted">No rating here yet: play a rated game on this site.</span>')}</p>
      <label class="row">${L('Objectif', 'Goal')} <input type="number" inputmode="numeric" data-obj-cible min="100" max="3500" step="10" value="${actuel != null ? Math.ceil((actuel + 100) / 50) * 50 : ''}"></label>
      <div class="actions"><button type="button" class="primary" data-obj-fixer ${actuel == null ? 'disabled' : ''}>${L('Fixer mon objectif', 'Set my goal')}</button>${o ? `<button type="button" data-obj-annuler>${L('Annuler', 'Cancel')}</button>` : ''}</div>
      <p class="error-text small" data-obj-err role="alert"></p>`;
  }

  bindObjectif() {
    const q = (x) => this.el.querySelector(x);
    q('[data-obj-modifier]')?.addEventListener('click', () => { this.editObjectif = true; this.render(); });
    q('[data-obj-annuler]')?.addEventListener('click', () => { this.editObjectif = false; this.render(); });
    q('[data-obj-suppr]')?.addEventListener('click', () => { ecrireObjectif(null); this.editObjectif = false; this.render(); });
    q('[data-obj-site]')?.addEventListener('change', (e) => { this.formObjectif.site = e.target.value; this.render(); });
    q('[data-obj-perf]')?.addEventListener('change', (e) => { this.formObjectif.perf = e.target.value; this.render(); });
    q('[data-obj-fixer]')?.addEventListener('click', () => {
      const f = this.formObjectif;
      try {
        ecrireObjectif(creerObjectif({ ...f, cible: q('[data-obj-cible]').value, actuel: this.coteActuelle(f.site, f.perf) }));
        this.editObjectif = false;
        this.render();
      } catch {
        q('[data-obj-err]').textContent = L('Choisis un objectif plus haut que ta cote actuelle.', 'Choose a goal higher than your current rating.');
      }
    });
  }

  // ---------- 🔔 Rappel quotidien ----------
  rappelsHtml() {
    const c = lireRappels();
    const env = environnement();
    const cap = capacite(env);
    const etat = !c.actif ? ''
      : cap === 'ios-navigateur' ? L('Sur iPhone, les notifications ne marchent que dans l’appli installée sur l’écran d’accueil (⚙ Réglages → « 📲 Comment installer l’appli »). Ici, le rappel s’affiche quand tu ouvres l’appli.', 'On iPhone, notifications only work in the app installed on the home screen (⚙ Settings → “📲 How to install the app”). Here, the reminder shows when you open the app.')
        : cap === 'aucune' ? L('Ce navigateur n’envoie pas de notifications : le rappel s’affiche quand tu ouvres l’appli.', 'This browser doesn’t send notifications: the reminder shows when you open the app.')
          : env.permission === 'granted' ? L('✔ Notifications autorisées. Appli fermée, le téléphone choisit le moment exact du passage (souvent un peu après l’heure) ; appli ouverte, le rappel s’affiche en haut de la page.', '✔ Notifications allowed. With the app closed, the phone picks the exact moment (often a bit after the time); with the app open, the reminder shows at the top of the page.')
            : env.permission === 'denied' ? L('Notifications bloquées pour ce site (réglages du navigateur) : le rappel s’affiche quand tu ouvres l’appli.', 'Notifications are blocked for this site (browser settings): the reminder shows when you open the app.')
              : '';
    return `<h3>🔔 ${L('Rappel quotidien', 'Daily reminder')}</h3>
      <p class="small">${L('Un rappel par jour à l’heure choisie, seulement si tu ne t’es pas encore entraîné ce jour-là.', 'One reminder a day at the time you choose, only if you haven’t trained yet that day.')}</p>
      <p><label class="check"><input type="checkbox" data-rappel-actif ${c.actif ? 'checked' : ''}> ${L('Activer le rappel', 'Turn on the reminder')}</label></p>
      <label class="row">${L('Heure', 'Time')} <input type="time" data-rappel-heure value="${esc(c.heure)}" ${c.actif ? '' : 'disabled'}></label>
      ${c.actif && cap === 'notif' && env.permission === 'default' ? `<div class="actions"><button type="button" class="primary" data-rappel-notif>${L('Autoriser les notifications', 'Allow notifications')}</button></div>` : ''}
      ${etat ? `<p class="small muted" data-rappel-etat>${etat}</p>` : ''}
      <p class="muted tiny">${L('Réglage propre à cet appareil. Rien n’est envoyé à un serveur.', 'Setting specific to this device. Nothing is sent to a server.')}</p>`;
  }

  bindRappels() {
    const q = (x) => this.el.querySelector(x);
    const maj = (patch) => { ecrireRappels({ ...lireRappels(), ...patch }); synchroniserRappels(); this.render(); };
    q('[data-rappel-actif]')?.addEventListener('change', async (e) => {
      maj({ actif: e.target.checked });
      if (e.target.checked && capacite(environnement()) === 'notif' && Notification.permission === 'default') { await activerNotifications(); this.render(); }
    });
    q('[data-rappel-heure]')?.addEventListener('change', (e) => { if (heureValide(e.target.value)) maj({ heure: e.target.value }); });
    q('[data-rappel-notif]')?.addEventListener('click', async () => { await activerNotifications(); this.render(); });
  }

  // Points (XP), niveau, objectif du jour, badges et petits chiffres (déplacés de S'entraîner, 2026-12).
  pointsHtml() {
    const p = loadProgress();
    const xp = initXp(p);
    const duJour = xpDuJour(xp);
    const nb = Object.keys(xp.badges).length;
    const board = this.data ? dashboard(this.data, chargerRevision(), p) : null;
    const actifs = this.data ? this.data.choisis.filter((id) => this.data.entries.some((e) => e.rep === id)) : [];
    return `${echelleHtml()}<h2>${L('⭐ Mes points et badges', '⭐ My points and badges')}</h2>
      <label class="small muted prog-obj-xp">${L('Objectif de points par jour', 'Daily points goal')} <select data-objectif>${OBJECTIFS.map((o) => `<option value="${o}" ${o === xp.objectif ? 'selected' : ''}>${o} XP</option>`).join('')}</select></label>
      ${board ? `<div class="hub-stats" data-prog-chiffres>
        ${actifs.map((id) => `<div><span class="hub-big">${board.byRep[id].pct} %</span><span class="muted small">${esc(REPERTOIRES[id].titre)}</span></div>`).join('')}
        <div><span class="hub-big">${actifs.reduce((a, id) => a + board.byRep[id].due, 0)}</span><span class="muted small">${L(pl(actifs.reduce((a, id) => a + board.byRep[id].due, 0), 'position à revoir', 'positions à revoir'), pl(actifs.reduce((a, id) => a + board.byRep[id].due, 0), 'position to review', 'positions to review'))}</span></div>
      </div>` : ''}
      <details class="badges" data-badges><summary class="small"><strong>${L(`🏅 Mes badges (${nb} / ${BADGES.length})`, `🏅 My badges (${nb} / ${BADGES.length})`)}</strong></summary>
        <div class="badges-grid">${BADGES.map(([id, ico, nom]) => `<div class="badge-item ${xp.badges[id] ? 'obtenu' : ''}" title="${esc(L(nom[0], nom[1]))}"><span class="badge-ico">${xp.badges[id] ? ico : '🔒'}</span><span class="tiny">${esc(L(nom[0], nom[1]))}</span></div>`).join('')}</div>
        <p class="tiny muted">${L('Les points (XP) se gagnent en s’entraînant : ligne réussie 10, punition trouvée 10, leçon 20, erreur de partie corrigée 15, problème 5, finale 15, problème du Sprint tactique 2, partie contre Miguel 10 (20 si tu gagnes), Teste ton ouverture réussi 10.', 'Points (XP) are earned by training: line passed 10, punishment found 10, lesson 20, game mistake fixed 15, puzzle 5, endgame 15, Tactics Sprint puzzle 2, game against Miguel 10 (20 if you win), Test your opening passed 10.')}</p>
      </details>`;
  }

  // Nouveau joueur (rien fait, aucun pseudo) : pas de cartes à 0, une phrase « tes progrès apparaîtront ici »
  // (2026-12-03, maquette https://claude.ai/artifact/Dp19xwa7M9dvriTnzQCQmd).
  nouveau() {
    const p = loadProgress();
    const ps = this.pseudos();
    const jours = Object.values(chargerRoutine().jours || {});
    return !initXp(p).total && !Object.keys(p.cours || {}).length && !ps.lichess && !ps.chesscom && !jours.some((j) => j?.faits?.length);
  }

  // Série de cote en ligne pour l'onglet « Parties » : Lichess (historique public), sinon Chess.com (parties chargées).
  enLigne() {
    const l = this.lichess?.etat === 'ok' ? this.lichess.series?.[0] : null;
    if (l?.points?.length >= 2) return { nom: `Lichess ${l.nom}`, points: l.points };
    const c = seriesParties(chargerClassements(), 'Chess.com')[0];
    return c?.points?.length >= 2 ? { nom: `Chess.com ${c.nom}`, points: c.points } : null;
  }

  progresHtml() { return progresHtml({ onglet: this.ongletProgres, enLigne: this.enLigne() }); }

  bindProgres() {
    this.el.querySelectorAll('[data-pg-onglet]').forEach((b) => b.addEventListener('click', () => {
      this.ongletProgres = b.dataset.pgOnglet;
      const sec = this.el.querySelector('[data-progres]');
      const tmp = document.createElement('div');
      tmp.innerHTML = this.progresHtml();
      sec.replaceWith(tmp.firstElementChild);
      this.bindProgres();
    }));
  }

  // En haut du Profil : rang, série de jours, objectif du jour (3 chiffres, le reste dans les onglets).
  resumeHtml() {
    const p = loadProgress();
    const xp = initXp(p);
    const duJour = xpDuJour(xp);
    const serie = this.data ? dashboard(this.data, chargerRevision(), p).streak : 0;
    return `<section class="prog-resume" data-prog-resume>
      ${carteRangHtml(xp.total)}
      <div class="prog-resume-chiffres">
        <div><span class="hub-big">🔥 ${serie}</span><span class="small muted">${L(pl(serie, 'jour d’affilée', 'jours d’affilée'), pl(serie, 'day in a row', 'days in a row'))}</span></div>
        <div data-xp-objectif><span class="hub-big ${duJour >= xp.objectif ? 'ok-text' : ''}">${duJour} / ${xp.objectif} XP${duJour >= xp.objectif ? ' ✔' : ''}</span><span class="small muted">${L('objectif du jour', 'daily goal')}</span>
          <div class="xp-bar obj"><span style="width:${Math.min(100, Math.round((100 * duJour) / xp.objectif))}%"></span></div></div>
      </div></section>`;
  }

  ongletHtml() {
    const ps = this.pseudos();
    if (this.onglet === 'rang') return `<section class="card" data-prog-points>${this.pointsHtml()}</section>`;
    if (this.onglet === 'objectifs') return `<section class="card" data-prog-objectif>${this.objectifHtml()}</section>
      <section class="card" data-prog-rappels>${this.rappelsHtml()}</section>`;
    const enLigne = ps.lichess || ps.chesscom;
    return `${this.progresHtml()}
      ${enLigne ? `<section class="card"><h2>📈 ${L('Mon classement en ligne', 'My online rating')}</h2>
        <div class="chips" role="group" aria-label="${L('Période des courbes', 'Curve period')}">${PERIODES.map(([k, l]) => `<button type="button" class="chip" data-periode="${k}" aria-pressed="${String(Number(k) === this.periode)}">${l}</button>`).join('')}</div>
        ${ps.lichess ? `<div data-prog-lichess><h3>Lichess · ${esc(ps.lichess)}</h3>${this.lichessHtml()}</div>` : ''}
        ${ps.chesscom ? `<div data-prog-chesscom><h3>Chess.com · ${esc(ps.chesscom)}</h3>${this.chessComHtml()}</div>` : ''}
      </section>` : `<p class="small muted prog-enligne">${L('Tu joues en ligne ? Mets ton pseudo dans <a href="#/parties">Mes parties</a> : ta vraie cote et sa courbe s’afficheront ici.', 'Do you play online? Add your username in <a href="#/parties">My games</a>: your real rating and its curve will show here.')}</p>`}
      <details class="card prog-plus" data-prog-plus><summary><strong>${L('Mes tableaux détaillés', 'My detailed tables')}</strong> <span class="small muted">${L('plans des 4 dernières semaines, entraînement', 'plans over the last 4 weeks, training')}</span></summary>
        <section data-prog-routine><h3>📅 ${L('Mes plans du jour (4 dernières semaines)', 'My daily plans (last 4 weeks)')}</h3>${this.routineHtml()}</section>
        <section data-prog-entrainement><h3>🎯 ${L('Mon entraînement', 'My training')}</h3>${this.entrainementHtml()}</section>
      </details>`;
  }

  render() {
    if (this.nouveau()) {
      this.el.innerHTML = `<div class="progression" data-prog-nouveau>
        ${this.progresHtml()}
        <section class="card"><h3>${L('Tu joues en ligne ?', 'Do you play online?')}</h3><p class="small">${L('Mets ton pseudo dans <a href="#/parties">Mes parties</a> : ta vraie cote et ta courbe s’afficheront ici.', 'Enter your username in <a href="#/parties">My games</a>: your real rating and curve will show here.')}</p></section>
        <section class="card" data-prog-rappels>${this.rappelsHtml()}</section>
        <section class="card prog-aide"><p class="small"><strong>${L('Une question ?', 'A question?')}</strong></p><button type="button" class="small-btn" data-prog-aide>${L('? Aide', '? Help')}</button></section>
      </div>`;
      this.el.querySelector('[data-prog-aide]')?.addEventListener('click', () => window.dispatchEvent(new CustomEvent('ouvrir-aide')));
      this.bindRappels();
      this.bindProgres();
      return;
    }
    const ONGLETS = [['progres', L('Progrès', 'Progress')], ['rang', L('Mon rang', 'My rank')], ['objectifs', L('Objectifs', 'Goals')]];
    this.el.innerHTML = `<div class="progression prog-onglets-page">
      ${this.resumeHtml()}
      <div class="prog-onglets" role="tablist" aria-label="${L('Profil', 'Profile')}">${ONGLETS.map(([k, l]) => `<button type="button" role="tab" class="prog-onglet" data-prog-onglet="${k}" aria-selected="${k === this.onglet}">${l}</button>`).join('')}</div>
      <div class="prog-panneau" role="tabpanel">${this.ongletHtml()}</div>
    </div>`;
    this.el.querySelectorAll('[data-prog-onglet]').forEach((b) => b.addEventListener('click', () => { this.onglet = b.dataset.progOnglet; try { history.replaceState(null, '', `#/progression/${this.onglet}`); } catch { /* rien */ } this.render(); }));
    this.el.querySelector('[data-rang-carte]')?.addEventListener('click', (ev) => { ev.preventDefault(); this.onglet = 'rang'; this.render(); });
    this.el.querySelectorAll('[data-periode]').forEach((b) => b.addEventListener('click', () => { this.periode = Number(b.dataset.periode); this.render(); }));
    this.el.querySelector('[data-prog-aide]')?.addEventListener('click', () => window.dispatchEvent(new CustomEvent('ouvrir-aide')));
    this.el.querySelector('[data-objectif]')?.addEventListener('change', (ev) => {
      const d = initXp(loadProgress());
      d.objectif = Number(ev.target.value) || 50;
      enregistrerXp(d);
      this.render();
    });
    this.bindObjectif();
    this.bindRappels();
    this.bindProgres();
  }
}
