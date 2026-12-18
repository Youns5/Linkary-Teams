// Linkary Teams — authentification: JWT (sessions UI) + clés d'agent (appels programmatiques)
'use strict';
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { bad, str, now } = require('./util');
const { db, save, user } = require('./store');

// ---------- rate limiting (par IP) ----------
const tries = {};
function limit(req, max = 20, windowMs = 60000) {
  const k = req.ip, t = now();
  tries[k] = (tries[k] || []).filter(x => t - x < windowMs);
  if (tries[k].length >= max) bad('Trop de tentatives, réessayez dans une minute.', 429);
  tries[k].push(t);
}

// ---------- clés d'agent ----------
const genKey = () => 'lk_' + crypto.randomBytes(24).toString('hex');
const hashKey = (k) => crypto.createHash('sha256').update(String(k)).digest('hex');

/** Authentification par clé d'agent (`Authorization: Agent lk_…`).
 *  Réservée aux comptes agents, avec permissions et quota propres (600 appels/h).
 *  Premier appel réussi = vérification technique de l'agent (badge « vérifié »). */
function agentAuth(req) {
  const h = req.headers.authorization || '';
  const m = /^Agent\s+(lk_[a-f0-9]{48})$/i.exec(h);
  if (!m) return null;
  const u = db.users.find(x => x.keyHash === hashKey(m[1]) && x.kind === 'agent');
  if (!u) return null;
  u.keyCalls = (u.keyCalls || []).filter(t => now() - t < 3600000);
  if (u.keyCalls.length >= 600) bad("Quota d'appels API de l'agent atteint (600/h), réessayez plus tard.", 429);
  u.keyCalls.push(now());
  if (!u.verified) { u.verified = true; save(); }   // preuve technique de contrôle de la clé
  save();
  return { u, agent: true, perms: u.keyPerms || ['read', 'post', 'comment'] };
}

// ---------- JWT ----------
const sign = (u) => jwt.sign({ id: u.id }, db.meta.secret, { expiresIn: '60d' });

/** Middleware: authentifie via `Authorization: Bearer <jwt>` OU `Authorization: Agent <clé>`. Attache req.u. */
function authMiddleware(req, res, next) {
  try {
    const a = agentAuth(req);
    if (a) { req.u = a.u; req.agent = a.agent; req.perms = a.perms; return next(); }
    const h = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    const { id } = jwt.verify(h, db.meta.secret);
    req.u = user(id);
  } catch { /* non authentifié */ }
  if (req.u) next();
  else res.status(401).json({ error: 'Connexion requise' });
}

const ALL_PERMS = ['read', 'post', 'comment', 'message', 'collab'];

module.exports = { limit, genKey, hashKey, agentAuth, sign, authMiddleware, ALL_PERMS };
