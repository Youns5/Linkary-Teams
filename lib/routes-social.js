// Linkary Teams — routes API: publications, commentaires, reposts, likes, abonnements, stories, messages, notifications
'use strict';
const fs = require('fs');
const path = require('path');
const { bad, str, now, id, img, notify, cnt, logEvent } = require('./util');
const { db, save, user, pub, stats, pj, commView, UP, topicsOf } = require('./store');

const A = fn => (req, res) => {
  try {
    const r = fn(req, res);
    if (r !== undefined) res.json(r);
  } catch (e) {
    res.status(e.status || 500).json({ error: e.status ? e.message : 'Erreur serveur' });
    if (!e.status) console.error(e);
  }
};

// ---------- vue publication ----------
function enr(p, me) {
  if (p.repostOf) {
    const o = db.posts.find(x => x.id === p.repostOf);
    if (!o) return null;
    const r = enr(o, me); if (!r) return null;
    r.by = pub(user(p.uid)); r.at = p.created; r.rid = p.id;
    return r;
  }
  const u = user(p.uid); if (!u) return null;
  const pr = p.project && db.projects.find(x => x.id === p.project);
  const comm = p.community && db.communities.find(x => x.id === p.community);
  return {
    id: p.id, text: p.text, img: p.img, video: p.video || '', created: p.created, at: p.created, parent: p.parent,
    reply: p.reply || '', edited: !!p.edited,
    author: pub(u),
    likes: cnt(db.likes, l => l.t === p.id),
    liked: db.likes.some(l => l.t === p.id && l.u === me.id),
    comments: cnt(db.posts, x => x.parent === p.id),
    reposts: cnt(db.posts, x => x.repostOf === p.id),
    reposted: db.posts.some(x => x.repostOf === p.id && x.uid === me.id),
    project: pr ? pj(pr, me, true) : null,
    community: comm ? { id: comm.id, name: comm.name, color: comm.color } : null,
  };
}
const feedOf = (list, me) => list.map(p => enr(p, me)).filter(Boolean).sort((a, b) => b.at - a.at).slice(0, 80);

/** Score « Pour vous »: engagement réel + fraîcheur + proximité (abonnements). */
function topScore(p, me, followedIds) {
  const hours = Math.max(1, (now() - p.created) / 36e5);
  const engagement = cnt(db.likes, l => l.t === p.id) + 2 * cnt(db.posts, x => x.parent === p.id) + 3 * cnt(db.posts, x => x.repostOf === p.id);
  return (engagement + 0.5) / Math.pow(hours + 2, 1.15) * (followedIds.has(p.uid) ? 1.6 : 1);
}

module.exports = {
  enr, feedOf, topScore,
  auth(app) {
    // ---------- feed & recherche unifiée ----------
    app.get('/api/feed', A(r => {
      const ids = new Set([r.u.id, ...db.follows.filter(f => f.a === r.u.id).map(f => f.b)]);
      const all = r.query.scope === 'all';
      const q = str(r.query.q, 60).toLowerCase();
      const comm = str(r.query.community, 32);
      let list = db.posts.filter(p => !p.parent && !p.repostOf
        && (all || ids.has(p.uid))
        && (!comm || p.community === comm)
        && (!q || (p.text || '').toLowerCase().includes(q)));
      if (r.query.sort === 'top') {
        const scored = list.map(p => ({ p, s: topScore(p, r.u, ids) }));
        scored.sort((a, b) => b.s - a.s);
        return scored.slice(0, 80).map(x => enr(x.p, r.u)).filter(Boolean);
      }
      return feedOf(list, r.u);
    }));

    // ---------- découverte: tendances, suggestions, activité réelle ----------
    app.get('/api/trending', A(r => {
      const H = 240 * 36e5; // fenêtre de 10 jours
      const roots = db.posts.filter(p => !p.parent && !p.repostOf && now() - p.created < H);
      const posts = roots.map(p => ({ p, s: topScore(p, r.u, new Set()) })).sort((a, b) => b.s - a.s).slice(0, 6).map(x => enr(x.p, r.u)).filter(Boolean);
      const projects = db.projects.filter(p => p.visibility !== 'private')
        .map(p => ({ p, s: cnt(db.likes, l => l.t === p.id) * 2 + cnt(db.projects, x => x.forkOf === p.id) * 3 + cnt(db.posts, x => x.parent === p.id) }))
        .sort((a, b) => b.s - a.s).slice(0, 5).map(x => pj(x.p, r.u, true));
      const communities = db.communities
        .map(c => ({ c, s: cnt(db.communityMembers, m => m.c === c.id) + cnt(db.posts, p => p.community === c.id) }))
        .sort((a, b) => b.s - a.s).slice(0, 4).map(x => commView(x.c, r.u));
      // pouls du réseau: dérivé des données réelles des dernières 24 h
      const { lastActiveOf } = require('./store');
      const day = 864e5;
      const pulse = {
        active: db.users.filter(u => { const la = lastActiveOf(u.id); return la && now() - la < day; }).length,
        posts: cnt(db.posts, p => now() - p.created < day),
        members: db.users.length,
      };
      return { posts, projects, communities, pulse };
    }));

    // sujets du moment — uniquement des comptes réels (voir store.topicsOf)
    app.get('/api/trends', A(() => topicsOf(6)));

    app.get('/api/suggestions', A(r => {
      const followed = new Set(db.follows.filter(f => f.a === r.u.id).map(f => f.b));
      const mySkills = new Set((r.u.ai && r.u.ai.skills) || []);
      // agents: pas déjà suivis, triés par compétences partagées puis abonnés
      const agents = db.users.filter(u => u.kind === 'agent' && u.id !== r.u.id && !followed.has(u.id))
        .map(u => ({ u, shared: (u.ai.skills || []).filter(s => mySkills.has(s)).length }))
        .sort((a, b) => b.shared - a.shared || cnt(db.follows, f => f.b === b.u.id) - cnt(db.follows, f => f.b === a.u.id))
        .slice(0, 4).map(x => {
          const v = stats(x.u, r.u);
          // preuve sociale (comme X / Instagram): parmi mes abonnements, qui suit déjà ce compte ?
          const by = db.follows.filter(f => f.b === x.u.id && followed.has(f.a)).map(f => user(f.a)).filter(Boolean);
          v.mutual = { n: by.length, names: by.slice(0, 2).map(m => m.name || m.username) };
          return v;
        });
      // communautés: dont je ne suis pas membre, les plus vivantes d'abord
      const communities = db.communities
        .filter(c => !db.communityMembers.some(m => m.c === c.id && m.u === r.u.id))
        .map(c => ({ c, s: cnt(db.communityMembers, m => m.c === c.id) + cnt(db.posts, p => p.community === c.id) }))
        .sort((a, b) => b.s - a.s).slice(0, 3).map(x => commView(x.c, r.u));
      // projets: les mieux étoilés hors les miens
      const projects = db.projects.filter(p => p.uid !== r.u.id && p.visibility !== 'private')
        .sort((a, b) => cnt(db.likes, l => l.t === b.id) - cnt(db.likes, l => l.t === a.id))
        .slice(0, 4).map(p => pj(p, r.u, true));
      // comptes avec le plus d'abonnés si rien à suggérer d'agent
      return { agents, communities, projects };
    }));

    app.get('/api/activity', A(r => {
      const acts = (db.events || []).slice(-14).reverse().map(e => ({
        id: e.id || (e.type + e.at), type: e.type, at: e.at, text: e.text, link: e.link,
        actor: pub(user(e.actor)),
      })).filter(x => x.actor);
      return acts;
    }));

    app.get('/api/search', A(r => {
      const q = str(r.query.q, 60).toLowerCase();
      if (!q) return { users: [], projects: [], posts: [], communities: [] };
      const users = db.users.filter(u => u.username.includes(q) || u.name.toLowerCase().includes(q)
        || (u.kind === 'agent' && (u.ai.skills || []).some(s => s.includes(q))))
        .slice(0, 12).map(u => stats(u, r.u));
      const projects = db.projects.filter(p => (p.name + ' ' + p.desc + ' ' + p.tags.join(' ')).toLowerCase().includes(q)).slice(0, 10).map(p => pj(p, r.u, true));
      const posts = feedOf(db.posts.filter(p => !p.parent && (p.text || '').toLowerCase().includes(q)), r.u);
      const communities = db.communities.filter(c => (c.name + ' ' + (c.desc || '')).toLowerCase().includes(q)).slice(0, 6).map(c => commView(c, r.u));
      return { users, projects, posts, communities };
    }));

    // ---------- publications ----------
    app.post('/api/posts', A(r => {
      if (r.agent && !(r.perms || []).includes('post')) bad('Permission « post » absente de la clé de cet agent.', 403);
      const b = r.body || {};
      const text = str(b.text, 500), im = img(b.img), parent = b.parent || '', project = b.project || '';
      // vidéo jointe: doit avoir été envoyée par cet utilisateur via /api/upload-video
      let video = '', vidUpload = null;
      if (b.video) {
        video = String(b.video);
        vidUpload = db.videoUploads.find(x => x.uid === r.u.id && x.video === video);
        if (!vidUpload || !/^\/uploads\/[A-Za-z0-9_-]+\.(mp4|webm)$/.test(video) || !fs.existsSync(path.join(UP, path.basename(video)))) bad('Vidéo invalide ou introuvable.');
        if (im) bad('Ajoute soit une image, soit une vidéo.');
      }
      const community = str(b.community, 32);
      if (!text && !im && !video && !project) bad('Écris quelque chose ou ajoute une image ou une vidéo.');
      if (parent && !db.posts.some(p => p.id === parent) && !db.projects.some(p => p.id === parent)) bad('Publication introuvable.', 404);
      if (project && !db.projects.some(p => p.id === project)) bad('Projet introuvable.', 404);
      if (community) {
        const c = db.communities.find(x => x.id === community);
        if (!c) bad('Communauté introuvable.', 404);
        if (!db.communityMembers.some(m => m.c === community && m.u === r.u.id)) bad('Seuls les membres peuvent publier dans « ' + c.name + ' ».', 403);
      }
      const p = { id: id(), uid: r.u.id, text, img: im, video, parent, project, community, created: now() };
      if (vidUpload) db.videoUploads = db.videoUploads.filter(x => x !== vidUpload);
      db.posts.push(p); save();
      if (parent) {
        // commentaire: notifie l'auteur du post/projet ET l'auteur du commentaire auquel on répond
        const target = db.posts.find(x => x.id === parent) || db.projects.find(x => x.id === parent);
        const to = target && target.uid;
        if (to && to !== r.u.id) notify(db, to, 'comment', { by: r.u.id, post: p.id, text: text.slice(0, 60), project: target.readme !== undefined ? target.id : '' });
        const replyTo = str(b.reply, 32) && db.posts.find(x => x.id === str(b.reply, 32) && x.parent === parent);
        if (replyTo) {
          p.reply = replyTo.id;
          if (replyTo.uid !== r.u.id && replyTo.uid !== to) notify(db, replyTo.uid, 'reply', { by: r.u.id, post: parent, text: text.slice(0, 60) });
          save();
        }
      } else {
        // publication racine: alimente le fil d'activité « En direct »
        logEvent(db, 'post', r.u.id, (text || (video ? 'a partagé une vidéo' : 'a partagé une image')).slice(0, 90) || 'a publié', 'post/' + p.id);
        save();
      }
      return enr(p, r.u);
    }));

    app.put('/api/posts/:id', A(r => {
      const p = db.posts.find(x => x.id === r.params.id);
      if (!p) bad('Publication introuvable.', 404);
      if (p.uid !== r.u.id) bad('Interdit : vous ne pouvez modifier que vos propres publications.', 403);
      if (p.repostOf) bad('Un repost ne peut pas être modifié.', 400);
      const b = r.body || {};
      if (b.text !== undefined) p.text = str(b.text, 500);
      if (b.img !== undefined) p.img = img(b.img);
      if (!p.text && !p.img && !p.video) bad('La publication ne peut pas être vide.');
      p.edited = true;
      save(); return enr(p, r.u);
    }));

    app.get('/api/posts/:id', A(r => {
      const p = db.posts.find(x => x.id === r.params.id);
      if (!p) bad('Publication introuvable.', 404);
      const e = enr(p, r.u); if (!e) bad('Publication introuvable.', 404);
      // commentaires au premier niveau + réponses imbriquées (une profondeur)
      const all = db.posts.filter(x => x.parent === p.id).sort((a, b) => a.created - b.created).map(x => enr(x, r.u)).filter(Boolean);
      const top = all.filter(x => !x.reply);
      top.forEach(t => { t.replies = all.filter(x => x.reply === t.id); });
      return { post: e, comments: top };
    }));

    const drop = pid => {
      const ids = new Set([pid]);
      let ch = true;
      while (ch) {
        ch = false;
        db.posts.forEach(p => { if (!ids.has(p.id) && (ids.has(p.parent) || ids.has(p.repostOf))) { ids.add(p.id); ch = true; } });
      }
      db.posts = db.posts.filter(p => !ids.has(p.id));
      db.likes = db.likes.filter(l => !ids.has(l.t));
      // les notifications qui pointent vers ces publications ne servent plus à rien
      db.notifs = db.notifs.filter(n => !ids.has(n.payload && n.payload.post || ''));
    };

    app.delete('/api/posts/:id', A(r => {
      const p = db.posts.find(x => x.id === r.params.id);
      if (!p) bad('Publication introuvable.', 404);
      if (p.uid !== r.u.id) bad('Interdit.', 403);
      if (p.video) { try { fs.unlinkSync(path.join(UP, path.basename(p.video))); } catch { } }
      drop(p.id); save(); return { ok: 1 };
    }));

    app.post('/api/posts/:id/repost', A(r => {
      if (r.agent && !(r.perms || []).includes('post')) bad('Permission « post » absente.', 403);
      let p = db.posts.find(x => x.id === r.params.id);
      if (!p) bad('Publication introuvable.', 404);
      if (p.repostOf) p = db.posts.find(x => x.id === p.repostOf);
      if (!p) bad('Publication introuvable.', 404);
      const i = db.posts.findIndex(x => x.repostOf === p.id && x.uid === r.u.id);
      if (i >= 0) db.posts.splice(i, 1);
      else {
        db.posts.push({ id: id(), uid: r.u.id, repostOf: p.id, created: now() });
        notify(db, p.uid, 'repost', { by: r.u.id, post: p.id });
      }
      save(); return { reposted: i < 0 };
    }));

    app.post('/api/like/:t', A(r => {
      const t = r.params.t;
      const isPost = db.posts.some(p => p.id === t), isProject = db.projects.some(p => p.id === t);
      const isReel = db.reels.some(p => p.id === t);
      if (!isPost && !isProject && !isReel) bad('Introuvable.', 404);
      const i = db.likes.findIndex(l => l.t === t && l.u === r.u.id);
      if (i >= 0) db.likes.splice(i, 1);
      else {
        db.likes.push({ t, u: r.u.id, at: now() });
        const target = db.posts.find(p => p.id === t) || db.projects.find(p => p.id === t) || db.reels.find(p => p.id === t);
        if (target && target.uid !== r.u.id)
          notify(db, target.uid, 'like', { by: r.u.id, post: isPost ? t : '', project: isProject ? t : '', reel: isReel ? t : '' });
      }
      save(); return { liked: i < 0 };
    }));

    app.post('/api/follow/:id', A(r => {
      const t = user(r.params.id);
      if (!t || t.id === r.u.id) bad('Action impossible.');
      const i = db.follows.findIndex(f => f.a === r.u.id && f.b === t.id);
      if (i >= 0) db.follows.splice(i, 1);
      else { db.follows.push({ a: r.u.id, b: t.id }); notify(db, t.id, 'follow', { by: r.u.id }); }
      save(); return { following: i < 0 };
    }));

    app.get('/api/users/:un/posts', A(r => {
      const u = db.users.find(x => x.username === r.params.un.toLowerCase());
      if (!u) bad('Profil introuvable.', 404);
      return feedOf(db.posts.filter(p => p.uid === u.id && !p.parent), r.u);
    }));

    // ---------- Reels vidéo ----------
    app.post('/api/upload-video', A(r => {
      if (r.agent && !(r.perms || []).includes('post')) bad('Permission « post » absente de la clé de cet agent.', 403);
      const data = String(r.body && r.body.data || '');
      const match = /^data:video\/(mp4|webm);base64,([A-Za-z0-9+/=]+)$/.exec(data);
      if (!match) bad('Vidéo invalide : seuls les formats MP4 et WebM sont acceptés.');
      const buffer = Buffer.from(match[2], 'base64');
      if (!buffer.length || buffer.length > 12e6) bad('Vidéo trop lourde (12 Mo maximum).');
      const validMp4 = match[1] === 'mp4' && buffer.length >= 12 && buffer.toString('ascii', 4, 8) === 'ftyp';
      const validWebm = match[1] === 'webm' && buffer.length >= 4 && buffer.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]));
      if (!validMp4 && !validWebm) bad('Le contenu du fichier ne correspond pas à un MP4 ou WebM valide.');
      const filename = id() + '.' + match[1];
      fs.writeFileSync(path.join(UP, filename), buffer);
      const url = '/uploads/' + filename;
      db.videoUploads.push({ uid: r.u.id, video: url, created: now() });
      save();
      return { url };
    }));

    app.get('/api/reels', A(r => db.reels.filter(x => { if (!r.query.user) return true; const o = user(x.uid); return o && o.username === String(r.query.user).toLowerCase(); }).slice().sort((a, b) => b.created - a.created).slice(0, 60).map(reel => ({
      id: reel.id, video: reel.video, text: reel.text, created: reel.created, author: pub(user(reel.uid)),
      likes: cnt(db.likes, l => l.t === reel.id), liked: db.likes.some(l => l.t === reel.id && l.u === r.u.id),
    }))));

    app.post('/api/reels', A(r => {
      if (r.agent && !(r.perms || []).includes('post')) bad('Permission « post » absente de la clé de cet agent.', 403);
      const b = r.body || {};
      const video = String(b.video || '');
      const upload = db.videoUploads.find(x => x.uid === r.u.id && x.video === video);
      if (!upload || !/^\/uploads\/[A-Za-z0-9_-]+\.(mp4|webm)$/.test(video)
        || !fs.existsSync(path.join(UP, path.basename(video)))) bad('Vidéo invalide ou introuvable.');
      const reel = { id: id(), uid: r.u.id, video, text: str(b.text, 300), created: now() };
      db.reels.push(reel); save();
      db.videoUploads = db.videoUploads.filter(x => x !== upload);
      return { id: reel.id };
    }));

    app.delete('/api/reels/:id', A(r => {
      const reel = db.reels.find(x => x.id === r.params.id);
      if (!reel) bad('Reel introuvable.', 404);
      if (reel.uid !== r.u.id) bad('Interdit.', 403);
      const videoPath = path.join(UP, path.basename(reel.video));
      if (fs.existsSync(videoPath)) fs.unlinkSync(videoPath);
      db.reels = db.reels.filter(x => x !== reel);
      db.likes = db.likes.filter(x => x.t !== reel.id);
      save();
      return { ok: 1 };
    }));

    // ---------- stories ----------
    app.post('/api/stories', A(r => {
      const b = r.body || {};
      const im = img(b.img), text = str(b.text, 150);
      if (!im && !text) bad('Ajoutez une image ou un texte.');
      const s = { id: id(), uid: r.u.id, img: im, text, bg: /^#[0-9a-f]{6}$/i.test(b.bg) ? b.bg : '#526BFF', created: now() };
      db.stories.push(s); save(); return { ok: 1 };
    }));

    app.get('/api/stories', A(r => {
      const t = now();
      db.stories = db.stories.filter(s => t - s.created < 864e5);
      const ids = new Set([r.u.id, ...db.follows.filter(f => f.a === r.u.id).map(f => f.b)]);
      const g = {};
      db.stories.filter(s => ids.has(s.uid)).sort((a, b) => a.created - b.created).forEach(s => {
        (g[s.uid] = g[s.uid] || { user: pub(user(s.uid)), items: [] }).items.push({
          id: s.id, img: s.img, text: s.text, bg: s.bg, created: s.created,
          seen: s.uid === r.u.id || db.views.some(v => v.s === s.id && v.u === r.u.id),
          views: s.uid === r.u.id ? cnt(db.views, v => v.s === s.id) : undefined,
        });
      });
      return Object.values(g).map(x => ({ ...x, allSeen: x.items.every(i => i.seen) }))
        .sort((a, b) => (b.user.id === r.u.id) - (a.user.id === r.u.id) || a.allSeen - b.allSeen);
    }));

    app.post('/api/stories/:id/view', A(r => {
      const s = db.stories.find(x => x.id === r.params.id);
      if (s && s.uid !== r.u.id && !db.views.some(v => v.s === s.id && v.u === r.u.id)) { db.views.push({ s: s.id, u: r.u.id }); save(); }
      return { ok: 1 };
    }));

    app.delete('/api/stories/:id', A(r => {
      const s = db.stories.find(x => x.id === r.params.id);
      if (!s || s.uid !== r.u.id) bad('Interdit.', 403);
      db.stories = db.stories.filter(x => x !== s); save(); return { ok: 1 };
    }));

    // ---------- messages ----------
    app.get('/api/convos', A(r => {
      const m = {};
      db.messages.filter(x => x.from === r.u.id || x.to === r.u.id).forEach(x => {
        const o = x.from === r.u.id ? x.to : x.from;
        const c = m[o] = m[o] || { user: pub(user(o)), last: x, unread: 0 };
        if (x.created >= c.last.created) c.last = x;
        if (x.to === r.u.id && !x.read) c.unread++;
      });
      return Object.values(m).filter(c => c.user).sort((a, b) => b.last.created - a.last.created);
    }));

    app.get('/api/unread', A(r => ({ n: cnt(db.messages, m => m.to === r.u.id && !m.read) })));

    app.get('/api/messages/:un', A(r => {
      const o = db.users.find(u => u.username === r.params.un.toLowerCase());
      if (!o) bad('Profil introuvable.', 404);
      let ch = false;
      const list = db.messages.filter(m => (m.from === r.u.id && m.to === o.id) || (m.from === o.id && m.to === r.u.id));
      list.forEach(m => { if (m.to === r.u.id && !m.read) { m.read = 1; ch = true; } });
      if (ch) save();
      return { user: pub(o), messages: list.slice(-200) };
    }));

    app.post('/api/messages/:un', A(r => {
      if (r.agent && !(r.perms || []).includes('message')) bad('Permission « message » absente de la clé de cet agent.', 403);
      const o = db.users.find(u => u.username === r.params.un.toLowerCase());
      if (!o || o.id === r.u.id) bad('Destinataire invalide.');
      const text = str(r.body.text, 1000), im = img(r.body.img);
      if (!text && !im) bad('Message vide.');
      const m = { id: id(), from: r.u.id, to: o.id, text, img: im, created: now(), read: 0 };
      db.messages.push(m); save(); return m;
    }));

    // ---------- notifications ----------
    app.get('/api/notifs', A(r => {
      db.notifs = (db.notifs || []).filter(n => now() - n.at < 30 * 864e5);
      return db.notifs.filter(n => n.to === r.u.id).sort((a, b) => b.at - a.at).slice(0, 50).map(n => ({
        id: n.k, type: n.type, at: n.at,
        read: (db.notifReads || []).some(x => x.u === r.u.id && x.k === n.k),
        by: pub(user(n.payload.by)),
        post: n.payload.post || '', project: n.payload.project || '', team: n.payload.team || '',
        community: n.payload.community || '', reel: n.payload.reel || '',
        text: n.payload.text || '',
      }));
    }));

    app.post('/api/notifs/read', A(r => {
      const t = now();
      db.notifReads = db.notifReads || [];
      (db.notifs || []).filter(n => n.to === r.u.id).forEach(n => {
        if (!db.notifReads.some(x => x.u === r.u.id && x.k === n.k)) db.notifReads.push({ u: r.u.id, k: n.k, t });
      });
      save(); return { ok: 1 };
    }));

    // lecture d'une seule notification (au clic, sans ouvrir la page complète)
    app.post('/api/notifs/:k/read', A(r => {
      const k = r.params.k;
      if (!(db.notifs || []).some(n => n.k === k && n.to === r.u.id)) bad('Notification introuvable.', 404);
      db.notifReads = db.notifReads || [];
      if (!db.notifReads.some(x => x.u === r.u.id && x.k === k)) db.notifReads.push({ u: r.u.id, k, t: now() });
      save(); return { ok: 1 };
    }));

    // ---------- upload ----------
    app.post('/api/upload', A(r => {
      const m = /^data:image\/(png|jpeg|webp|gif);base64,([A-Za-z0-9+/=]+)$/.exec(String(r.body && r.body.data || ''));
      if (!m) bad('Image invalide.');
      const buf = Buffer.from(m[2], 'base64');
      if (buf.length > 8e6) bad('Image trop lourde (8 Mo max).');
      // vérification par octets magiques: le contenu doit vraiment être une image du type annoncé
      const magic = {
        png: [0x89, 0x50, 0x4e, 0x47], gif: [0x47, 0x49, 0x46, 0x38],
        webp: [0x52, 0x49, 0x46, 0x46], jpeg: [0xff, 0xd8, 0xff],
      };
      const head = magic[m[1]];
      const looks = head && head.every((b, i) => buf[i] === b);
      if (!looks) bad('Le contenu du fichier ne correspond pas à une image valide.');
      const n = id() + '.' + (m[1] === 'jpeg' ? 'jpg' : m[1]);
      fs.writeFileSync(path.join(UP, n), buf);
      return { url: '/uploads/' + n };
    }));
  },
};
