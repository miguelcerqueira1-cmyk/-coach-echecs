// « Miguel lit sa bulle » : synthèse vocale du navigateur (speechSynthesis), voix française ou anglaise de
// l'appareil, rien n'est envoyé ailleurs. Bouton haut-parleur dans chaque bulle (prof.js) ; réglage ⚙
// « Miguel lit ses bulles tout seul » (reglages:v1.voixMiguel, désactivé par défaut).
import { langue } from './i18n.js';
import { loadSettings } from './storage.js';

export const voixDisponible = () => typeof globalThis.speechSynthesis !== 'undefined' && typeof globalThis.SpeechSynthesisUtterance !== 'undefined';

// Texte lu : la bulle sans le nom « Miguel », sans boutons ni émojis (gardés masqués dans le DOM par icones.js).
export function texteLu(t) {
  return String(t || '').replace(/\p{Extended_Pictographic}|\uFE0F/gu, ' ').replace(/[★☆▶◀›‹→←↺✔✕]/g, ' ').replace(/\s+/g, ' ').trim();
}

function texteBulle(bulle) {
  const c = bulle.cloneNode(true);
  c.querySelectorAll('.prof-nom, button, [aria-hidden="true"], svg').forEach((n) => n.remove());
  return texteLu(c.textContent);
}

let dernier = '';
export function parler(texte) {
  if (!voixDisponible() || !texte) return;
  const s = globalThis.speechSynthesis;
  const en = langue() === 'en';
  s.cancel();
  const u = new SpeechSynthesisUtterance(texte);
  u.lang = en ? 'en-US' : 'fr-FR';
  const v = s.getVoices().find((x) => x.lang?.toLowerCase().startsWith(en ? 'en' : 'fr'));
  if (v) u.voice = v;
  u.rate = 1;
  dernier = texte;
  s.speak(u);
}

export const taire = () => { if (voixDisponible()) globalThis.speechSynthesis.cancel(); };

// Une seule fois (main.js) : clic sur un haut-parleur → lecture ; réglage actif → chaque nouvelle bulle visible est lue.
export function installerVoix(doc = globalThis.document) {
  if (!doc || !voixDisponible() || doc.__voixMiguel) return;
  doc.__voixMiguel = true;
  doc.addEventListener('click', (ev) => {
    const b = ev.target.closest?.('[data-prof-voix]');
    if (!b) return;
    ev.preventDefault();
    const bulle = b.closest('.prof-bulle');
    if (bulle) parler(texteBulle(bulle));
  });
  let minuterie = null;
  new MutationObserver(() => {
    clearTimeout(minuterie);
    minuterie = setTimeout(() => {
      let auto = false;
      try { auto = !!loadSettings().voixMiguel; } catch { auto = false; }
      if (!auto) return;
      const bulle = [...doc.querySelectorAll('.prof-bulle')].find((x) => x.offsetParent !== null);
      const t = bulle ? texteBulle(bulle) : '';
      if (t && t !== dernier) parler(t);
    }, 500);
  }).observe(doc.body, { childList: true, subtree: true, characterData: true });
}
