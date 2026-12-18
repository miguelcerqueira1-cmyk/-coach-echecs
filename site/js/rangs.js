// Rangs du Pion au Roi (affichage) : carte de l'Accueil, échelle du Profil, écran « Tu passes … » (pièce en verre,
// une seule fois par marche, montré quand on change de page : à la fin de l'exercice qui fait monter).
import { langue } from './i18n.js';
import { initialiser as initXp } from './succes-core.js';
import { loadProgress } from './progress.js';
import { rang, PIECES, MARCHES, nomMarche, moyenne7, estimation, aFeter, lireVu, ecrireVu } from './rangs-core.js';

const L = (fr, en) => (langue() === 'en' ? en : fr);
const lg = () => langue();
const img = (id) => `./pieces/verre/w${id}.webp`;
const nombre = (n) => Math.round(n).toLocaleString(lg() === 'en' ? 'en-US' : 'fr-FR');

export function xpTotal() {
  try { return initXp(loadProgress()).total || 0; } catch { return 0; }
}

// Accueil : petite carte au-dessus des boutons. Un appui ouvre « Mes rangs » (Profil).
export function carteRangHtml(total = xpTotal()) {
  const r = rang(total);
  const nom = nomMarche(r, lg());
  const suite = r.suivante
    ? L(`Encore <b>${nombre(r.reste)} points</b> avant ${nomMarche(r.suivante, 'fr')}`, `<b>${nombre(r.reste)} points</b> to ${nomMarche(r.suivante, 'en')}`)
    : L('Rang le plus haut atteint. Bravo !', 'Highest rank reached. Well done!');
  return `<a class="rang-carte" href="#/progression" data-rang-carte aria-label="${L(`Ton rang : ${nom}. Voir tous les rangs`, `Your rank: ${nom}. See all ranks`)}">
    <img src="${img(r.piece.id)}" alt="" width="52" height="52">
    <span class="rang-txt"><span class="rang-sur">${L('Ton rang', 'Your rank')}</span><strong data-rang-nom>${nom}</strong>
      <span class="rang-barre" aria-hidden="true"><i style="width:${r.pct}%"></i></span>
      <span class="rang-suite">${suite}</span></span></a>`;
}

// Profil : l'échelle des 6 pièces, la pièce actuelle avec sa marche, estimation sur les 7 derniers jours.
export function echelleHtml() {
  const xp = (() => { try { return initXp(loadProgress()); } catch { return { total: 0, jours: {} }; } })();
  const r = rang(xp.total);
  const parJour = moyenne7(xp.jours || {});
  const rows = PIECES.map((p, pi) => {
    const debut = p.seuils[0];
    const atteint = xp.total >= debut;
    const ici = pi === r.pi;
    const nom = lg() === 'en' ? p.en : p.fr;
    let droite = '';
    if (ici) droite = `${r.pct} %`;
    else if (atteint) droite = '✓';
    else droite = estimation(debut - xp.total, parJour, lg());
    const sous = ici
      ? L(`${nomMarche(r, 'fr')} · ${nombre(xp.total)} points`, `${nomMarche(r, 'en')} · ${nombre(xp.total)} points`)
      : atteint ? L('Atteint', 'Reached') : L(`à ${nombre(debut)} points`, `at ${nombre(debut)} points`);
    return `<li class="${ici ? 'ici' : atteint ? 'fait' : 'off'}" data-rang-piece="${p.id}"><img src="${img(p.id)}" alt="" width="40" height="40"><span><b>${nom}</b><span class="rang-sous">${sous}</span></span><span class="rang-droite">${droite}</span></li>`;
  }).join('');
  const marches = r.suivante ? L(`Prochaine marche : ${nomMarche(r.suivante, 'fr')}, dans ${nombre(r.reste)} points.`, `Next step: ${nomMarche(r.suivante, 'en')}, in ${nombre(r.reste)} points.`) : '';
  return `<section class="rangs" data-rangs><h2>${L('Mes rangs', 'My ranks')}</h2>
    <p class="small muted">${L('Chaque pièce a 3 marches (I, II, III). On monte en s’entraînant : leçons, variantes, problèmes, finales, Puzzle Rush, parties contre l’ordinateur, Teste ton ouverture.', 'Each piece has 3 steps (I, II, III). You climb by training: lessons, lines, puzzles, endgames, Puzzle Rush, games against the computer, Test your opening.')}</p>
    <ol class="rang-echelle">${rows}</ol>
    <p class="small">${marches}</p>
    ${parJour > 0 ? `<p class="tiny muted">${L('« ≈ » : calculé sur tes points des 7 derniers jours.', '“≈”: based on your points over the last 7 days.')}</p>` : ''}</section>`;
}

// Écran « Tu passes … » (une seule fois par marche). Premier passage : on note le rang sans fête.
export function verifierRang() {
  if (document.querySelector('dialog.dlg-rang')) return;
  // Tests automatisés : pas d'écran surprise (sauf si un test le demande).
  if (navigator.webdriver && !globalThis.__testRangs) return;
  const total = xpTotal();
  const vu = lireVu();
  const { r, feter } = aFeter(total, vu);
  if (vu == null || r.idx < vu) { ecrireVu(r.idx); return; }
  if (!feter) return;
  ecrireVu(r.idx);
  const nom = nomMarche(r, lg());
  const nouvellePiece = r.marche === 0;
  const prochaine = r.suivante ? L(`Prochaine marche : ${nomMarche(r.suivante, 'fr')}, à ${nombre(r.suivante.seuil)} points.`, `Next step: ${nomMarche(r.suivante, 'en')}, at ${nombre(r.suivante.seuil)} points.`) : '';
  const d = document.createElement('dialog');
  d.className = 'dlg-rang';
  d.innerHTML = `<div class="rang-fete">
    <span class="rang-fete-sur">${nouvellePiece ? L('Nouvelle pièce', 'New piece') : L('Nouvelle marche', 'New step')}</span>
    <span class="rang-halo"><img src="${img(r.piece.id)}" alt="" width="120" height="120"></span>
    <h2 data-rang-fete>${L(`Tu passes ${nom} !`, `You reach ${nom}!`)}</h2>
    <p>${L(`${nombre(total)} points gagnés en t’entraînant.`, `${nombre(total)} points earned by training.`)}<br>${prochaine}</p>
    <button type="button" class="primary" data-rang-ok>${L('Continuer', 'Continue')}</button></div>`;
  document.body.append(d);
  d.addEventListener('click', (ev) => { if (ev.target.closest('[data-rang-ok]')) d.close(); });
  d.addEventListener('close', () => d.remove());
  try { d.showModal(); } catch { d.setAttribute('open', ''); }
}

// Branché une fois (main.js) : au démarrage et à chaque changement de page.
export function surveillerRangs() {
  setTimeout(verifierRang, 1200);
  window.addEventListener('hashchange', () => setTimeout(verifierRang, 300));
  // Carte de l'Accueil : on arrive directement sur « Mes rangs » (plus bas dans le Profil).
  document.addEventListener('click', (ev) => {
    if (!ev.target.closest?.('[data-rang-carte]')) return;
    let n = 0;
    const aller = () => {
      const el = document.querySelector('#page-progression [data-rangs]');
      if (el && el.offsetParent) el.scrollIntoView({ block: 'start', behavior: 'smooth' });
      else if (n++ < 20) setTimeout(aller, 100);
    };
    setTimeout(aller, 150);
  });
}

export { MARCHES };
