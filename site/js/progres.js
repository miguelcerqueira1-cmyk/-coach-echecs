// « Mes progrès » en haut du Profil (maquette validée https://claude.ai/artifact/KDebM7WBQcb3bbChLFRKJ9) :
// « Ta semaine » (4 chiffres comparés à la semaine d'avant), puis un onglet par catégorie avec gros chiffre,
// record, courbe (ou barres), prochain palier et badges. Calculs dans progres-core.js.
import { categories, bilanSemaine, lire as lireSuivi } from './progres-core.js';
import { lire as lireProblemes } from './problemes-core.js';
import { charger as chargerRush } from './rush-core.js';
import { charger as chargerRoutine } from './routine-core.js';
import { langue, pl } from './i18n.js';

const L = (fr, en) => (langue() === 'en' ? en : fr);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nombre = (n) => (n == null ? '—' : Number(n).toLocaleString(langue() === 'en' ? 'en-GB' : 'fr-FR'));
const ecart = (e) => (e > 0 ? `+${e}` : e < 0 ? `−${Math.abs(e)}` : '=');

// Courbe (aire + ligne) ou barres, en SVG à l'échelle de la boîte (viewBox étiré ; texte en HTML à côté).
function figure(c) {
  const W = 300; const H = 110;
  if (c.barres) {
    const n = c.barres.length; const max = Math.max(1, ...c.barres); const bw = (W / n) * 0.62;
    return `<svg class="pg-fig" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${c.barres.map((v, i) => {
      const h = Math.max(v ? 3 : 0, (v / max) * (H - 6));
      return `<rect class="${i === n - 1 ? 'pg-barre-actuelle' : 'pg-barre'}" x="${(i + 0.5) * (W / n) - bw / 2}" y="${H - h}" width="${bw}" height="${h}" rx="3"/>`;
    }).join('')}</svg>`;
  }
  const s = c.serie;
  if (s.length < 2) return '';
  const min = Math.min(...s); const max = Math.max(...s); const span = max - min || 1;
  const x = (i) => (i * W) / (s.length - 1);
  const y = (v) => 8 + (1 - (v - min) / span) * (H - 16);
  const pts = s.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const ib = s.indexOf(max);
  return `<svg class="pg-fig" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
    <polygon class="pg-aire" points="0,${H} ${pts} ${W},${H}"/>
    <polyline class="pg-ligne" points="${pts}" pathLength="1"/>
    <circle class="pg-record" cx="${x(ib).toFixed(1)}" cy="${y(max).toFixed(1)}" r="4"/></svg>`;
}

function panneau(c) {
  if (c.vide) {
    // Pas encore de classement : un trait et une phrase, pas un « 0 » (qui ressemble à une cote de zéro).
    const gros = c.id === 'pb' ? `<b>—</b><span>${L('pas encore de classement : il apparaît après ton 1er problème', 'no rating yet: it appears after your first puzzle')}</span>` : `<b>0</b><span>${esc(c.titre)}</span>`;
    return `<div class="pg-panneau pg-vide" data-pg-panneau="${c.id}"><p class="pg-gros">${gros}</p>
      <p class="small">${esc(c.aide || '')}</p><p class="muted tiny">${L('Ta courbe commence ici.', 'Your curve starts here.')}</p>${badges(c)}</div>`;
  }
  const gros = c.barres
    ? `<b>${nombre(c.valeur)}</b><span>${esc(c.titre)} · ${L(`${c.cetteSemaine} ${pl(c.cetteSemaine, 'exercice', 'exercices')} cette semaine`, `${c.cetteSemaine} ${pl(c.cetteSemaine, 'exercise', 'exercises')} this week`)}</span>`
    : c.debut != null && c.serie.length > 1 && (c.id === 'pb' || (c.id === 'part' && c.source))
      ? `<b>${ecart(c.valeur - c.debut)}</b><span>${L(`${esc(c.unite)} depuis le début`, `${esc(c.unite)} since the start`)} (${esc(c.titre)} : ${nombre(c.valeur)})</span>`
      : `<b>${nombre(c.valeur)}</b><span>${esc(c.titre)}</span>`;
  const record = c.barres ? (c.recordSerie ? `<p class="pg-recordtxt">★ ${L(`Record : ${c.recordSerie} jours de suite`, `Record: ${c.recordSerie} days in a row`)}</p>` : '')
    : c.record != null ? `<p class="pg-recordtxt">★ ${L('Record', 'Record')} : ${nombre(c.record)}</p>` : '';
  const p = c.palier;
  const pal = p.haut == null ? `<p class="small">${L('Tous les paliers sont atteints : bravo !', 'Every milestone reached: well done!')}</p>`
    : `<div class="pg-palier"><div class="pg-palier-t"><b>${L('Prochain palier', 'Next milestone')} : ${nombre(p.haut)}</b><span>${L(`encore ${nombre(p.reste)}`, `${nombre(p.reste)} to go`)}</span></div>
      <div class="pg-palier-barre" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p.pct}"><i style="--pct:${p.pct}%"></i></div></div>`;
  const src = c.source ? `<p class="muted tiny">${L(`Cote publiée par ${esc(c.source)}.`, `Rating published by ${esc(c.source)}.`)}</p>` : c.id === 'pb' ? `<p class="muted tiny">${L('Calcul Elo dans l’appli, avec la difficulté publiée par Lichess ; tous tes problèmes comptent.', 'Elo calculation in the app, with the difficulty published by Lichess; all your puzzles count.')}</p>` : '';
  return `<div class="pg-panneau" data-pg-panneau="${c.id}"><p class="pg-gros">${gros}</p>${record}
    <div class="pg-courbe">${figure(c)}${c.barres ? `<p class="muted tiny pg-bornes"><span>${L('il y a 8 semaines', '8 weeks ago')}</span><span>${L('cette semaine', 'this week')}</span></p>` : c.serie.length > 1 ? `<p class="muted tiny pg-bornes"><span>${L('début', 'start')}</span><span>${L('aujourd’hui', 'today')}</span></p>` : ''}</div>
    ${pal}${badges(c)}${src}</div>`;
}

function badges(c) {
  return c.badges?.length ? `<div class="pg-badges">${c.badges.map((b) => `<span class="pg-badge${b.ok ? ' ok' : ''}">${b.ok ? '✓ ' : ''}${esc(b.t)}</span>`).join('')}</div>` : '';
}

// HTML de la section ; `enLigne` : série de cote d'un site (voir progres-core.categories).
export function progresHtml({ onglet = 'pb', enLigne = null } = {}) {
  const suivi = lireSuivi();
  const routineJours = chargerRoutine().jours || {};
  const cats = categories({ suivi, problemes: lireProblemes(), rush: chargerRush(), routineJours, enLigne });
  const cur = cats.find((c) => c.id === onglet) || cats[0];
  const sem = bilanSemaine(suivi, routineJours);
  const NOMS = { pb: L('problèmes', 'puzzles'), lec: L('leçons', 'lessons'), gag: L('parties gagnées', 'games won'), jours: L('jours actifs', 'active days') };
  const mieux = sem.reduce((a, s) => a + Math.sign(s.ecart), 0) > 0;
  return `<section class="card pg" data-progres>
    <h2>${L('Mes progrès', 'My progress')}</h2>
    <div class="pg-semaine" data-pg-semaine><h3>${L('Ta semaine', 'Your week')}</h3>
      <div class="pg-sem-grille">${sem.map((s) => `<div><b>${nombre(s.v)}</b><span>${NOMS[s.id]}</span>${s.ecart ? `<em class="${s.ecart > 0 ? 'plus' : ''}" title="${L('par rapport aux 7 jours d’avant', 'compared with the previous 7 days')}">${ecart(s.ecart)}</em>` : ''}</div>`).join('')}</div>
      <p class="muted tiny">${mieux ? L('Mieux que la semaine dernière : bravo !', 'Better than last week: well done!') : (sem.some((x) => x.ecart) ? L('Les + et − comparent aux 7 jours d’avant.', 'The + and − compare with the previous 7 days.') : L('Les 7 derniers jours.', 'The last 7 days.'))}</p></div>
    <div class="pg-onglets" role="tablist" aria-label="${L('Catégories', 'Categories')}">${cats.map((c) => `<button type="button" role="tab" class="pg-onglet" data-pg-onglet="${c.id}" aria-selected="${c.id === cur.id}">${esc(c.nom)}</button>`).join('')}</div>
    ${panneau(cur)}
  </section>`;
}
