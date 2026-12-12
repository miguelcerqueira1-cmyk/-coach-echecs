// Ancienne adresse → blitzrefute.com. Sans données : redirection immédiate (le lien interne est
// gardé). Avec données : « Emporter mes données » les chiffre sur l'appareil (code aléatoire), les
// dépose sur le serveur de synchronisation, puis ouvre blitzrefute.com/#/demenagement/<code>, qui
// les récupère, les importe et les efface du serveur. Le code ne passe que dans le fragment (#),
// jamais envoyé à un serveur ; les secrets ne sont jamais exportés (transfer.js).
import { exportData } from './js/transfer.js';
import { nouveauCode, identifiant, chiffrer } from './js/sync-core.js';

const NOUVEAU = 'https://blitzrefute.com/';
const en = (() => { try { return localStorage.getItem('coach-echecs:langue') === 'en'; } catch { return false; } })();
const T = {
  titre: 'BlitzRefute has moved',
  texte: 'The app now lives at <strong>blitzrefute.com</strong>.',
  donnees: 'Your data (progress, openings, games) is on this old address. One tap and it follows you, encrypted, to the new one.',
  emporter: 'Take my data to blitzrefute.com',
  copier: 'Copy my data (if the button above fails)',
  sans: 'Go to blitzrefute.com without my data',
  installee: 'Did you install the app on your home screen? After the transfer, add blitzrefute.com to your home screen, then remove the old icon.',
};
if (en) {
  document.documentElement.lang = 'en';
  for (const el of document.querySelectorAll('[data-t]')) el.innerHTML = T[el.dataset.t];
}
const L = (fr, enTxt) => (en ? enTxt : fr);
const msg = (t) => { document.getElementById('msg').textContent = t; };
const hashInterne = () => (location.hash && !location.hash.startsWith('#/demenagement') ? location.hash : '');

let dump = null;
try { dump = exportData(); } catch { /* stockage illisible */ }
const utile = dump && Object.keys(dump.data).some((k) => !['coach-echecs:langue', 'coach-echecs:bulles-v1'].includes(k));

if (!utile) {
  location.replace(NOUVEAU + hashInterne());
} else {
  document.getElementById('avec').classList.remove('hidden');
  document.getElementById('emporter').addEventListener('click', async (ev) => {
    const b = ev.currentTarget;
    b.disabled = true;
    msg(L('Transfert en cours…', 'Transferring…'));
    try {
      const cfg = await (await fetch(new URL('./config.json', import.meta.url), { cache: 'no-store' })).json();
      const api = String(cfg.apiUrl || '').replace(/\/+$/, '');
      if (!api) throw new Error('serveur');
      const code = nouveauCode();
      const r = await fetch(`${api}/v1/sync/${await identifiant(code)}`, {
        method: 'PUT', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ data: await chiffrer(exportData(), code), version: 0 }),
      });
      if (!r.ok) throw new Error(String(r.status));
      location.href = `${NOUVEAU}#/demenagement/${code}`;
    } catch {
      b.disabled = false;
      msg(L('Le transfert automatique n’a pas marché. Utilise « Copier mes données », puis sur blitzrefute.com : ⚙ Réglages → Mes données → « Coller des données ».', 'The automatic transfer failed. Use “Copy my data”, then on blitzrefute.com: ⚙ Settings → My data → “Paste data”.'));
    }
  });
  document.getElementById('copier').addEventListener('click', async () => {
    const texte = JSON.stringify(exportData());
    try {
      await navigator.clipboard.writeText(texte);
      msg(L('Données copiées. Ouvre blitzrefute.com → ⚙ Réglages → Mes données → « Coller des données ».', 'Data copied. Open blitzrefute.com → ⚙ Settings → My data → “Paste data”.'));
    } catch {
      const t = document.getElementById('texte');
      t.value = texte; t.classList.remove('hidden'); t.select();
      msg(L('Copie automatique impossible : sélectionne le texte ci-dessus et copie-le (appui long → Copier).', 'Automatic copy failed: select the text above and copy it (long press → Copy).'));
    }
  });
}
