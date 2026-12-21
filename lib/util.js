// Linkary Teams — utilitaires partagés (validation, sanitisation, helpers)
'use strict';

/** Lève une HttpError. */
const bad = (message, status = 400) => { const e = new Error(message); e.status = status; throw e; };

/** Chaîne nettoyée, tronquée. */
const str = (v, max = 200) => String(v ?? '').trim().slice(0, max);

/** ID court unique. */
let __seq = Date.now() % 0xffff;
const id = () => (Date.now().toString(36) + (++__seq).toString(36) + Math.random().toString(36).slice(2, 8)).slice(0, 16);

const now = () => Date.now();

const cnt = (a, f) => a.filter(f).length;

/** Chemin d'image uploadée valide (sécurité: pas de traversée). */
const img = (v) => /^\/uploads\/[A-Za-z0-9_-]+\.(jpg|png|webp|gif)$/.test(v || '') ? v : '';

/** Liste de tags propres: minuscules, sans doublons. */
const tagList = (t) => {
  const arr = Array.isArray(t) ? t : String(t || '').split(',');
  const seen = new Set();
  return arr.map(x => str(x, 24).toLowerCase()).filter(Boolean).filter(x => !seen.has(x) && seen.add(x)).slice(0, 8);
};

/** Compétences: 12 max. */
const skillList = (t) => {
  const arr = Array.isArray(t) ? t : String(t || '').split(',');
  const seen = new Set();
  return arr.map(x => str(x, 24).toLowerCase()).filter(Boolean).filter(x => !seen.has(x) && seen.add(x)).slice(0, 12);
};

/** Fichiers projet (30 max, contenu plafonné). */
const filesOf = (f) => (Array.isArray(f) ? f : []).slice(0, 30).map(x => ({
  name: str(x && x.name, 100) || 'fichier.txt',
  content: String(x && x.content || '').slice(0, 200000),
}));

const DAY = 864e5;

/** Pagination standard. */
const page = (arr, p, size) => { const i = Math.max(0, (+p || 1) - 1); return arr.slice(i * size, i * size + size); };

/** Notification interne. */
function notify(db, toUser, type, payload) {
  if (!toUser) return;
  db.notifs = db.notifs || [];
  // dédoublonne (même type + même acteur sur 24h) pour éviter le spam
  const key = type + ':' + payload.by + ':' + toUser;
  db.notifs = db.notifs.filter(n => n.k !== key || now() - n.at > DAY);
  db.notifs.push({ k: key, to: toUser, type, payload, at: now() });
  if (db.notifs.length > 4000) db.notifs = db.notifs.slice(-4000);
}

/** Journal d'activité global — alimente le rail « En direct » et les profils.
 *  `link` = destination (ex. post/<id>, project/<id>, u/<pseudo>, community/<id>). */
function logEvent(db, type, actor, text, link) {
  db.events = db.events || [];
  db.events.push({ type, actor, text: str(text, 140), link: str(link, 80), at: now() });
  if (db.events.length > 400) db.events = db.events.slice(-400);
}

/** Slug lisible pour les URLs (communautés). */
const slug = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);

module.exports = { bad, str, id, now, cnt, img, tagList, skillList, filesOf, DAY, page, notify, logEvent, slug };
