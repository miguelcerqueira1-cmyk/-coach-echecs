// Verrou Pro : licences et contenu Pro.
//
// - Achat (Stripe) : après le paiement, le site revient sur #/merci/<session Checkout> et demande
//   POST /v1/licence/achat { session, appareil } : le Worker vérifie la session auprès de Stripe
//   (payée, bon lien de paiement), crée UNE clé par session (même clé si la page est rechargée),
//   active l'appareil et renvoie { cle, jeton }. La clé n'est jamais montrée à l'acheteur (elle reste
//   dans l'appareil, pour renouveler le jeton) : elle ne peut pas circuler.
// - Autre appareil : l'acheteur écrit au support ; l'administratrice crée un CODE D'ACTIVATION à usage
//   unique (même format BR-…, valable 7 jours) qu'elle lui envoie ; POST /v1/licence/activer { cle: code,
//   appareil } active alors la vraie clé sur ce nouvel appareil. 3 appareils par achat.
// - Administratrice : POST /v1/licence/admin { code, appareil, action? } (code dont l'empreinte
//   SHA-256 est dans ADMIN_HASHES) : sa propre licence (appareils illimités), créer une clé (cadeau,
//   remplacement), retrouver les clés d'un e-mail, code d'activation, libérer les appareils, révoquer.
// - Contenu Pro : GET /v1/pro-content avec « Authorization: Licence <jeton> » → fiches Pro complètes
//   (pro-content.json, GÉNÉRÉ au déploiement par scripts/pro-content.mjs, jamais versionné).
// - Essai gratuit : POST /v1/licence/essai { appareil } → 7 jours de Pro, UNE fois par identifiant d'appareil et au plus
//   ESSAIS_IP essais par adresse IP sur 30 jours (vider le téléphone donne un nouvel identifiant : la limite par IP freine). Jeton { h: 'essai', a, e: fin de l'essai } : il n'est valable
//   que si l'essai de cet appareil existe et n'est pas fini.
// Jeton : { h (empreinte de la clé), a (appareil), e (expiration, 30 jours) } signé HMAC-SHA256 avec
// un secret aléatoire créé et gardé par le Durable Object (aucun secret à configurer). La clé
// elle-même n'est jamais dans le jeton ; une clé révoquée invalide aussitôt ses jetons.
import { DurableObject } from 'cloudflare:workers';
import CONTENU_PRO from './pro-content.json';

export const MAX_APPAREILS = 3;
const DUREE_JETON = 30 * 86400000;
const DUREE_CODE = 7 * 86400000;
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const ESSAIS_PAR_HEURE = 20;
const STRIPE_API = 'https://api.stripe.com';
export const DUREE_ESSAI = 7 * 86400000;
const ESSAIS_IP = 3;
const FENETRE_IP = 30 * 86400000;

const te = new TextEncoder();
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const b64u = (s) => btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const deb64u = (s) => atob(s.replace(/-/g, '+').replace(/_/g, '/'));
export const empreinte = async (t) => hex(await crypto.subtle.digest('SHA-256', te.encode(t)));

// « br-abcd efgh… » → « BR-ABCD-EFGH-JKLM-NPQR » (espaces, tirets et casse tolérés).
export function normaliserCle(cle) {
  const s = String(cle || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^BR/, '');
  if (s.length !== 16 || [...s].some((c) => !ALPHABET.includes(c))) return null;
  return `BR-${s.match(/.{4}/g).join('-')}`;
}

function nouvelleCle() {
  const r = crypto.getRandomValues(new Uint8Array(16));
  return normaliserCle([...r].map((x) => ALPHABET[x % ALPHABET.length]).join(''));
}

const appareilValide = (a) => typeof a === 'string' && /^[A-Za-z0-9_-]{8,64}$/.test(a);
const sessionValide = (s) => typeof s === 'string' && /^cs_(test|live)_[A-Za-z0-9]{10,250}$/.test(s);

export class LicenceStore extends DurableObject {
  async secret() {
    let s = await this.ctx.storage.get('secret');
    if (!s) { s = hex(crypto.getRandomValues(new Uint8Array(32))); await this.ctx.storage.put('secret', s); }
    return s;
  }

  // Limite d'essais par adresse IP (clés fausses, sessions inventées…). true = autorisé.
  async essai(ip, max = ESSAIS_PAR_HEURE) {
    const heure = Math.floor(Date.now() / 3600000);
    const k = `essais:${ip}`;
    const v = (await this.ctx.storage.get(k)) || { heure, n: 0 };
    if (v.heure !== heure) { v.heure = heure; v.n = 0; }
    v.n++;
    await this.ctx.storage.put(k, v);
    return v.n <= max;
  }

  async creer({ source, session = null, email = null }) {
    if (session) {
      const deja = await this.ctx.storage.get(`session:${session}`);
      if (deja) return deja;
    }
    let cle;
    do { cle = nouvelleCle(); } while (await this.ctx.storage.get(`cle:${cle}`));
    const h = await empreinte(cle);
    await this.ctx.storage.put({
      [`cle:${cle}`]: { source, session, email: email ? String(email).toLowerCase() : null, creeLe: new Date().toISOString(), appareils: [], revoquee: false },
      [`h:${h}`]: cle,
      ...(session ? { [`session:${session}`]: cle } : {}),
      ...(email ? { [`email:${String(email).toLowerCase()}:${cle}`]: 1 } : {}),
    });
    return cle;
  }

  // Code d'activation à usage unique pour un nouvel appareil (envoyé par l'administratrice).
  async creerCode(cle) {
    let code;
    do { code = nouvelleCle(); } while ((await this.ctx.storage.get(`cle:${code}`)) || (await this.ctx.storage.get(`code:${code}`)));
    await this.ctx.storage.put(`code:${code}`, { cle, expire: Date.now() + DUREE_CODE });
    return code;
  }

  // Code valable → la clé qu'il active (le code est effacé : un seul usage). Sinon null.
  async utiliserCode(code) {
    const c = await this.ctx.storage.get(`code:${code}`);
    if (!c) return null;
    await this.ctx.storage.delete(`code:${code}`);
    return c.expire > Date.now() ? c.cle : null;
  }

  async lire(cle) { return (await this.ctx.storage.get(`cle:${cle}`)) || null; }

  // → { ok: true } ou { ok: false, raison: 'inconnue' | 'revoquee' | 'appareils' }
  async activer(cle, appareil) {
    const l = await this.lire(cle);
    if (!l) return { ok: false, raison: 'inconnue' };
    if (l.revoquee) return { ok: false, raison: 'revoquee' };
    if (!l.appareils.includes(appareil)) {
      if (l.source !== 'admin' && l.appareils.length >= MAX_APPAREILS) return { ok: false, raison: 'appareils' };
      l.appareils.push(appareil);
      await this.ctx.storage.put(`cle:${cle}`, l);
    }
    return { ok: true };
  }

  async valideParEmpreinte(h) {
    const cle = await this.ctx.storage.get(`h:${h}`);
    const l = cle && (await this.lire(cle));
    return !!l && !l.revoquee;
  }

  async modifier(cle, changement) {
    const l = await this.lire(cle);
    if (!l) return null;
    Object.assign(l, changement);
    await this.ctx.storage.put(`cle:${cle}`, l);
    return l;
  }

  async parEmail(email) {
    const m = await this.ctx.storage.list({ prefix: `email:${String(email).toLowerCase()}:` });
    return [...m.keys()].map((k) => k.split(':').pop());
  }

  // Essai de 7 jours : { debut, fin } (déjà ouvert : le même, même fini) ; null si l'adresse IP en a trop ouvert.
  async ouvrirEssai(appareil, ip, max = ESSAIS_IP, now = Date.now()) {
    const k = `essai:${appareil}`;
    const deja = await this.ctx.storage.get(k);
    if (deja) return deja;
    const kip = `essai-ip:${ip}`;
    const recents = ((await this.ctx.storage.get(kip)) || []).filter((t) => t > now - FENETRE_IP);
    if (recents.length >= max) return null;
    const e = { debut: now, fin: now + DUREE_ESSAI };
    await this.ctx.storage.put({ [k]: e, [kip]: [...recents, now] });
    return e;
  }

  async essaiValide(appareil, now = Date.now()) {
    const e = await this.ctx.storage.get(`essai:${appareil}`);
    return !!e && e.fin > now;
  }

  async cleAdmin() { return this.ctx.storage.get('admin'); }
  async definirCleAdmin(cle) { await this.ctx.storage.put('admin', cle); }
}

async function signer(store, donnees) {
  const corps = b64u(JSON.stringify(donnees));
  const cle = await crypto.subtle.importKey('raw', te.encode(await store.secret()), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return `${corps}.${b64u(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign('HMAC', cle, te.encode(corps)))))}`;
}

async function verifierJeton(store, jeton) {
  const [corps, sig] = String(jeton || '').split('.');
  if (!corps || !sig) return null;
  const cle = await crypto.subtle.importKey('raw', te.encode(await store.secret()), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  let ok = false;
  try { ok = await crypto.subtle.verify('HMAC', cle, Uint8Array.from(deb64u(sig), (c) => c.charCodeAt(0)), te.encode(corps)); } catch { return null; }
  if (!ok) return null;
  let d;
  try { d = JSON.parse(deb64u(corps)); } catch { return null; }
  if (!d?.h || !(d.e > Date.now())) return null;
  if (d.h === 'essai') return (await store.essaiValide(d.a)) ? d : null;
  return (await store.valideParEmpreinte(d.h)) ? d : null;
}

async function jetonPour(store, cle, appareil) {
  const e = Date.now() + DUREE_JETON;
  return { jeton: await signer(store, { h: await empreinte(cle), a: appareil, e }), expire: new Date(e).toISOString() };
}

const MESSAGES = {
  inconnue: 'Clé de licence inconnue. Vérifie-la (elle commence par BR-).',
  revoquee: 'Cette clé de licence a été désactivée. Écris-nous si c’est une erreur.',
  appareils: `Cette clé est déjà active sur ${MAX_APPAREILS} appareils. Écris-nous pour en libérer un.`,
};

async function lireCorps(request) {
  const raw = await request.text();
  if (raw.length > 2000) return null;
  try { return JSON.parse(raw); } catch { return null; }
}

// Vérification de la session Stripe Checkout (clé secrète Stripe seulement dans les secrets du Worker).
async function sessionStripe(env, session) {
  const r = await fetch(`${env.STRIPE_API || STRIPE_API}/v1/checkout/sessions/${encodeURIComponent(session)}`, {
    headers: { authorization: `Bearer ${env.STRIPE_SECRET_KEY}` },
  });
  if (r.status === 404) return { erreur: 'Paiement introuvable.', statut: 404 };
  if (!r.ok) return { erreur: `Stripe : erreur ${r.status}`, statut: 502 };
  return { s: await r.json() };
}

export async function licenceRoute(request, env, url, headers, json) {
  const store = env.LICENCES.get(env.LICENCES.idFromName('global'));
  const ip = request.headers.get('cf-connecting-ip') || 'inconnue';

  if (url.pathname === '/v1/pro-content') {
    if (request.method !== 'GET') return json({ error: 'Méthode non autorisée' }, 405, headers);
    const auth = request.headers.get('authorization') || '';
    const d = auth.startsWith('Licence ') && (await verifierJeton(store, auth.slice(8)));
    if (!d) return json({ error: 'Licence absente, expirée ou désactivée.' }, 401, headers);
    return new Response(JSON.stringify(CONTENU_PRO), { status: 200, headers: { ...headers, 'content-type': 'application/json; charset=utf-8', 'cache-control': 'private, no-store' } });
  }

  if (request.method !== 'POST') return json({ error: 'Méthode non autorisée' }, 405, headers);
  const body = await lireCorps(request);
  if (!body) return json({ error: 'Requête invalide' }, 400, headers);
  if (!appareilValide(body.appareil)) return json({ error: 'Appareil invalide' }, 400, headers);
  if (!(await store.essai(ip, Number(env.LICENCE_ESSAIS_PAR_HEURE || ESSAIS_PAR_HEURE)))) return json({ error: 'Trop d’essais. Réessaie dans une heure.' }, 429, headers);

  if (url.pathname === '/v1/licence/essai') {
    const e = await store.ouvrirEssai(body.appareil, ip, Number(env.ESSAIS_IP || ESSAIS_IP));
    if (!e) return json({ error: 'Trop d’essais gratuits depuis cette connexion. Tu peux passer Pro quand tu veux.' }, 429, headers);
    if (e.fin <= Date.now()) return json({ error: 'Ton essai gratuit est déjà terminé sur cet appareil.', fini: true, debut: e.debut, fin: e.fin }, 403, headers);
    return json({ essai: true, debut: e.debut, fin: e.fin, jeton: await signer(store, { h: 'essai', a: body.appareil, e: e.fin }), expire: new Date(e.fin).toISOString() }, 200, headers);
  }

  if (url.pathname === '/v1/licence/achat') {
    if (!env.STRIPE_SECRET_KEY) return json({ error: 'Le paiement en ligne n’est pas encore ouvert.' }, 503, headers);
    if (!sessionValide(body.session)) return json({ error: 'Paiement introuvable.' }, 400, headers);
    const r = await sessionStripe(env, body.session);
    if (r.erreur) return json({ error: r.erreur }, r.statut, headers);
    const s = r.s;
    if (s.status !== 'complete' || s.payment_status !== 'paid') return json({ error: 'Le paiement n’est pas (encore) confirmé. Réessaie dans une minute.' }, 402, headers);
    if (env.STRIPE_PAYMENT_LINK && s.payment_link !== env.STRIPE_PAYMENT_LINK) return json({ error: 'Ce paiement ne correspond pas à BlitzRefute Pro.' }, 403, headers);
    const cle = await store.creer({ source: 'stripe', session: s.id, email: s.customer_details?.email || null });
    const a = await store.activer(cle, body.appareil);
    if (!a.ok) return json({ error: MESSAGES[a.raison], cle }, 403, headers);
    return json({ cle, ...(await jetonPour(store, cle, body.appareil)) }, 200, headers);
  }

  if (url.pathname === '/v1/licence/activer') {
    let cle = normaliserCle(body.cle);
    if (!cle) return json({ error: MESSAGES.inconnue }, 400, headers);
    if (!(await store.lire(cle))) cle = (await store.utiliserCode(cle)) || cle; // code d'activation
    const a = await store.activer(cle, body.appareil);
    if (!a.ok) return json({ error: MESSAGES[a.raison] }, a.raison === 'inconnue' ? 404 : 403, headers);
    return json({ cle, ...(await jetonPour(store, cle, body.appareil)) }, 200, headers);
  }

  if (url.pathname === '/v1/licence/admin') {
    const hashes = String(env.ADMIN_HASHES || '').split(',').map((s) => s.trim()).filter(Boolean);
    if (!hashes.length || !hashes.includes(await empreinte(String(body.code || '').trim()))) return json({ error: 'Code incorrect.' }, 401, headers);
    const action = body.action || 'moi';
    if (action === 'moi') {
      let cle = await store.cleAdmin();
      if (!cle) { cle = await store.creer({ source: 'admin' }); await store.definirCleAdmin(cle); }
      await store.activer(cle, body.appareil);
      return json({ cle, ...(await jetonPour(store, cle, body.appareil)) }, 200, headers);
    }
    if (action === 'creer') {
      const cle = await store.creer({ source: 'cadeau', email: body.email || null });
      return json({ cle, code: await store.creerCode(cle) }, 200, headers);
    }
    if (action === 'chercher') {
      const cles = await store.parEmail(body.email || '');
      return json({ cles: await Promise.all(cles.map(async (c) => ({ cle: c, ...(await store.lire(c)) }))) }, 200, headers);
    }
    const cle = normaliserCle(body.cle);
    if (!cle) return json({ error: MESSAGES.inconnue }, 400, headers);
    if (action === 'code') {
      if (!(await store.lire(cle))) return json({ error: MESSAGES.inconnue }, 404, headers);
      return json({ cle, code: await store.creerCode(cle) }, 200, headers);
    }
    const changement = action === 'liberer' ? { appareils: [] } : action === 'revoquer' ? { revoquee: true } : action === 'retablir' ? { revoquee: false } : null;
    if (!changement) return json({ error: 'Action inconnue' }, 400, headers);
    const l = await store.modifier(cle, changement);
    return l ? json({ cle, ...l }, 200, headers) : json({ error: MESSAGES.inconnue }, 404, headers);
  }

  return json({ error: 'Introuvable' }, 404, headers);
}
