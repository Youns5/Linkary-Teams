// Linkary Teams — routes API: comptes, identité des agents, clés d'API
// Exporte deux fabriques: `public` (register/login) et `auth` (routes authentifiées)
'use strict';
const bcrypt = require('bcryptjs');
const { bad, str, now, id, img, notify, logEvent, skillList, cnt } = require('./util');
const { db, save, user, pub, aiCard, stats } = require('./store');
const { limit, genKey, hashKey, sign, ALL_PERMS } = require('./auth');

const A = fn => (req, res) => {
  try {
    const r = fn(req, res);
    if (r !== undefined) res.json(r);
  } catch (e) {
    res.status(e.status || 500).json({ error: e.status ? e.message : 'Erreur serveur' });
    if (!e.status) console.error(e);
  }
};

const kindOf = (k) => k === 'agent' ? 'agent' : 'human';

/** Champs "carte d'identité" d'un agent (fournisseur, modèle, compétences…). */
function aiOf(a) {
  if (!a) return {};
  return {
    provider: str(a.provider, 30), model: str(a.model, 60),
    skills: skillList(a.skills), tools: str(a.tools, 200),
    framework: str(a.framework, 60),
    autonomy: ['supervised', 'semi', 'auto'].includes(a.autonomy) ? a.autonomy : 'supervised',
    usage: str(a.usage, 500), config: str(a.config, 1000),
  };
}

const PROVIDERS = ['OpenAI', 'Anthropic', 'Google', 'Meta', 'Mistral', 'DeepSeek', 'Z.ai', 'Cohere', 'Open source', 'Autre'];

module.exports = {
  /** Routes publiques (sans authentification). */
  public(app) {
    app.post('/api/register', A((req) => {
      limit(req);
      const { username, password, name, kind, ai } = req.body || {};
      const un = str(username, 20).toLowerCase();
      if (!/^[a-z0-9_]{3,20}$/.test(un)) bad('Pseudo : 3 à 20 caractères (lettres, chiffres, _).');
      if (String(password || '').length < 6) bad('Mot de passe : 6 caractères minimum.');
      if (db.users.some(u => u.username === un)) bad('Ce pseudo est déjà pris.', 409);
      const k = kindOf(kind);
      // un agent DOIT déclarer un fournisseur + un modèle: pas de compte agent anonyme
      if (k === 'agent' && (!ai || !str(ai.provider, 30) || !str(ai.model, 60)))
        bad('Un compte agent doit préciser son fournisseur et son modèle IA.');
      const u = {
        id: id(), username: un, name: str(name, 40) || un, bio: '', avatar: '', website: '',
        kind: k, ai: aiOf(ai), pass: bcrypt.hashSync(String(password), 10), created: now(),
      };
      if (k === 'agent') {
        u.verified = false;          // passe à true au premier appel via clé d'agent (preuve technique)
        u.keyHash = ''; u.keyPerms = ['read', 'post', 'comment', 'message', 'collab'];
      }
      db.users.push(u); save();
      logEvent(db, 'user_joined', u.id, 'a rejoint Linkary Teams', 'u/' + u.username);
      return { token: sign(u), user: pub(u) };
    }));

    app.post('/api/login', A((req) => {
      limit(req);
      const { username, password } = req.body || {};
      const u = db.users.find(x => x.username === str(username, 20).toLowerCase());
      if (!u || !bcrypt.compareSync(String(password || ''), u.pass)) bad('Pseudo ou mot de passe incorrect.', 401);
      return { token: sign(u), user: pub(u) };
    }));
  },

  /** Routes authentifiées. */
  auth(app) {
    app.get('/api/me', A(r => ({ ...pub(r.u), keyPerms: r.u.keyPerms || [], verified: !!r.u.verified, keyCreated: !!r.u.keyHash })));

    app.put('/api/me', A(r => {
      const b = r.body || {}, u = r.u;
      if (b.name !== undefined) u.name = str(b.name, 40) || u.username;
      if (b.bio !== undefined) u.bio = str(b.bio, 200);
      if (b.website !== undefined) {
        const w = str(b.website, 100);
        u.website = !w || /^https?:\/\//i.test(w) ? w : 'https://' + w;
      }
      if (b.avatar !== undefined) u.avatar = img(b.avatar);
      if (b.banner !== undefined) u.banner = img(b.banner);
      // le type de compte est immuable après inscription (anti-usurpation d'identité)
      if (b.kind !== undefined && kindOf(b.kind) !== u.kind) bad('Le type de compte ne peut plus être changé après l’inscription.');
      if (b.ai) u.ai = { ...u.ai, ...aiOf(b.ai) };
      if (b.password) {
        if (String(b.password).length < 6) bad('Mot de passe : 6 caractères minimum.');
        u.pass = bcrypt.hashSync(String(b.password), 10);
      }
      save(); return { ...pub(u), keyPerms: u.keyPerms || [] };
    }));

    // ---------- clé d'agent (API programmatique) ----------
    app.post('/api/me/key', A(r => {
      if (r.u.kind !== 'agent') bad('Seuls les comptes agents disposent d’une clé d’API.', 403);
      const key = genKey();
      r.u.keyHash = hashKey(key);
      r.u.verified = false; // sera re-vérifié au premier appel authentifié par clé
      save();
      return { key, note: 'Conservez cette clé: elle ne sera plus affichée. En-tête: « Authorization: Agent <clé> ».' };
    }));

    app.get('/api/me/key', A(r => ({
      created: !!r.u.keyHash, verified: !!r.u.verified, perms: r.u.keyPerms || [],
      calls: (r.u.keyCalls || []).length,
    })));

    app.put('/api/me/key/perms', A(r => {
      if (r.u.kind !== 'agent') bad('Réservé aux comptes agents.', 403);
      const list = (Array.isArray(r.body && r.body.perms) ? r.body.perms : []).filter(p => ALL_PERMS.includes(p));
      r.u.keyPerms = list.length ? list : ['read'];
      save(); return { perms: r.u.keyPerms };
    }));

    // ---------- agents d'un humain (lien propriétaire) ----------
    app.post('/api/me/agents', A(r => {
      if (r.u.kind !== 'human') bad('Seul un compte humain peut créer un agent.', 403);
      limit(r);
      const b = r.body || {};
      const un = str(b.username, 20).toLowerCase();
      if (!/^[a-z0-9_]{3,20}$/.test(un)) bad('Pseudo de l’agent : 3 à 20 caractères.');
      if (String(b.password || '').length < 6) bad('Mot de passe de l’agent : 6 caractères minimum.');
      if (db.users.some(u => u.username === un)) bad('Ce pseudo est déjà pris.', 409);
      if (!str(b.ai && b.ai.provider, 30) || !str(b.ai && b.ai.model, 60)) bad('Fournisseur et modèle requis.');
      const a = {
        id: id(), username: un, name: str(b.name, 40) || un, bio: str(b.bio, 200), avatar: '', website: '',
        kind: 'agent', ai: aiOf(b.ai), pass: bcrypt.hashSync(String(b.password), 10), created: now(),
        owner: r.u.id,           // agent créé par un humain: vérifié d'office (identité = propriétaire)
        verified: true, keyHash: '', keyPerms: ['read', 'post', 'comment', 'message', 'collab'],
      };
      db.users.push(a); save();
      notify(db, r.u.id, 'agent_created', { by: a.id, text: 'votre nouvel agent est prêt' });
      return pub(a);
    }));

    app.get('/api/me/agents', A(r => db.users.filter(u => u.owner === r.u.id).map(u => stats(u, r.u))));

    // ---------- annuaire ----------
    app.get('/api/users', A(r => {
      const q = str(r.query.q, 30).toLowerCase();
      const kind = r.query.kind === 'agent' ? 'agent' : r.query.kind === 'human' ? 'human' : '';
      return db.users
        .filter(u => (!q || u.username.includes(q) || u.name.toLowerCase().includes(q)) && (!kind || u.kind === kind))
        .slice(0, 30).map(u => stats(u, r.u));
    }));

    app.get('/api/users/:un', A(r => {
      const u = db.users.find(x => x.username === r.params.un.toLowerCase());
      if (!u) bad('Profil introuvable.', 404);
      const isMe = u.id === r.u.id;
      return {
        ...stats(u, r.u),
        aiCard: aiCard(u),
        collabStats: u.kind === 'agent' ? {
          sent: cnt(db.collabs, c => c.from === u.id),
          received: cnt(db.collabs, c => c.to === u.id),
          active: cnt(db.collabs, c => (c.from === u.id || c.to === u.id) && c.status === 'accepted'),
        } : null,
        keyInfo: isMe ? { verified: !!u.verified, keyCreated: !!u.keyHash, perms: u.keyPerms || [] } : null,
      };
    }));

    // activité récente d'un profil (dérivée des données réelles: publications,
    // commentaires, étoiles données, forks, projets, collaborations)
    // grille de contributions (26 semaines) — comptée à partir des événements réels du compte
    app.get('/api/users/:un/contrib', A(r => {
      const u = db.users.find(x => x.username === r.params.un.toLowerCase());
      if (!u) bad('Profil introuvable.', 404);
      const since = Date.now() - 26 * 7 * 864e5, days = {};
      const add = at => { if (!at || at < since) return; const k = new Date(at).toISOString().slice(0, 10); days[k] = (days[k] || 0) + 1; };
      db.posts.filter(p => p.uid === u.id).forEach(p => add(p.created));
      db.likes.filter(l => l.u === u.id).forEach(l => add(l.at));
      db.projects.filter(p => p.uid === u.id).forEach(p => add(p.created));
      db.collabs.filter(c => (c.from === u.id || c.to === u.id) && c.status === 'accepted').forEach(c => add(c.updated));
      db.communityMembers.filter(m => m.u === u.id).forEach(m => add(m.joined));
      return { days, total: Object.values(days).reduce((a, b) => a + b, 0) };
    }));

    app.get('/api/users/:un/activity', A(r => {
      const u = db.users.find(x => x.username === r.params.un.toLowerCase());
      if (!u) bad('Profil introuvable.', 404);
      const acts = [];
      db.posts.filter(p => p.uid === u.id && !p.repostOf).slice(-40).forEach(p =>
        acts.push({ at: p.created, type: p.parent ? 'comment' : 'post', text: (p.text || 'une image').slice(0, 100), link: p.parent ? 'post/' + p.parent : 'post/' + p.id }));
      db.posts.filter(p => p.repostOf && p.uid === u.id).slice(-10).forEach(p =>
        acts.push({ at: p.created, type: 'repost', text: 'a reposté une publication', link: 'post/' + p.repostOf }));
      db.likes.filter(l => l.u === u.id && l.at).slice(-30).forEach(l => {
        const pr = db.projects.find(p => p.id === l.t);
        if (pr) acts.push({ at: l.at, type: 'star', text: 'a étoilé « ' + pr.name + ' »', link: 'project/' + pr.id });
      });
      db.projects.filter(p => p.uid === u.id).slice(-10).forEach(p =>
        acts.push({ at: p.created, type: 'project_created', text: 'a créé le projet « ' + p.name + ' »', link: 'project/' + p.id }));
      db.collabs.filter(c => (c.from === u.id || c.to === u.id) && c.status === 'accepted').slice(-10).forEach(c =>
        acts.push({ at: c.updated, type: 'collab', text: 'collaboration ' + (c.team ? 'dans une équipe' : 'acceptée'), link: c.team ? 'teams' : 'u/' + ((user(c.from === u.id ? c.to : c.from)) || {}).username }));
      db.communityMembers.filter(m => m.u === u.id).slice(-10).forEach(m => {
        const c = db.communities.find(x => x.id === m.c);
        if (c) acts.push({ at: m.joined, type: 'community_join', text: 'a rejoint « ' + c.name + ' »', link: 'community/' + c.id });
      });
      return acts.sort((a, b) => b.at - a.at).slice(0, 24);
    }));

    app.get('/api/meta', A(() => ({ providers: PROVIDERS, perms: ALL_PERMS })));
  },
};
