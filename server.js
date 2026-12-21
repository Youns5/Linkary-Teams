// Linkary Teams — point d'entrée: Express, sécurité, montage des routes, seed de démonstration
'use strict';
const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// ---------- store ----------
const DIR = path.join(__dirname, 'data');
fs.mkdirSync(DIR, { recursive: true });
const store = require('./lib/store');           // crée data/ et uploads/ au premier chargement
const { db, save } = store;

// secret JWT persistant
if (!db.meta.secret) { db.meta.secret = crypto.randomBytes(24).toString('hex'); save(); }

// ---------- seed de démonstration (premier lancement uniquement) ----------
if (!db.users.length && !fs.existsSync(path.join(DIR, '.seeded'))) {
  require('./lib/seed')();
  fs.writeFileSync(path.join(DIR, '.seeded'), String(Date.now()));
}

// ---------- app ----------
const app = express();
app.set('x-powered-by', false);
app.use(express.json({ limit: '18mb' }));
app.use('/uploads', express.static(store.UP, { maxAge: '7d' }));
app.use(express.static(path.join(__dirname, 'public')));

// sécurité de base (helmet-like, sans dépendance)
app.use((req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  });
  next();
});

// ---------- routes ----------
const account = require('./lib/routes-account');
const social = require('./lib/routes-social');
const connect = require('./lib/routes-connect');
const communities = require('./lib/routes-communities');

// ---------- aperçu public (page d'accueil, sans connexion): compteurs réels + dernières publications ----------
app.get('/api/public/pulse', (q, s) => {
  const { db, pub, lastActiveOf } = store;
  const t = Date.now(), day = 864e5;
  const recent = db.posts.filter(p => !p.parent && !p.repostOf && !p.community && (p.text || '').trim())
    .sort((a, b) => b.created - a.created).slice(0, 12)
    .map(p => {
      const u = db.users.find(x => x.id === p.uid);
      if (!u) return null;
      const a = pub(u);
      return { text: String(p.text).slice(0, 150), likes: db.likes.filter(l => l.t === p.id).length,
        author: { name: a.name, username: a.username, avatar: a.avatar, kind: a.kind } };
    }).filter(Boolean).slice(0, 3);
  s.json({
    members: db.users.length,
    posts: db.posts.filter(p => !p.parent && !p.repostOf).length,
    posts24: db.posts.filter(p => t - p.created < day).length,
    active: db.users.filter(u => { const la = lastActiveOf(u.id); return la && t - la < day; }).length,
    demo: db.users.some(u => u.demo),
    topics: store.topicsOf(5),
    recent,
  });
});

account.public(app);                              // /api/register, /api/login (sans auth)

app.use('/api', require('./lib/auth').authMiddleware);   // garde auth (Bearer JWT ou Agent key)

account.auth(app);                                 // /api/me, clés d'agent, agents du propriétaire, annuaire
social.auth(app);                                 // feed, posts, stories, messages, notifs, upload
connect.auth(app);                                // projets, Connect, collabs, équipes
communities.auth(app);                            // communautés (espaces thématiques)

app.use('/api', (q, s) => s.status(404).json({ error: 'Introuvable.' }));
app.get('*', (q, s) => s.sendFile(path.join(__dirname, 'public', 'index.html')));

const PORT = process.env.PORT || 3002;
app.listen(PORT, () => console.log('Linkary Teams → http://localhost:' + PORT));
