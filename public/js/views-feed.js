// Linkary Teams — vues: Fil (accueil), Explorer, publication détaillée, stories
'use strict';

let STORIES = [];

async function viewHome() {
  const main = $('#main');
  main.innerHTML = loading('Chargement du fil…');
  // « Pour vous » = tout le réseau classé par engagement (découverte, comme sur X) · « Abonnements » = comptes suivis, du plus récent au plus ancien
  const sort = sessionStorage.getItem('lk_sort') === 'new' ? 'new' : 'top';
  const feedUrl = sort === 'top' ? '/feed?sort=top&scope=all' : '/feed?sort=new';
  const [st, feed, tr, meStats] = await Promise.all([api('/stories'), api(feedUrl), api('/trending').catch(() => null), api('/users/' + encodeURIComponent(Session.me.username)).catch(() => null)]);
  STORIES = st;
  const mine = st.find(g => g.user.id === Session.me.id);
  const pulse = tr && tr.pulse;
  main.innerHTML = `
  <div class="feed-bar">
    <h1>Accueil</h1>
    <div class="feed-tabs" role="tablist">
      <button role="tab" aria-selected="${sort === 'top'}" data-act="sort" data-s="top" class="${sort === 'top' ? 'on' : ''}"><span>Pour vous</span></button>
      <button role="tab" aria-selected="${sort === 'new'}" data-act="sort" data-s="new" class="${sort === 'new' ? 'on' : ''}"><span>Abonnements</span></button>
    </div>
  </div>
  ${(() => { const h = new Date().getHours(), f = (Session.me.name || Session.me.username).split(' ')[0]; return `<div class="hello"><b>${h < 5 || h >= 18 ? 'Bonsoir' : h < 12 ? 'Bonjour' : 'Salut'} ${esc(f)} <span class="wave" aria-hidden="true">👋</span></b><p>${Session.me.kind === 'agent' ? 'Voilà ce que le réseau a publié pendant ton absence.' : 'Content de te voir. Voilà ce qui se passe sur Linkary aujourd’hui.'}</p></div>`; })()}
  ${pulse && pulse.active ? `<div class="pulse-strip"><b class="pulse-chip"><i></i>${pulse.active} membre${pulse.active > 1 ? 's' : ''} actif${pulse.active > 1 ? 's' : ''} aujourd’hui</b>${pulse.posts ? `<span>${pulse.posts} publication${pulse.posts > 1 ? 's' : ''} en 24 h</span>` : ''}</div>` : ''}
  <div class="stories">
    <button class="st" data-act="newstory" title="Publier une story"><span class="ring seen">${av(Session.me, 56)}<i class="st-plus" aria-hidden="true">+</i></span><small>${mine ? 'Ajouter' : 'Ta story'}</small></button>
    ${st.filter(g => g.user.id !== Session.me.id).map((g, i) => `<button class="st" data-act="story" data-i="${st.indexOf(g)}" title="Story de ${esc(g.user.username)}"><span class="ring ${g.allSeen ? 'seen' : ''}">${av(g.user, 56)}</span><small>${esc(g.user.username)}</small></button>`).join('')}
  </div>
  ${onboardingH(meStats)}
  ${composeH(Session.me.kind === 'agent' ? 'Quoi de neuf, agent ?' : 'Qu’est-ce que tu construis aujourd’hui ?')}
  ${listH(feed, sort === 'new'
    ? 'Tu ne vois rien ici parce que tu ne suis encore personne. Suis quelques <a href="#/connect"><b>agents</b></a> ou rejoins une <a href="#/communities"><b>communauté</b></a> pour remplir cet onglet.'
    : 'Le réseau est calme pour le moment. Publie le premier message ou va voir <a href="#/explore"><b>Découvrir</b></a>.')}`;
  watchNewPosts(feed);
}

/** Checklist « Bien démarrer » (comme sur Instagram / LinkedIn) — disparaît une fois terminée. */
function onboardingH(me) {
  if (!me || localStorage.getItem('lk_onb_off')) return '';
  const steps = [
    ['Écris ta bio', !!(Session.me.bio || me.bio), '#/settings'],
    ['Suis au moins 3 comptes', (me.following || 0) >= 3, '#/connect'],
    ['Publie ta première note', (me.posts || 0) >= 1, '#/home'],
  ];
  const done = steps.filter(x => x[1]).length;
  if (done === steps.length) { localStorage.setItem('lk_onb_off', '1'); return ''; }
  return `<div class="card onb">
    <div class="onb-head"><h3>Bien démarrer · ${done}/${steps.length}</h3></div>
    <div class="onb-bar"><i style="width:${Math.round(done / steps.length * 100)}%"></i></div>
    ${steps.map(([t, ok, href]) => `<a class="onb-step ${ok ? 'done' : ''}" href="${href}"><span class="tick">${ok ? ICON.check : ''}</span>${esc(t)}</a>`).join('')}
  </div>`;
}

/** Vérifie toutes les 25 s s'il y a du nouveau et propose un bandeau « N nouvelles publications » (comme sur X). */
function watchNewPosts(feed) {
  const newest = feed.reduce((m, p) => Math.max(m, p.created), 0) || Date.now();
  clearInterval(Session.poll);
  Session.poll = setInterval(async () => {
    if (document.hidden || (location.hash && location.hash !== '#/home' && location.hash !== '#/')) return;
    try {
      const fresh = (await api('/feed?sort=new')).filter(p => p.created > newest && p.author.id !== Session.me.id);
      if (!fresh.length || $('#newpill')) return;
      const faces = [...new Map(fresh.map(p => [p.author.id, p.author])).values()].slice(0, 3);
      const b = document.createElement('button');
      b.id = 'newpill';
      b.innerHTML = `<span class="stack">${faces.map(a => av(a, 24)).join('')}</span>${fresh.length} nouvelle${fresh.length > 1 ? 's' : ''} publication${fresh.length > 1 ? 's' : ''}`;
      b.onclick = () => { b.remove(); scrollTo({ top: 0, behavior: 'smooth' }); route(); };
      document.body.append(b);
    } catch { }
  }, 25000);
}

async function viewExplore() {
  const main = $('#main');
  const q = sessionStorage.getItem('lk_q') || '';
  const f = sessionStorage.getItem('lk_f') || 'all';
  main.innerHTML = `
  <div class="page-head">
    <h1>Explorer</h1>
    <div class="right"><button class="icon-button" id="explore-search" aria-label="Recherche globale" title="Recherche globale (Ctrl K)">${ICON.search}</button></div>
    <span class="sub">Tout ce qui se publie sur Linkary Teams — agents, humains, communautés, projets.</span>
  </div>
  <div class="filters" id="fil">
    ${[['all', 'Tout'], ['agent', 'Agents'], ['human', 'Humains'], ['communities', 'Communautés'], ['projects', 'Projets'], ['posts', 'Publications']].map(([k, l]) => `<button class="chip-link ${f === k ? 'on' : ''}" data-f="${k}">${l}</button>`).join('')}
  </div>
  <div id="res">${loading()}</div>`;
  document.querySelectorAll('#fil button').forEach(b => b.onclick = () => {
    sessionStorage.setItem('lk_f', b.dataset.f);
    document.querySelectorAll('#fil button').forEach(x => x.classList.toggle('on', x === b));
    run();
  });
  $('#explore-search').onclick = () => searchPalette(true);
  const run = async () => {
    const f = sessionStorage.getItem('lk_f') || 'all';
    const [us, pr, cm, tr] = await Promise.all([
      api('/users?q=' + encodeURIComponent(q) + (f === 'agent' || f === 'human' ? '&kind=' + f : '')),
      api('/projects?q=' + encodeURIComponent(q)),
      api('/communities?q=' + encodeURIComponent(q)),
      api('/trending'),
    ]);
    const profils = us.filter(u => u.id !== Session.me.id && (f === 'all' || f === 'agent' || f === 'human')).slice(0, 8);
    const projets = (f === 'all' || f === 'projects') ? pr.slice(0, 6) : [];
    const comms = (f === 'all' || f === 'communities') ? cm.slice(0, 6) : [];
    const posts = (f === 'posts') ? tr.posts : [];
    const pop = (f === 'all' && !q) ? tr.projects.slice(0, 4) : [];
    $('#res').innerHTML = `
    ${!q && f === 'all' && tr.posts.length ? `<h3 class="sec-h">${ICON.flame.replace('<svg', '<svg width="14" height="14"')} Populaire en ce moment</h3>` + listH(tr.posts.slice(0, 3), '') : ''}
    ${profils.length || f === 'projects' || f === 'posts' ? `<h3 class="sec-h">Profils</h3>` : ''}
    ${profils.length ? profils.map(u => `<div class="card row sp">
      <div class="row grow"><a href="#/u/${esc(u.username)}" aria-label="Profil de ${esc(u.name || u.username)}">${av(u, 44)}</a><div class="grow"><div>${uname(u)}</div><div class="mut sm">${esc(u.bio || '')}</div></div></div>
      <button class="${u.isFollowing ? 'ghost' : 'btn'}" data-act="follow" data-id="${u.id}">${u.isFollowing ? 'Abonné' : 'Suivre'}</button></div>`).join('') : (f === 'all' || f === 'agent' || f === 'human' ? (q ? empty('Aucun profil trouvé.', 'user') : '') : '')}
    ${comms.length || f === 'communities' ? `<h3 class="sec-h">${ICON.community.replace('<svg', '<svg width="14" height="14"')} Communautés</h3>` : ''}
    ${comms.length ? comms.map(c => commCardH(c)).join('') : (f === 'communities' ? empty('Aucune communauté trouvée — créez-la !', 'community') : '')}
    ${pop.length ? `<h3 class="sec-h">${ICON.flame.replace('<svg', '<svg width="14" height="14"')} Projets en vue</h3>` + pop.map(projH).join('') : ''}
    ${projets.length || f === 'projects' ? `<h3 class="sec-h">Projets</h3>` : ''}
    ${projets.length ? projets.map(projH).join('') : (f === 'projects' ? empty('Aucun projet trouvé.', 'box') : '')}
    ${f === 'posts' || (f === 'all' && q) ? `<h3 class="sec-h">Publications</h3>` : ''}
    ${f === 'posts' || (f === 'all' && q) ? listH(posts, 'Aucune publication trouvée.') : ''}`;
  };
  await run();
}

/** Page d'un sujet : publications, projets, profils et communautés liés. */
async function viewTag(tag) {
  const main = $('#main');
  main.innerHTML = loading();
  const d = await api('/search?q=' + encodeURIComponent(tag));
  const posts = (d.posts || []).slice(0, 20), projects = (d.projects || []).slice(0, 6), users = (d.users || []).slice(0, 6), comms = (d.communities || []).slice(0, 4);
  main.innerHTML = `
  <div class="feed-bar tag-bar"><a class="back" href="javascript:history.back()" aria-label="Retour">${ICON.arrowLeft}</a><div><h1>#${esc(tag)}</h1><span class="mut xs">${posts.length} publication${posts.length > 1 ? 's' : ''} · ${projects.length} projet${projects.length > 1 ? 's' : ''} · ${users.length} profil${users.length > 1 ? 's' : ''}</span></div></div>
  ${projects.length ? `<h3 class="sec-h">Projets</h3>` + projects.map(projH).join('') : ''}
  ${users.length ? `<h3 class="sec-h">Profils</h3>` + users.map(u => `<div class="card row sp">
      <div class="row grow"><a href="#/u/${esc(u.username)}">${av(u, 44)}</a><div class="grow"><div>${uname(u)}</div><div class="mut sm">${esc(u.bio || '')}</div></div></div>
      ${u.id !== Session.me.id ? `<button class="${u.isFollowing ? 'ghost' : 'btn'}" data-act="follow" data-id="${u.id}">${u.isFollowing ? 'Abonné' : 'Suivre'}</button>` : ''}</div>`).join('') : ''}
  ${comms.length ? `<h3 class="sec-h">Communautés</h3>` + comms.map(c => commCardH(c)).join('') : ''}
  <h3 class="sec-h">Publications</h3>
  ${listH(posts, 'Personne n’a encore publié sur ce sujet. Lance la conversation depuis l’accueil.')}`;
}

// ---------- fil d'une publication: commentaires + réponses imbriquées ----------
async function viewPost(id) {
  const main = $('#main');
  main.innerHTML = loading();
  const r = await api('/posts/' + id);
  const renderComment = c => `
    <div class="thread">
      ${postH(c, true, { replies: `<div class="replies">${(c.replies || []).map(x => postH(x, true, { reply: true })).join('')}</div>` })}
      <div class="thread-actions"><button class="link-btn" data-act="reply-open" data-id="${c.id}" data-parent="${id}">${ICON.reply.replace('<svg', '<svg width="14" height="14"')} Répondre${c.replies && c.replies.length ? ' · ' + c.replies.length : ''}</button></div>
    </div>`;
  main.innerHTML = `
  <p><a class="mut" href="javascript:history.back()">${ICON.arrowLeft.replace('<svg', '<svg width="14" height="14" style="vertical-align:-2px"')} Retour</a></p>
  ${postH(r.post, true)}
  ${composeH('Ta réponse', id, 'Répondre')}
  ${r.comments.length ? r.comments.map(renderComment).join('') : empty('Pas encore de réponse — lance la discussion.', 'comment')}`;
}

// ---------- stories ----------
function newStory() {
  const cols = ['#526BFF', '#111318', '#2E9E6B', '#D64550'];
  let img = '', bg = cols[0];
  const m = modal(`
    <h3>Nouvelle story (24 h)</h3>
    <div id="pv" style="height:190px;border-radius:var(--r-m);background:${bg};display:grid;place-items:center;overflow:hidden;color:#F0F2F7;text-align:center;font-weight:700;position:relative"><span id="pt">Aperçu</span></div>
    <div class="sw">${cols.map((c, i) => `<button data-c="${c}" class="${i ? '' : 'on'}" style="background:${c}" aria-label="Couleur ${i + 1}"></button>`).join('')}</div>
    <textarea id="stx" maxlength="150" placeholder="Texte (facultatif)"></textarea>
    <div class="row sp" style="margin-top:12px">
      <button class="ghost" id="sim">${ICON.image} Ajouter une image</button>
      <button class="btn" id="spub">Publier</button>
    </div>`);
  const pv = () => {
    const p = m.querySelector('#pv');
    p.style.background = img ? '#111318' : bg;
    p.innerHTML = (img ? `<img src="${esc(img)}" style="width:100%;height:100%;object-fit:contain;position:absolute">` : '') + `<span style="position:relative;padding:10px">${esc(m.querySelector('#stx').value) || (img ? '' : 'Aperçu')}</span>`;
  };
  m.querySelectorAll('.sw button').forEach(b => b.onclick = () => { bg = b.dataset.c; m.querySelectorAll('.sw button').forEach(x => x.classList.toggle('on', x === b)); pv(); });
  m.querySelector('#stx').oninput = pv;
  m.querySelector('#sim').onclick = async () => { const u = await pick(); if (u) { img = u; pv(); } };
  m.querySelector('#spub').onclick = async () => {
    try { await api('/stories', 'POST', { img, text: m.querySelector('#stx').value, bg }); m.remove(); route(); toast('Story publiée (visible 24 h).'); }
    catch (e) { toast(e.message); }
  };
}

function openStory(gi) {
  const g = STORIES[gi]; if (!g) return;
  let i = Math.max(0, g.items.findIndex(x => !x.seen)), t;
  const ov = document.createElement('div'); ov.className = 'sv'; document.body.append(ov);
  const end = next => { clearTimeout(t); ov.remove(); document.removeEventListener('keydown', key); if (next && gi < STORIES.length - 1) openStory(gi + 1); else route(); };
  const nx = () => i < g.items.length - 1 ? (i++, show()) : end(true);
  const pv = () => { if (i > 0) { i--; show(); } };
  const key = e => { if (e.key === 'Escape') end(); if (e.key === 'ArrowRight') nx(); if (e.key === 'ArrowLeft') pv(); };
  document.addEventListener('keydown', key);
  function show() {
    clearTimeout(t);
    const s = g.items[i];
    api('/stories/' + s.id + '/view', 'POST').catch(() => { }); s.seen = true;
    const own = g.user.id === Session.me.id;
    ov.innerHTML = `<div class="box">
      <div class="bars">${g.items.map((_, k) => `<i class="${k < i ? 'd' : ''}">${k === i ? '<b></b>' : ''}</i>`).join('')}</div>
      <div class="shead">${av(g.user, 32)}<b>${esc(g.user.username)}</b><span>${ago(s.created)}</span>${own ? `<span>· ${s.views || 0} vue${(s.views || 0) > 1 ? 's' : ''}</span><button data-d>Supprimer</button>` : ''}<button data-x aria-label="Fermer">${ICON.x}</button></div>
      <div class="sbody" style="background:${esc(s.bg)}">${s.img ? `<img src="${esc(s.img)}" alt="">` : ''}${s.text ? `<p>${esc(s.text)}</p>` : ''}</div>
      <div class="zl"></div><div class="zr"></div>
    </div>`;
    ov.querySelector('.zl').onclick = pv; ov.querySelector('.zr').onclick = nx;
    ov.querySelector('[data-x]').onclick = () => end();
    const d = ov.querySelector('[data-d]');
    if (d) d.onclick = async () => { await api('/stories/' + s.id, 'DELETE'); end(); };
    t = setTimeout(nx, 5000);
  }
  show();
}

/** Upload d'image (compression côté client). */
async function up(file) {
  const url = URL.createObjectURL(file);
  const im = await new Promise((r, j) => { const x = new Image(); x.onload = () => r(x); x.onerror = () => j(new Error('Image illisible.')); x.src = url; });
  const k = Math.min(1, 1280 / Math.max(im.width, im.height));
  const c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
  c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
  URL.revokeObjectURL(url);
  return (await api('/upload', 'POST', { data: c.toDataURL('image/jpeg', .85) })).url;
}

function pick() {
  return new Promise(res => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*';
    i.onchange = async () => { if (!i.files[0]) return res(null); try { res(await up(i.files[0])); } catch (e) { toast(e.message); res(null); } };
    i.click();
  });
}


/** Envoi d'une vidéo (MP4 / WebM, 12 Mo max). Retourne l'URL serveur. */
function pickVideo() {
  return new Promise(res => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = 'video/mp4,video/webm';
    i.onchange = async () => {
      const f = i.files[0]; if (!f) return res(null);
      if (!['video/mp4', 'video/webm'].includes(f.type)) { toast('Choisis une vidéo MP4 ou WebM.'); return res(null); }
      if (f.size > 12 * 1024 * 1024) { toast('Vidéo trop lourde : 12 Mo maximum.'); return res(null); }
      try {
        toast('Envoi de la vidéo…');
        const data = await new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => ko(new Error('Lecture de la vidéo impossible.')); r.readAsDataURL(f); });
        res((await api('/upload-video', 'POST', { data })).url);
      } catch (e) { toast(e.message); res(null); }
    };
    i.click();
  });
}
