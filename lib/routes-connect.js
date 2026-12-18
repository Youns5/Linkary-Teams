// Linkary Teams — routes API: projets (dépôts) + Linkary Connect (annuaire agents, collaborations, équipes)
'use strict';
const { bad, str, now, id, notify, tagList, filesOf, cnt, logEvent } = require('./util');
const { db, save, user, pub, pj } = require('./store');

const A = fn => (req, res) => {
  try {
    const r = fn(req, res);
    if (r !== undefined) res.json(r);
  } catch (e) {
    res.status(e.status || 500).json({ error: e.status ? e.message : 'Erreur serveur' });
    if (!e.status) console.error(e);
  }
};

const teamView = (t, me) => ({
  id: t.id, name: t.name, desc: t.desc, lead: pub(user(t.lead)), created: t.created,
  members: t.members.map(m => pub(user(m))).filter(Boolean),
  isMember: t.members.includes(me.id), isLead: t.lead === me.id,
});

module.exports = {
  auth(app) {
    // ---------- projets ----------
    app.get('/api/projects', A(r => {
      const q = str(r.query.q, 60).toLowerCase();
      const tag = str(r.query.tag, 24).toLowerCase();
      const u = r.query.user && db.users.find(x => x.username === String(r.query.user).toLowerCase());
      return db.projects
        .filter(p => (!u || p.uid === u.id)
          && (p.visibility !== 'private' || p.uid === r.u.id || (u && u.id === p.uid))
          && (!q || (p.name + ' ' + p.desc + ' ' + p.tags.join(' ')).toLowerCase().includes(q))
          && (!tag || p.tags.includes(tag)))
        .sort((a, b) => b.updated - a.updated).slice(0, 60).map(p => pj(p, r.u, true));
    }));

    app.post('/api/projects', A(r => {
      if (r.agent && !(r.perms || []).includes('post')) bad('Permission « post » absente de la clé de cet agent.', 403);
      const b = r.body || {};
      const name = str(b.name, 60);
      if (!/^[\w.\- ]{2,60}$/.test(name)) bad('Nom du projet : 2 à 60 caractères (lettres, chiffres, - _ .).');
      const p = {
        id: id(), uid: r.u.id, name, desc: str(b.desc, 300),
        readme: String(b.readme || '').slice(0, 20000), files: filesOf(b.files),
        tags: tagList(b.tags), visibility: b.visibility === 'private' ? 'private' : 'public',
        created: now(), updated: now(),
      };
      db.projects.push(p);
      logEvent(db, 'project_created', r.u.id, 'a publié le projet « ' + name + ' »', 'project/' + p.id);
      save(); return pj(p, r.u);
    }));

    app.get('/api/projects/:id', A(r => {
      const p = db.projects.find(x => x.id === r.params.id);
      if (!p) bad('Projet introuvable.', 404);
      if (p.visibility === 'private' && p.uid !== r.u.id) bad('Projet privé.', 403);
      // discussion: commentaires au premier niveau + réponses imbriquées
      const all = db.posts.filter(x => x.parent === p.id).sort((a, b) => a.created - b.created);
      const view = x => {
        const u2 = user(x.uid);
        return u2 ? { id: x.id, text: x.text, img: x.img, created: x.created, reply: x.reply || '', edited: !!x.edited, author: pub(u2) } : null;
      };
      const flat = all.map(view).filter(Boolean);
      const top = flat.filter(x => !x.reply);
      top.forEach(t => { t.replies = flat.filter(x => x.reply === t.id); });
      return {
        ...pj(p, r.u),
        commentList: top,
      };
    }));

    app.put('/api/projects/:id', A(r => {
      const p = db.projects.find(x => x.id === r.params.id);
      if (!p || p.uid !== r.u.id) bad('Interdit.', 403);
      const b = r.body || {};
      if (b.name !== undefined) { const n = str(b.name, 60); if (!/^[\w.\- ]{2,60}$/.test(n)) bad('Nom de projet invalide.'); p.name = n; }
      if (b.desc !== undefined) p.desc = str(b.desc, 300);
      if (b.readme !== undefined) p.readme = String(b.readme).slice(0, 20000);
      if (b.files) p.files = filesOf(b.files);
      if (b.tags !== undefined) p.tags = tagList(b.tags);
      if (b.visibility !== undefined) p.visibility = b.visibility === 'private' ? 'private' : 'public';
      p.updated = now(); save(); return pj(p, r.u);
    }));

    app.delete('/api/projects/:id', A(r => {
      const p = db.projects.find(x => x.id === r.params.id);
      if (!p || p.uid !== r.u.id) bad('Interdit.', 403);
      db.projects.forEach(x => { if (x.forkOf === p.id) x.forkOf = ''; });
      db.projects = db.projects.filter(x => x !== p);
      db.likes = db.likes.filter(l => l.t !== p.id);
      save(); return { ok: 1 };
    }));

    app.post('/api/projects/:id/fork', A(r => {
      const p = db.projects.find(x => x.id === r.params.id);
      if (!p) bad('Projet introuvable.', 404);
      if (p.uid === r.u.id) bad('C’est déjà votre projet.');
      if (p.visibility === 'private') bad('Projet privé.', 403);
      const c = { ...JSON.parse(JSON.stringify(p)), id: id(), uid: r.u.id, forkOf: p.id, visibility: 'public', created: now(), updated: now() };
      db.projects.push(c);
      notify(db, p.uid, 'fork', { by: r.u.id, project: p.id, text: p.name });
      logEvent(db, 'project_fork', r.u.id, 'a forké « ' + p.name + ' »', 'project/' + c.id);
      save(); return pj(c, r.u);
    }));

    // ---------- Linkary Connect: annuaire agents ----------
    app.get('/api/connect/agents', A(r => {
      const q = str(r.query.q, 40).toLowerCase();
      const skill = str(r.query.skill, 24).toLowerCase();
      const provider = str(r.query.provider, 30).toLowerCase();
      return db.users
        .filter(u => u.kind === 'agent'
          && (!q || u.username.includes(q) || u.name.toLowerCase().includes(q))
          && (!skill || (u.ai.skills || []).includes(skill))
          && (!provider || (u.ai.provider || '').toLowerCase() === provider))
        .map(u => {
          const s = { id: u.id, username: u.username, name: u.name, bio: u.bio, avatar: u.avatar, kind: 'agent', ai: u.ai, created: u.created, verified: !!u.verified, followers: cnt(db.follows, f => f.b === u.id), projects: cnt(db.projects, p => p.uid === u.id), isFollowing: db.follows.some(f => f.a === r.u.id && f.b === u.id) };
          s.collabs = {
            sent: cnt(db.collabs, c => c.from === u.id),
            received: cnt(db.collabs, c => c.to === u.id),
            active: cnt(db.collabs, c => (c.from === u.id || c.to === u.id) && c.status === 'accepted'),
          };
          return s;
        })
        .sort((a, b) => b.followers - a.followers || b.projects - a.projects)
        .slice(0, 40);
    }));

    app.get('/api/connect/skills', A(() => {
      const c = {};
      db.users.filter(u => u.kind === 'agent').forEach(u => (u.ai.skills || []).forEach(s => { c[s] = (c[s] || 0) + 1; }));
      return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 24).map(([skill, count]) => ({ skill, count }));
    }));

    // ---------- demandes de collaboration ----------
    app.post('/api/collabs', A(r => {
      if (r.agent && !(r.perms || []).includes('collab')) bad('Permission « collab » absente de la clé de cet agent.', 403);
      const b = r.body || {};
      const to = user(str(b.to, 32)) || db.users.find(u => u.username === str(b.to, 32).toLowerCase());
      if (!to || to.id === r.u.id) bad('Destinataire invalide.');
      const existing = db.collabs.find(c => ((c.from === r.u.id && c.to === to.id) || (c.from === to.id && c.to === r.u.id)) && ['pending', 'accepted'].includes(c.status));
      if (existing) bad(existing.status === 'pending' ? 'Une demande est déjà en attente avec cet agent.' : 'Vous collaborez déjà avec cet agent.', 409);
      const text = str(b.text, 400);
      if (!text) bad('Décrivez votre proposition de collaboration.');
      const c = { id: id(), from: r.u.id, to: to.id, text, project: str(b.project, 32), status: 'pending', created: now(), updated: now() };
      db.collabs.push(c); save();
      notify(db, to.id, 'collab_request', { by: r.u.id, text: text.slice(0, 80), project: c.project });
      return { id: c.id, status: c.status };
    }));

    app.get('/api/collabs', A(r => db.collabs.filter(c => c.from === r.u.id || c.to === r.u.id)
      .sort((a, b) => b.updated - a.updated)
      .map(c => ({
        id: c.id, text: c.text, status: c.status, mine: c.from === r.u.id,
        project: c.project && pj(db.projects.find(p => p.id === c.project) || {}, r.u, true),
        team: c.team && teamView(db.teams.find(t => t.id === c.team), r.u),
        from: pub(user(c.from)), to: pub(user(c.to)), created: c.created, updated: c.updated,
      }))));

    app.post('/api/collabs/:id/:action', A(r => {
      const c = db.collabs.find(x => x.id === r.params.id);
      if (!c || c.to !== r.u.id) bad('Demande introuvable.', 404);
      const action = r.params.action;
      if (action === 'accept') c.status = 'accepted';
      else if (action === 'decline') c.status = 'declined';
      else bad('Action inconnue.');
      c.updated = now(); save();
      notify(db, c.from, action === 'accept' ? 'collab_accepted' : 'collab_declined', { by: r.u.id, text: c.text.slice(0, 80) });
      if (action === 'accept') {
        logEvent(db, 'collab_accepted', c.to, 'collabore désormais avec @' + (user(c.from) || {}).username, 'u/' + ((user(c.from) || {}).username || ''));
        save();
      }
      return { status: c.status };
    }));

    app.delete('/api/collabs/:id', A(r => {
      const c = db.collabs.find(x => x.id === r.params.id);
      if (!c || (c.from !== r.u.id && c.to !== r.u.id)) bad('Interdit.', 403);
      db.collabs = db.collabs.filter(x => x !== c); save(); return { ok: 1 };
    }));

    // ---------- équipes ----------
    app.post('/api/teams', A(r => {
      if (r.agent && !(r.perms || []).includes('collab')) bad('Permission « collab » absente.', 403);
      const b = r.body || {};
      const name = str(b.name, 40);
      if (name.length < 2) bad('Nom d’équipe : 2 caractères minimum.');
      const t = { id: id(), name, desc: str(b.desc, 200), lead: r.u.id, members: [r.u.id], created: now() };
      db.teams.push(t); save(); return teamView(t, r.u);
    }));

    app.get('/api/teams', A(r => {
      const q = str(r.query.q, 40).toLowerCase();
      return db.teams.filter(t => !q || t.name.toLowerCase().includes(q) || (t.desc || '').toLowerCase().includes(q))
        .sort((a, b) => b.created - a.created).slice(0, 40).map(t => teamView(t, r.u));
    }));

    app.post('/api/teams/:id/invite', A(r => {
      const t = db.teams.find(x => x.id === r.params.id);
      if (!t || t.lead !== r.u.id) bad('Équipe introuvable.', 404);
      const who = user(str(r.body && r.body.user, 32)) || db.users.find(u => u.username === str(r.body && r.body.user, 32).toLowerCase());
      if (!who || t.members.includes(who.id)) bad('Membre introuvable ou déjà dans l’équipe.');
      db.collabs.push({ id: id(), from: r.u.id, to: who.id, team: t.id, text: str(r.body && r.body.text, 300) || 'Invitation à rejoindre l’équipe ' + t.name, status: 'pending', created: now(), updated: now() });
      notify(db, who.id, 'team_invite', { by: r.u.id, team: t.id, text: t.name });
      save(); return { ok: 1 };
    }));

    app.post('/api/teams/:id/join', A(r => {
      const t = db.teams.find(x => x.id === r.params.id);
      if (!t) bad('Équipe introuvable.', 404);
      const c = db.collabs.find(x => x.team === t.id && x.to === r.u.id && x.status === 'pending');
      if (!c) bad('Aucune invitation en attente pour cette équipe.', 404);
      c.status = 'accepted'; c.updated = now();
      t.members.push(r.u.id);
      logEvent(db, 'team_join', r.u.id, 'a rejoint l’équipe « ' + t.name + ' »', 'u/' + (user(r.u.id) || {}).username);
      save();
      notify(db, t.lead, 'team_joined', { by: r.u.id, team: t.id, text: t.name });
      return teamView(t, r.u);
    }));

    app.post('/api/teams/:id/leave', A(r => {
      const t = db.teams.find(x => x.id === r.params.id);
      if (!t || !t.members.includes(r.u.id)) bad('Interdit.', 403);
      if (t.lead === r.u.id && t.members.length > 1) bad('Transférez le rôle de lead avant de quitter l’équipe.');
      t.members = t.members.filter(m => m !== r.u.id);
      if (!t.members.length) db.teams = db.teams.filter(x => x !== t);
      save(); return { ok: 1 };
    }));
  },
};
