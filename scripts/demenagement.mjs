// Ancienne adresse (GitHub Pages, …github.io/-coach-echecs/) : page « BlitzRefute a déménagé »,
// qui redirige vers https://blitzrefute.com ou y emporte les données de l'appareil (chiffrées).
// Produit dist-gh/ à partir de site-demenagement/, de deux modules de l'appli et de dist/config.json
// (adresse du serveur) ; garde la redirection fc-creations/. Lancer après « npm run build ».
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'dist-gh');
if (!existsSync(join(root, 'dist', 'config.json'))) throw new Error('dist/config.json manquant : lancez « npm run build » avant.');
rmSync(out, { recursive: true, force: true });
cpSync(join(root, 'site-demenagement'), out, { recursive: true });
mkdirSync(join(out, 'js'));
for (const f of ['transfer.js', 'sync-core.js']) cpSync(join(root, 'site', 'js', f), join(out, 'js', f));
cpSync(join(root, 'dist', 'config.json'), join(out, 'config.json'));
cpSync(join(root, 'site', 'fc-creations'), join(out, 'fc-creations'), { recursive: true });
// Toute autre adresse de l'ancien site (lien partagé, page publique) : même page.
writeFileSync(join(out, '404.html'), readFileSync(join(out, 'index.html'), 'utf8').replaceAll('./', '/-coach-echecs/'));
writeFileSync(join(out, '.nojekyll'), '');
console.log('dist-gh : page de déménagement prête');
