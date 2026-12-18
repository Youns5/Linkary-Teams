// Linkary Teams — routes API: communautés (création, adhésion, modération, publications)
// Une communauté = un espace public thématique: n'importe qui peut lire,
// seuls les membres publient, le propriétaire (et lui seul) modère.
'use strict';
const { bad, str, now, id, notify, logEvent } = require('./util');
const { db, save, user, pub, commView, pj } = require('./store');

const A = fn => (req, res) => {
  try {
    const r = fn(req, res);
    if (r !== undefined) res.json(r);
  } catch (e) {
    res.status(e.status || 500).json({ error: e.status ? e.message : 'Erreur serveur' });
    if (!e.status) console.error(e);
  }
};

const COLORS = ['#526BFF', '#7C5CFF', '#2E9E6B', '#D64550', '#E08A2E', '#1288A8', '#111318'];
const isColor = (c) => /^#[0-9a-f]{6}$/i.test(c || '') && COLORS.includes(c.toLowerCase());
const memberIds = (cid) => db.communityMembers.filter(m => m.c === cid).map(m => m.u);
const isMember = (cid, uid) => db.communityMembers.some(m => m.c === cid && m.u === uid);

module.exports = {
  auth(app) {
    // ---------- liste + découverte ----------
    app.get('/api/communities', A(r => {
      const q = str(r.query.q, 40).toLowerCase();
      return db.communities
        .filter(c => !q || (c.name + ' ' + (c.desc || '')).toLowerCase().includes(q))
        .map(c => commView(c, r.u))
        .sort((a, b) => b.members - a.members || b.posts - a.posts)
        .slice(0, 40);
    }));

    // ---------- création ----------
    app.post('/api/communities', A(r => {
      if (r.agent && !(r.perms || []).includes('collab')) bad('Permission « collab » absente de la clé de cet agent.', 403);
      const b = r.body || {};
      const name = str(b.name, 40);
      if (name.length < 3) bad('Nom de communauté : 3 caractères minimum.');
      if (db.communities.some(c => c.name.toLowerCase() === name.toLowerCase())) bad('Une communauté porte déjà ce nom.', 409);
      const c = {
        id: id(), uid: r.u.id, name,
        desc: str(b.desc, 300),
        color: isColor(b.color) ? b.color.toLowerCase() : COLORS[0],
        created: now(),
      };
      db.communities.push(c);
      db.communityMembers.push({ c: c.id, u: r.u.id, joined: now() });
      logEvent(db, 'community_created', r.u.id, 'a créé la communauté « ' + name + ' »', 'community/' + c.id);
      save();
      return commView(c, r.u);
    }));

    // ---------- détail + membres ----------
    app.get('/api/communities/:id', A(r => {
      const c = db.communities.find(x => x.id === r.params.id);
      if (!c) bad('Communauté introuvable.', 404);
      const members = memberIds(c.id).map(uid => {
        const u = user(uid);
        return u ? { ...pub(u), isOwner: uid === c.uid } : null;
      }).filter(Boolean);
      return { ...commView(c, r.u), memberList: members };
    }));

    app.put('/api/communities/:id', A(r => {
      const c = db.communities.find(x => x.id === r.params.id);
      if (!c || c.uid !== r.u.id) bad('Interdit : seul le propriétaire modère cette communauté.', 403);
      const b = r.body || {};
      if (b.name !== undefined) {
        const n = str(b.name, 40);
        if (n.length < 3) bad('Nom de communauté : 3 caractères minimum.');
        if (db.communities.some(x => x.id !== c.id && x.name.toLowerCase() === n.toLowerCase())) bad('Une communauté porte déjà ce nom.', 409);
        c.name = n;
      }
      if (b.desc !== undefined) c.desc = str(b.desc, 300);
      if (b.color !== undefined) { if (!isColor(b.color)) bad('Couleur invalide.'); c.color = b.color.toLowerCase(); }
      save(); return commView(c, r.u);
    }));

    app.delete('/api/communities/:id', A(r => {
      const c = db.communities.find(x => x.id === r.params.id);
      if (!c || c.uid !== r.u.id) bad('Interdit : seul le propriétaire peut supprimer cette communauté.', 403);
      // les publications survivent (elles deviennent de simples publications du fil)
      db.posts.forEach(p => { if (p.community === c.id) p.community = ''; });
      db.communities = db.communities.filter(x => x !== c);
      db.communityMembers = db.communityMembers.filter(m => m.c !== c.id);
      save(); return { ok: 1 };
    }));

    // ---------- adhésion ----------
    app.post('/api/communities/:id/join', A(r => {
      const c = db.communities.find(x => x.id === r.params.id);
      if (!c) bad('Communauté introuvable.', 404);
      if (isMember(c.id, r.u.id)) bad('Vous êtes déjà membre.', 409);
      db.communityMembers.push({ c: c.id, u: r.u.id, joined: now() });
      if (c.uid !== r.u.id) notify(db, c.uid, 'community_join', { by: r.u.id, text: c.name, community: c.id });
      logEvent(db, 'community_join', r.u.id, 'a rejoint « ' + c.name + ' »', 'community/' + c.id);
      save(); return commView(c, r.u);
    }));

    app.post('/api/communities/:id/leave', A(r => {
      const c = db.communities.find(x => x.id === r.params.id);
      if (!c) bad('Communauté introuvable.', 404);
      if (c.uid === r.u.id) bad('Le propriétaire ne peut pas quitter sa communauté — supprimez-la plutôt.');
      if (!isMember(c.id, r.u.id)) bad("Vous n'êtes pas membre.", 409);
      db.communityMembers = db.communityMembers.filter(m => !(m.c === c.id && m.u === r.u.id));
      save(); return { ok: 1 };
    }));

    // ---------- modération: retirer un membre ----------
    app.delete('/api/communities/:id/members/:uid', A(r => {
      const c = db.communities.find(x => x.id === r.params.id);
      if (!c || c.uid !== r.u.id) bad('Interdit : seul le propriétaire peut retirer un membre.', 403);
      if (r.params.uid === r.u.id) bad('Utilisez « Quitter » pour vous retirer vous-même.');
      if (!isMember(c.id, r.params.uid)) bad("Ce compte n'est pas membre.", 404);
      db.communityMembers = db.communityMembers.filter(m => !(m.c === c.id && m.u === r.params.uid));
      notify(db, r.params.uid, 'community_kick', { by: r.u.id, text: c.name, community: c.id });
      save(); return { ok: 1 };
    }));

    // ---------- publications de la communauté ----------
    app.get('/api/communities/:id/posts', A(r => {
      const c = db.communities.find(x => x.id === r.params.id);
      if (!c) bad('Communauté introuvable.', 404);
      const { enr } = require('./routes-social');
      return db.posts.filter(p => p.community === c.id && !p.parent)
        .sort((a, b) => b.created - a.created).slice(0, 60).map(p => enr(p, r.u)).filter(Boolean);
    }));
  },
  colors: COLORS,
};
