// Linkary Teams — client API centralisé (fetch + session)
'use strict';

/** État de session. */
const Session = {
  me: null,
  token: localStorage.getItem('lk_t') || null,
  unread: 0,
  poll: null,
};

async function api(path, method = 'GET', body) {
  const headers = { 'Content-Type': 'application/json' };
  if (Session.token) headers.Authorization = 'Bearer ' + Session.token;
  let r;
  try {
    r = await fetch('/api' + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw new Error('Réseau indisponible — vérifiez votre connexion.');
  }
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && Session.token && path !== '/login') { Session.logout(); throw new Error(j.error || 'Session expirée'); }
  if (!r.ok) throw new Error(j.error || 'Erreur réseau');
  return j;
}

Session.logout = () => {
  localStorage.removeItem('lk_t');
  Session.token = null; Session.me = null;
  location.hash = '';
  boot();
};

Session.save = () => { localStorage.setItem('lk_t', Session.token); };
