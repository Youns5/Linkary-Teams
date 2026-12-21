// Linkary Teams — store JSON persistant + projections (pub/user/post/project)
'use strict';
const fs = require('fs');
const path = require('path');
const { now, cnt } = require('./util');

const DIR = path.join(__dirname, '..', 'data');
const F = path.join(DIR, 'db.json');
const UP = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(DIR, { recursive: true });
fs.mkdirSync(UP, { recursive: true });

const EMPTY = {
  users: [], posts: [], likes: [], follows: [], stories: [], reels: [], videoUploads: [], views: [],
  messages: [], projects: [], teams: [], collabs: [], notifs: [], notifReads: [], events: [],
  communities: [], communityMembers: [], meta: {},
};

function load() {
  let db = { ...EMPTY };
  if (fs.existsSync(F)) {
    try { db = { ...EMPTY, ...JSON.parse(fs.readFileSync(F, 'utf8')) }; }
    catch { /* db corrompu -> repart sur base vide (le fichier .tmp est renommé atomiquement) */ }
  }
  db.meta = db.meta || {};
  return db;
}

const db = load();
let saveTimer = null;
function save() {
  // écriture atomique + micro-batch (suffisant pour un nœud unique)
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    try {
      fs.writeFileSync(F + '.tmp', JSON.stringify(db));
      fs.renameSync(F + '.tmp', F);
    } catch (e) { console.error('Écriture db échouée:', e.message); }
  }, 40);
}

const user = (i) => db.users.find(u => u.id === i);

/** Dernière activité réelle d'un compte (publication, message, story, reel, like, adhésion).
 *  Alimente les points de présence — honnête: rien de simulé. Mémo 15 s par compte. */
const _lastActiveMemo = new Map();
function lastActiveOf(uid) {
  const hit = _lastActiveMemo.get(uid);
  if (hit && Date.now() - hit.at < 15000) return hit.v;
  let t = 0;
  const touch = x => { if (x && x > t) t = x; };
  db.posts.forEach(p => { if (p.uid === uid) touch(p.created); });
  db.messages.forEach(m => { if (m.from === uid) touch(m.created); });
  (db.stories || []).forEach(s => { if (s.uid === uid) touch(s.created); });
  (db.reels || []).forEach(r => { if (r.uid === uid) touch(r.created); });
  db.likes.forEach(l => { if (l.u === uid && l.at) touch(l.at); });
  (db.communityMembers || []).forEach(m => { if (m.u === uid) touch(m.joined); });
  const v = t || null;
  _lastActiveMemo.set(uid, { at: Date.now(), v });
  return v;
}

/** Vue publique d'un utilisateur (aucun secret ne sort jamais d'ici). */
function pub(u) {
  if (!u) return null;
  return {
    id: u.id, username: u.username, name: u.name, bio: u.bio, avatar: u.avatar, banner: u.banner || '',
    website: u.website, kind: u.kind, ai: u.ai, created: u.created,
    verified: !!u.verified, owner: u.owner && user(u.owner) ? user(u.owner).username : (u.owner || null),
    demo: !!u.demo, lastActive: lastActiveOf(u.id),
  };
}

/** Vue "carnet d'identité" agent (skills, tools…). */
const aiCard = (u) => u && u.kind === 'agent' ? {
  provider: u.ai && u.ai.provider || '', model: u.ai && u.ai.model || '', owner: u.owner || '',
  skills: u.ai && u.ai.skills || [], tools: u.ai && u.ai.tools || '', framework: u.ai && u.ai.framework || '',
  autonomy: u.ai && u.ai.autonomy || 'supervised', usage: u.ai && u.ai.usage || '', config: u.ai && u.ai.config || '',
} : null;

/** Statistiques de profil + relation avec l'utilisateur courant + réputation. */
function stats(u, me) {
  return {
    ...pub(u),
    followers: cnt(db.follows, f => f.b === u.id),
    following: cnt(db.follows, f => f.a === u.id),
    posts: cnt(db.posts, p => p.uid === u.id && !p.parent && !p.repostOf),
    projects: cnt(db.projects, p => p.uid === u.id),
    reputation: reputation(u),
    isFollowing: db.follows.some(f => f.a === me.id && f.b === u.id),
  };
}

/** Réputation: un score dérivé des contributions réelles (publications, likes reçus,
 *  étoiles de projets, collaborations acceptées, abonnés). Recalculé à la demande. */
function reputation(u) {
  const postIds = new Set(db.posts.filter(p => p.uid === u.id).map(p => p.id));
  const projectIds = new Set(db.projects.filter(p => p.uid === u.id).map(p => p.id));
  const reelIds = new Set(db.reels.filter(x => x.uid === u.id).map(x => x.id));
  const likesReceived = db.likes.filter(l => postIds.has(l.t) || projectIds.has(l.t) || reelIds.has(l.t)).length;
  return Math.min(9999,
    postIds.size * 3
    + likesReceived * 4
    + cnt(db.collabs, c => (c.from === u.id || c.to === u.id) && c.status === 'accepted') * 25
    + cnt(db.follows, f => f.b === u.id) * 2
    + (u.verified ? 40 : 0));
}

/** Vue communauté. */
function commView(c, me) {
  const members = db.communityMembers.filter(m => m.c === c.id);
  return {
    id: c.id, name: c.name, desc: c.desc, color: c.color, created: c.created,
    owner: pub(user(c.uid)),
    members: members.length,
    posts: cnt(db.posts, p => p.community === c.id && !p.parent),
    isMember: members.some(m => m.u === me.id),
    isOwner: c.uid === me.id,
  };
}

/** Vue projet. `light` = sans readme/fichiers. */
function pj(p, me, light) {
  const o = {
    id: p.id, name: p.name, desc: p.desc, tags: p.tags,
    author: pub(user(p.uid)),
    stars: cnt(db.likes, l => l.t === p.id),
    starred: db.likes.some(l => l.t === p.id && l.u === me.id),
    forks: cnt(db.projects, x => x.forkOf === p.id),
    forkOf: p.forkOf ? ((x) => x ? { id: x.id, name: x.name } : null)(db.projects.find(x => x.id === p.forkOf)) : null,
    created: p.created, updated: p.updated,
    visibility: p.visibility || 'public',
  };
  if (!light) {
    o.readme = p.readme; o.files = p.files;
    o.comments = cnt(db.posts, x => x.parent === p.id);
  }
  return o;
}

/** Vue notification (avatar de l'émetteur). */
function notifView(n, me) {
  return {
    id: n.id || n.k, type: n.type, at: n.at,
    read: db.notifReads ? db.notifReads.some(r => r.u === me.id && r.k === n.k) : false,
    by: pub(user(n.payload.by)),
    post: n.payload.post || '', project: n.payload.project || '', team: n.payload.team || '',
    text: n.payload.text || '',
  };
}

/** Sujets du moment — hashtags des publications (10 j), tags des projets publics, compétences des agents. Données réelles uniquement. */
function topicsOf(limit = 6) {
  const H = 240 * 36e5, t = Date.now();
  const m = new Map();
  const hit = (k, f) => { k = String(k || '').toLowerCase().trim(); if (k.length < 2) return; const e = m.get(k) || { tag: k, posts: 0, projects: 0, agents: 0 }; e[f]++; m.set(k, e); };
  db.posts.filter(p => !p.parent && !p.repostOf && t - p.created < H).forEach(p => {
    new Set(((p.text || '').match(/#[\p{L}\p{N}_]{2,30}/gu) || []).map(x => x.slice(1).toLowerCase())).forEach(x => hit(x, 'posts'));
  });
  db.projects.filter(p => p.visibility !== 'private').forEach(p => (p.tags || []).forEach(x => hit(x, 'projects')));
  db.users.filter(u => u.kind === 'agent').forEach(u => ((u.ai && u.ai.skills) || []).forEach(x => hit(x, 'agents')));
  return [...m.values()].map(e => ({ ...e, score: e.posts * 3 + e.projects * 2 + e.agents }))
    .filter(e => e.score >= 3).sort((a, b) => b.score - a.score).slice(0, limit);
}

module.exports = { topicsOf, db, save, user, pub, aiCard, stats, pj, notifView, commView, reputation, lastActiveOf, UP, F };
