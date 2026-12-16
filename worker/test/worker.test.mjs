// Test d'intégration local : `wrangler dev` + faux serveur Anthropic.
// Aucun appel réel à l'API Anthropic n'est fait.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { writeFileSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = join(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 8799;
const MOCK = 4999;
const BASE = `http://127.0.0.1:${PORT}`;
const CODE = 'code-de-test-123';
const ORIGIN = 'http://localhost:4173';
const received = [];
let wrangler;
let mock;

const payload = {
  version: 1, level: 'debutant', levelLabel: 'Débutant', playerColor: 'Blancs', sideToMove: 'Blancs', mode: 'tour_du_joueur',
  fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', movesSan: [],
  engine: { bestMove: { san: 'e4' }, principalVariationSan: ['e4', 'c5'] },
};

// Sessions Stripe Checkout simulées (paiement réussi, pas encore payé, autre produit).
const SESSIONS = {
  cs_test_payee00000001: { id: 'cs_test_payee00000001', status: 'complete', payment_status: 'paid', payment_link: 'plink_bon', customer_details: { email: 'Acheteur@Exemple.fr' } },
  cs_test_attente000001: { id: 'cs_test_attente000001', status: 'open', payment_status: 'unpaid', payment_link: 'plink_bon' },
  cs_test_autrelien0001: { id: 'cs_test_autrelien0001', status: 'complete', payment_status: 'paid', payment_link: 'plink_autre' },
};
const ADMIN = 'code-admin-de-test';

before(async () => {
  mock = createServer((req, res) => {
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', () => {
      const stripe = req.url.match(/^\/v1\/checkout\/sessions\/([^?]+)/);
      if (stripe) {
        received.push({ url: req.url, headers: req.headers, stripe: true });
        const s = SESSIONS[decodeURIComponent(stripe[1])];
        res.writeHead(s ? 200 : 404, { 'content-type': 'application/json' });
        res.end(JSON.stringify(s || { error: { message: 'No such checkout.session' } }));
        return;
      }
      if (req.url.startsWith('/lichess')) {
        received.push({ url: req.url, headers: req.headers, explorer: true });
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ white: 3, draws: 1, black: 1, moves: [] }));
        return;
      }
      received.push({ url: req.url, headers: req.headers, body: JSON.parse(body || '{}') });
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({
        id: 'msg_test', type: 'message', role: 'assistant', model: 'claude-opus-5-5',
        content: [{ type: 'text', text: '**Pourquoi ce coup :** [e4] occupe le centre.' }],
        stop_reason: 'end_turn', usage: { input_tokens: 10, output_tokens: 20 },
      }));
    });
  }).listen(MOCK);
  writeFileSync(join(dir, '.dev.vars'), `ACCESS_CODE=${CODE}\nANTHROPIC_API_KEY=sk-test-factice\nLICHESS_TOKEN=lip_relais\nSTRIPE_SECRET_KEY=sk_test_factice\n`);
  const adminHash = createHash('sha256').update(ADMIN).digest('hex');
  wrangler = spawn(join(dir, 'node_modules/.bin/wrangler'), ['dev', '--show-interactive-dev-session=false', '--port', String(PORT), '--ip', '127.0.0.1',
    '--var', `ANTHROPIC_BASE_URL:http://127.0.0.1:${MOCK}`, '--var', `EXPLORER_URL:http://127.0.0.1:${MOCK}/lichess`, '--var', 'PER_MINUTE_LIMIT:3', '--var', `ALLOWED_ORIGINS:${ORIGIN}`,
    '--var', `STRIPE_API:http://127.0.0.1:${MOCK}`, '--var', 'STRIPE_PAYMENT_LINK:plink_bon', '--var', `ADMIN_HASHES:${adminHash}`, '--var', 'LICENCE_ESSAIS_PAR_HEURE:200',
    '--persist-to', join(dir, '.wrangler/test-state')], { cwd: dir, stdio: 'pipe', detached: true });
  let log = '';
  wrangler.stdout.on('data', (d) => { log += d; });
  wrangler.stderr.on('data', (d) => { log += d; });
  for (let i = 0; i < 120; i++) {
    try { const r = await fetch(BASE + '/'); if (r.ok) return; } catch { /* pas encore prêt */ }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error('wrangler dev n’a pas démarré :\n' + log);
});

after(() => {
  // Arrête wrangler et son processus workerd (groupe de processus entier).
  try { process.kill(-wrangler.pid, 'SIGTERM'); } catch { /* déjà arrêté */ }
  wrangler?.stdout.destroy();
  wrangler?.stderr.destroy();
  mock?.close();
  rmSync(join(dir, '.dev.vars'), { force: true });
  rmSync(join(dir, '.wrangler/test-state'), { recursive: true, force: true });
});

const call = (path, { code = CODE, origin = ORIGIN, method = 'GET', body } = {}) => fetch(BASE + path, {
  method,
  headers: { ...(code ? { authorization: 'Bearer ' + code } : {}), ...(origin ? { origin } : {}), 'content-type': 'application/json' },
  body: body ? JSON.stringify(body) : undefined,
});

test('sans code : 401', async () => {
  const r = await call('/v1/status', { code: '' });
  assert.equal(r.status, 401);
});

test('origine non autorisée : 403 et pas d’en-tête CORS', async () => {
  const r = await call('/v1/status', { origin: 'https://exemple.invalid' });
  assert.equal(r.status, 403);
  assert.equal(r.headers.get('access-control-allow-origin'), null);
});

test('statut avec bon code', async () => {
  const r = await call('/v1/status');
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('access-control-allow-origin'), ORIGIN);
  const d = await r.json();
  assert.equal(d.model, 'claude-opus-5-5');
  assert.equal(d.claudeConfigured, true);
});

test('relais Opening Explorer : jeton Lichess ajouté côté serveur, paramètres filtrés', async () => {
  const st = await (await call('/v1/status')).json();
  assert.equal(st.explorerProxy, true);
  const r = await call('/v1/explorer?fen=x&play=d2d4,d7d5&ratings=0,1000&speeds=blitz&evil=1');
  assert.equal(r.status, 200);
  assert.equal((await r.json()).white, 3);
  const req = received.find((x) => x.explorer);
  assert.equal(req.headers.authorization, 'Bearer lip_relais');
  assert.match(req.url, /play=d2d4%2Cd7d5/);
  assert.doesNotMatch(req.url, /evil/);
  assert.equal((await call('/v1/explorer?fen=x', { code: 'faux' })).status, 401);
});

test('données invalides : 400 sans consommer de quota', async () => {
  const r = await call('/v1/explain', { method: 'POST', body: { fen: 'x' } });
  assert.equal(r.status, 400);
});

test('explication : requête Claude correcte, clé côté serveur', async () => {
  const r = await call('/v1/explain', { method: 'POST', body: payload });
  assert.equal(r.status, 200);
  const d = await r.json();
  assert.match(d.text, /\[e4\]/);
  const req = received.at(-1);
  // La clé n'est connue que du Worker (le SDK l'envoie en x-api-key ou Authorization).
  assert.ok(req.headers['x-api-key'] === 'sk-test-factice' || req.headers.authorization === 'Bearer sk-test-factice');
  assert.match(req.headers['anthropic-beta'], /server-side-fallback-2026-07-01/);
  assert.equal(req.body.model, 'claude-opus-5-5');
  assert.equal(req.body.fallbacks, 'default');
  assert.equal(req.body.output_config.effort, 'low');
  assert.match(req.body.messages[0].content, /"bestMove"/);
});

test('limite par minute : 429 au-delà de 3 appels', async () => {
  const codes = [];
  for (let i = 0; i < 3; i++) codes.push((await call('/v1/explain', { method: 'POST', body: payload })).status);
  assert.deepEqual(codes, [200, 200, 429]); // 1 appel déjà fait dans le test précédent
});

test('verrouillage après 10 échecs d’authentification', async () => {
  // 2 échecs déjà comptés (« sans code », relais avec mauvais code) + 8 ici = 10 → verrouillage.
  for (let i = 0; i < 8; i++) assert.equal((await call('/v1/status', { code: 'mauvais-' + i })).status, 401);
  const r = await call('/v1/status');
  assert.equal(r.status, 429);
});

test('synchronisation : sans code d’accès, versions, conflit 409, gros contenu découpé, effacement', async () => {
  const id = 'a'.repeat(64);
  let r = await call(`/v1/sync/${id}`, { code: '' });
  assert.equal(r.status, 404);
  assert.equal((await call('/v1/sync/pas-un-id', { code: '' })).status, 400);
  const gros = 'v1.0.' + 'x'.repeat(250 * 1024); // plusieurs morceaux de 100 Ko
  r = await call(`/v1/sync/${id}`, { code: '', method: 'PUT', body: { data: gros, version: 0 } });
  assert.equal(r.status, 200);
  assert.equal((await r.json()).version, 1);
  r = await call(`/v1/sync/${id}`, { code: '' });
  const lu = await r.json();
  assert.equal(lu.version, 1);
  assert.equal(lu.data, gros);
  // Écriture basée sur une version périmée : refusée.
  r = await call(`/v1/sync/${id}`, { code: '', method: 'PUT', body: { data: 'v1.0.autre', version: 0 } });
  assert.equal(r.status, 409);
  assert.equal((await r.json()).version, 1);
  r = await call(`/v1/sync/${id}`, { code: '', method: 'PUT', body: { data: 'v1.0.court', version: 1 } });
  assert.equal(r.status, 200);
  assert.equal((await (await call(`/v1/sync/${id}`, { code: '' })).json()).data, 'v1.0.court');
  assert.equal((await call(`/v1/sync/${id}`, { code: '', method: 'PUT', body: { data: 'en clair', version: 2 } })).status, 400);
  assert.equal((await call(`/v1/sync/${id}`, { code: '', method: 'DELETE' })).status, 204);
  assert.equal((await call(`/v1/sync/${id}`, { code: '' })).status, 404);
});

test('statistiques de visite : page comptée, page inconnue refusée, totaux par jour', async () => {
  const h = { origin: ORIGIN, 'content-type': 'text/plain' };
  for (const p of ['repertoire', 'repertoire', 'entrainement']) {
    const r = await fetch(BASE + '/v1/vue', { method: 'POST', headers: h, body: JSON.stringify({ p }) });
    assert.equal(r.status, 204);
  }
  const bad = await fetch(BASE + '/v1/vue', { method: 'POST', headers: h, body: JSON.stringify({ p: '../secret' }) });
  assert.equal(bad.status, 400);
  const r = await fetch(BASE + '/v1/vues?jours=7', { headers: { origin: ORIGIN } });
  assert.equal(r.status, 200);
  const { jours } = await r.json();
  const aujourdhui = jours.find((j) => j.jour === new Date().toISOString().slice(0, 10));
  assert.ok(aujourdhui.pages.repertoire >= 2);
  assert.ok(aujourdhui.pages.entrainement >= 1);
  const autre = await fetch(BASE + '/v1/vues', { headers: { origin: 'https://exemple.com' } });
  assert.equal(autre.status, 403);
});

const post = (path, body) => fetch(BASE + path, { method: 'POST', headers: { origin: ORIGIN, 'content-type': 'application/json' }, body: JSON.stringify(body) });
const contenuPro = (jeton) => fetch(BASE + '/v1/pro-content', { headers: { origin: ORIGIN, ...(jeton ? { authorization: 'Licence ' + jeton } : {}) } });

test('verrou Pro : achat Stripe → clé affichée, même clé si la page est rechargée, contenu Pro avec le jeton', async () => {
  assert.equal((await contenuPro()).status, 401);
  assert.equal((await contenuPro('faux.jeton')).status, 401);
  let r = await post('/v1/licence/achat', { session: 'cs_test_attente000001', appareil: 'appareil-tel-1' });
  assert.equal(r.status, 402);
  r = await post('/v1/licence/achat', { session: 'cs_test_autrelien0001', appareil: 'appareil-tel-1' });
  assert.equal(r.status, 403);
  r = await post('/v1/licence/achat', { session: 'cs_test_inconnue00001', appareil: 'appareil-tel-1' });
  assert.equal(r.status, 404);
  assert.equal((await post('/v1/licence/achat', { session: 'pas-une-session', appareil: 'appareil-tel-1' })).status, 400);
  r = await post('/v1/licence/achat', { session: 'cs_test_payee00000001', appareil: 'appareil-tel-1' });
  assert.equal(r.status, 200);
  const a = await r.json();
  assert.match(a.cle, /^BR-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
  // Page rechargée : même clé, pas un 2e appareil.
  const b = await (await post('/v1/licence/achat', { session: 'cs_test_payee00000001', appareil: 'appareil-tel-1' })).json();
  assert.equal(b.cle, a.cle);
  r = await contenuPro(a.jeton);
  assert.equal(r.status, 200);
  const c = await r.json();
  assert.ok(Object.keys(c.fiches).length > 100);
  assert.ok(Object.values(c.fiches).some((f) => f.plan));
  // Jeton modifié : refusé.
  const [corps, sig] = a.jeton.split('.');
  assert.equal((await contenuPro(`${corps}x.${sig}`)).status, 401);
});

test('verrou Pro : clé sur 3 appareils au plus, saisie tolérante, clé inconnue, administratrice', async () => {
  const { cle } = await (await post('/v1/licence/achat', { session: 'cs_test_payee00000001', appareil: 'appareil-tel-1' })).json();
  const brouillee = cle.toLowerCase().replace(/-/g, ' ');
  for (const app of ['appareil-pc-02', 'appareil-tab-03']) assert.equal((await post('/v1/licence/activer', { cle: brouillee, appareil: app })).status, 200);
  let r = await post('/v1/licence/activer', { cle, appareil: 'appareil-ami-04' });
  assert.equal(r.status, 403);
  assert.match((await r.json()).error, /3 appareils/);
  assert.equal((await post('/v1/licence/activer', { cle, appareil: 'appareil-pc-02' })).status, 200); // déjà activé
  assert.equal((await post('/v1/licence/activer', { cle: 'BR-AAAA-BBBB-CCCC-DDDD', appareil: 'appareil-tel-1' })).status, 404);
  assert.equal((await post('/v1/licence/activer', { cle: 'n’importe quoi', appareil: 'appareil-tel-1' })).status, 400);
  // Administratrice : mauvais code refusé ; retrouver la clé par e-mail, libérer, révoquer.
  assert.equal((await post('/v1/licence/admin', { code: 'faux', appareil: 'appareil-admin-1' })).status, 401);
  r = await post('/v1/licence/admin', { code: ADMIN, appareil: 'appareil-admin-1' });
  assert.equal(r.status, 200);
  const moi = await r.json();
  assert.equal((await contenuPro(moi.jeton)).status, 200);
  const trouve = await (await post('/v1/licence/admin', { code: ADMIN, appareil: 'appareil-admin-1', action: 'chercher', email: 'acheteur@exemple.fr' })).json();
  assert.deepEqual(trouve.cles.map((x) => x.cle), [cle]);
  await post('/v1/licence/admin', { code: ADMIN, appareil: 'appareil-admin-1', action: 'liberer', cle });
  assert.equal((await post('/v1/licence/activer', { cle, appareil: 'appareil-ami-04' })).status, 200);
  const { jeton } = await (await post('/v1/licence/activer', { cle, appareil: 'appareil-ami-04' })).json();
  assert.equal((await contenuPro(jeton)).status, 200);
  await post('/v1/licence/admin', { code: ADMIN, appareil: 'appareil-admin-1', action: 'revoquer', cle });
  assert.equal((await contenuPro(jeton)).status, 401);
  assert.equal((await post('/v1/licence/activer', { cle, appareil: 'appareil-ami-04' })).status, 403);
  const cadeau = await (await post('/v1/licence/admin', { code: ADMIN, appareil: 'appareil-admin-1', action: 'creer' })).json();
  assert.equal((await post('/v1/licence/activer', { cle: cadeau.cle, appareil: 'appareil-ami-05' })).status, 200);
  // Code d'activation à usage unique : active la vraie clé sur un nouvel appareil, puis ne sert plus.
  const { code } = await (await post('/v1/licence/admin', { code: ADMIN, appareil: 'appareil-admin-1', action: 'code', cle: cadeau.cle })).json();
  assert.notEqual(code, cadeau.cle);
  const act = await (await post('/v1/licence/activer', { cle: code.toLowerCase(), appareil: 'appareil-ami-06' })).json();
  assert.equal(act.cle, cadeau.cle);
  assert.equal((await post('/v1/licence/activer', { cle: code, appareil: 'appareil-ami-07' })).status, 404);
});

test('essai gratuit : 7 jours de Pro, une fois par appareil, 3 par connexion, jeton accepté pour le contenu Pro', async () => {
  let r = await post('/v1/licence/essai', { appareil: 'essai-tel-0001' });
  assert.equal(r.status, 200);
  const a = await r.json();
  assert.equal(a.essai, true);
  assert.ok(Math.abs(a.fin - a.debut - 7 * 86400000) < 1000);
  assert.equal((await contenuPro(a.jeton)).status, 200);
  // Redemandé par le même appareil : le même essai (pas 7 jours de plus).
  const b = await (await post('/v1/licence/essai', { appareil: 'essai-tel-0001' })).json();
  assert.equal(b.fin, a.fin);
  assert.equal((await post('/v1/licence/essai', { appareil: 'essai-tel-0002' })).status, 200);
  assert.equal((await post('/v1/licence/essai', { appareil: 'essai-tel-0003' })).status, 200);
  r = await post('/v1/licence/essai', { appareil: 'essai-tel-0004' });
  assert.equal(r.status, 429);
  // Jeton d'essai réécrit pour un autre appareil : signature cassée, refusé.
  const [corps, sig] = a.jeton.split('.');
  const faux = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(corps, 'base64url').toString()), a: 'essai-tel-9999' })).toString('base64url');
  assert.equal((await contenuPro(`${faux}.${sig}`)).status, 401);
});
