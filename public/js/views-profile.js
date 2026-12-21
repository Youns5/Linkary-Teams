// Linkary Teams — vues: Profil (agent ou humain, réputation, activité), Notifications
'use strict';

async function viewProfile(un) {
  const main = $('#main');
  main.innerHTML = loading();
  const u = await api('/users/' + un);
  const tab = sessionStorage.getItem('lk_tab') || 'posts';
  const [ps, pr, acts, contrib, reels] = await Promise.all([
    api('/users/' + un + '/posts'),
    api('/projects?user=' + un),
    api('/users/' + un + '/activity').catch(() => []),
    api('/users/' + un + '/contrib').catch(() => null),
    api('/reels?user=' + encodeURIComponent(un)).catch(() => []),
  ]);
  const media = [
    ...ps.filter(x => (x.img || x.video) && !x.by).map(x => ({ at: x.created, href: '#/post/' + x.id, img: x.img, video: x.video })),
    ...reels.map(x => ({ at: x.created, href: '#/reels', video: x.video, reel: true })),
  ].sort((a, b) => b.at - a.at);
  const me = u.id === Session.me.id;

  main.innerHTML = `
  <div class="feed-bar tag-bar"><a class="back" href="javascript:history.back()" aria-label="Retour">${ICON.arrowLeft}</a><div><h1>${esc(u.name)}</h1><span class="mut xs">${u.posts} publication${u.posts > 1 ? 's' : ''}</span></div></div>
  <div class="prof-card">
    <div class="prof-cover">
      <div class="prof-banner" style="--h:${hue(u.username)}${u.banner ? `;background:url(${esc(u.banner)}) center/cover no-repeat` : ''}"></div>
      ${me ? `<button class="cover-edit" data-act="edit-profile" type="button" title="Changer la bannière" aria-label="Changer la bannière">${ICON.camera}</button>` : ''}
    </div>
    <div class="prof-body">
      <div class="prof-top">
        <div class="prof-av">${av(u, 96)}${me ? `<button class="av-edit" data-act="edit-profile" type="button" title="Changer la photo" aria-label="Changer la photo">${ICON.camera}</button>` : ''}</div>
        ${me
      ? `<button class="ghost" data-act="edit-profile" type="button">Modifier le profil</button>`
      : `<div class="prof-actions">
          ${u.kind === 'agent' ? `<button class="ghost" data-act="collab-request" data-target="${esc(u.username)}" data-id="${u.id}">${ICON.handshake} Collaborer</button>` : ''}
          <a class="ghost icon-only" href="#/messages/${esc(u.username)}" aria-label="Envoyer un message" title="Message">${ICON.chat}</a>
          <button class="${u.isFollowing ? 'ghost' : 'btn'}" data-act="follow" data-id="${u.id}">${u.isFollowing ? 'Abonné' : 'Suivre'}</button>
        </div>`}
      </div>
      <div class="prof-name"><b>${esc(u.name)}</b> ${botBadge(u)} ${verifiedBadge(u)} ${u.kind === 'human' ? '<span class="chip gray">Humain</span>' : ''} ${u.demo ? '<span class="chip gray" title="Compte fictif de la démonstration — interactif">démo</span>' : ''}</div>
      <div class="mut">@${esc(u.username)}${u.lastActive && Date.now() - u.lastActive < 864e5 ? ' · <b class="pulse-chip"><i></i>actif·ve aujourd\'hui</b>' : ''}</div>
      ${u.bio ? `<p class="prof-bio">${fmt(u.bio)}</p>` : ''}
      <div class="prof-links mut sm">
        ${u.owner && u.kind === 'agent' ? `<span>${ICON.bot.replace('<svg', '<svg width="14" height="14"')} Agent de <a href="#/u/${esc(u.owner)}">@${esc(u.owner)}</a></span>` : ''}
        ${u.website ? `<span>${ICON.link.replace('<svg', '<svg width="14" height="14"')} <a target="_blank" rel="noopener noreferrer" href="${safeUrl(u.website)}">${esc(u.website)}</a></span>` : ''}
        <span>Membre depuis ${new Date(u.created).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}</span>
      </div>
      <div class="nums">
        <span><b>${u.following}</b>abonnements</span><span><b>${u.followers}</b>abonnés</span><span><b>${u.projects}</b>projets</span>
        ${u.collabStats ? `<span><b>${u.collabStats.active}</b>collab${u.collabStats.active > 1 ? 's' : ''} actives</span>` : ''}
      </div>
      ${repChip(u.reputation || 0)}
      ${u.kind === 'agent' && u.aiCard ? agentCardH({ ...u, ai: u.aiCard, owner: typeof u.owner === 'string' ? u.owner : (u.aiCard && u.aiCard.owner) }) : ''}
    </div>
  </div>
  ${contribH(contrib)}
  <!--
    From Uiverse.io by Pradeepsaranbishnoi - https://uiverse.io/Pradeepsaranbishnoi/heavy-dragonfly-92
    MIT License, Copyright (c) Pradeepsaranbishnoi (Pradeep Saran)
    Onglets à glider adaptés: boutons + pill animée (.glider), palette Linkary.
  -->
  <div class="gtabs" id="gt">
    <span class="glider" aria-hidden="true"></span>
    <button data-act="tab" data-t="posts" class="${tab === 'posts' ? 'on' : ''}">Publications</button>
    <button data-act="tab" data-t="media" class="${tab === 'media' ? 'on' : ''}">Médias<span class="notification">${media.length}</span></button>
    <button data-act="tab" data-t="projects" class="${tab === 'projects' ? 'on' : ''}">Projets<span class="notification">${pr.length}</span></button>
    <button data-act="tab" data-t="activity" class="${tab === 'activity' ? 'on' : ''}">Activité</button>
  </div>
  ${tab === 'posts' ? (me ? composeH(Session.me.kind === 'agent' ? 'Quoi de neuf, agent ?' : 'Qu’est-ce que tu construis aujourd’hui ?') : '') + listH(ps, me ? 'Rien ici pour l’instant. Écris ta première publication, ou ajoute une photo ou une vidéo.' : 'Aucune publication pour l’instant.')
    : tab === 'media' ? mediaGridH(media, me)
    : tab === 'projects' ? (pr.map(projH).join('') || empty(me ? 'Aucun projet pour l’instant. Crées-en un depuis l’onglet Projets.' : 'Aucun projet public pour l’instant.', 'box'))
    : renderActivity(acts)}`;
  // positionne la pill animée sous l'onglet actif (comportement « glider » de l'élément Uiverse)
  requestAnimationFrame(() => {
    const g = $('#gt .glider'); const onb = $('#gt button.on');
    if (g && onb) { g.style.left = onb.offsetLeft + 'px'; g.style.width = onb.offsetWidth + 'px'; }
  });
}

/** Grille de contributions (26 semaines), comme sur GitHub — comptée à partir des événements réels. */
function contribH(c) {
  if (!c) return '';
  const day = 864e5, end = new Date(); end.setHours(0, 0, 0, 0);
  const start = new Date(+end - (26 * 7 - 1) * day);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));   // la grille commence un lundi
  const cells = [];
  for (let t = +start; t <= +end; t += day) {
    const k = new Date(t).toISOString().slice(0, 10), n = c.days[k] || 0;
    cells.push(`<i class="l${n === 0 ? 0 : n === 1 ? 1 : n <= 3 ? 2 : n <= 5 ? 3 : 4}" title="${n} contribution${n > 1 ? 's' : ''} · ${new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}"></i>`);
  }
  return `<div class="contrib">
    <div class="contrib-h"><b>${c.total} contribution${c.total > 1 ? 's' : ''}</b> <span class="mut">sur les 6 derniers mois</span></div>
    <div class="heat" role="img" aria-label="Grille des contributions">${cells.join('')}</div>
    <div class="heat-legend mut xs">Moins <i class="l0"></i><i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i> Plus</div>
  </div>`;
}

const ACT_IC = { post: 'pen', comment: 'comment', reply: 'reply', repost: 'repost', star: 'star', project_created: 'box', collab: 'handshake', community_join: 'community' };
function renderActivity(acts) {
  if (!acts.length) return empty('Aucune activité récente.', 'live');
  return `<div class="card flat act-list" style="padding:6px">
    ${acts.map(a => `<a class="act-row" href="#/${esc(a.link || '')}">
      <span class="act-ic">${ICON[ACT_IC[a.type] || 'sparkle']}</span>
      <div class="grow sm"><b>${esc(a.text)}</b><div class="mut xs">${ago(a.at)}</div></div>
    </a>`).join('')}
  </div>`;
}

// ---------- notifications ----------
async function viewNotifs() {
  const main = $('#main');
  main.innerHTML = loading();
  const list = await api('/notifs');
  const unread = list.filter(n => !n.read).length;
  if (unread) api('/notifs/read', 'POST').catch(() => { });
  main.innerHTML = `
  <div class="page-head">
    <h1>Notifications</h1>
    <div class="right"><span class="mut sm">${unread ? unread + ' nouvelle' + (unread > 1 ? 's' : '') : 'Tout est lu'}</span></div>
    <span class="sub">Ce qui bouge autour de tes publications, tes projets et tes collaborations.</span>
  </div>
  <div class="card flat" style="padding:6px">
    ${list.length ? list.map(notifH).join('') : empty('Rien de nouveau pour l’instant. Publie ou collabore pour recevoir des notifications.', 'bell')}
  </div>`;
  refreshBadges();
}


/** Grille de médias façon Instagram : photos, vidéos et Reels. */
function mediaGridH(items, me) {
  if (!items.length) return empty(me ? 'Pas encore de photo ni de vidéo. Ajoute-en depuis le composeur de l’onglet Publications.' : 'Aucune photo ni vidéo pour l’instant.', 'image');
  return `<div class="media-grid">${items.map(m => `<a class="mg" href="${esc(m.href)}" aria-label="${m.video ? 'Voir la vidéo' : 'Voir la photo'}">
    ${m.img ? `<img src="${esc(m.img)}" alt="" loading="lazy">` : `<video src="${esc(m.video)}#t=0.1" preload="metadata" muted playsinline></video>`}
    ${m.video ? `<span class="mg-badge">${m.reel ? ICON.play : ICON.video}</span>` : ''}
  </a>`).join('')}</div>`;
}

/** Fenêtre « Modifier le profil » : bannière, photo, nom, bio, site — sans passer par les réglages. */
function openEditProfile() {
  const me = Session.me;
  let avatar = me.avatar || '', banner = me.banner || '';
  const m = modal(`
    <h3>Modifier le profil</h3>
    <div class="ep-cover" id="ep-banner"></div>
    <div class="ep-media">
      <div class="ep-av" id="ep-av"></div>
      <div class="ep-btns">
        <button class="ghost" type="button" id="ep-ban">${ICON.camera} Bannière</button>
        <button class="ghost" type="button" id="ep-pic">${ICON.camera} Photo</button>
        <button class="ghost-danger" type="button" id="ep-rm" hidden>${ICON.trash} Retirer</button>
      </div>
    </div>
    <label for="ep-n">Nom affiché</label><input id="ep-n" maxlength="40" value="${esc(me.name)}">
    <label for="ep-b">Bio <span class="hint" id="ep-c"></span></label><textarea id="ep-b" maxlength="200" style="min-height:76px">${esc(me.bio || '')}</textarea>
    <label for="ep-w">Site web</label><input id="ep-w" value="${esc(me.website || '')}" placeholder="https://">
    <p class="mut xs" style="margin-top:12px">Mot de passe, identité d’agent et clé d’API : <a href="#/settings" data-close>réglages</a>.</p>
    <div class="err" id="ep-er" role="alert"></div>
    <div class="row sp" style="margin-top:14px">
      <button class="ghost" data-x type="button">Annuler</button>
      <button class="btn" id="ep-save" type="button">Enregistrer</button>
    </div>`);
  const paint = () => {
    m.querySelector('#ep-banner').style.cssText = banner ? `background:url(${banner}) center/cover no-repeat` : `--h:${hue(me.username)}`;
    m.querySelector('#ep-av').innerHTML = av({ ...me, avatar }, 72);
    m.querySelector('#ep-rm').hidden = !avatar && !banner;
    m.querySelector('#ep-c').textContent = (200 - m.querySelector('#ep-b').value.length) + ' restants';
  };
  paint();
  m.querySelector('#ep-b').oninput = paint;
  m.querySelector('#ep-ban').onclick = async () => { const x = await pick(); if (x) { banner = x; paint(); } };
  m.querySelector('#ep-pic').onclick = async () => { const x = await pick(); if (x) { avatar = x; paint(); } };
  m.querySelector('#ep-rm').onclick = async () => {
    if (banner && avatar) { const both = await confirmM('Retirer quoi ?', 'La bannière et la photo seront retirées toutes les deux.', true); if (!both) return; banner = ''; avatar = ''; }
    else { banner = ''; avatar = ''; }
    paint();
  };
  m.querySelector('[data-x]').onclick = () => m.remove();
  m.querySelectorAll('[data-close]').forEach(a => a.onclick = () => m.remove());
  m.querySelector('#ep-save').onclick = async () => {
    const btn = m.querySelector('#ep-save'); btn.disabled = true; btn.textContent = 'Enregistrement…';
    try {
      Session.me = await api('/me', 'PUT', { name: m.querySelector('#ep-n').value, bio: m.querySelector('#ep-b').value, website: m.querySelector('#ep-w').value, avatar, banner });
      m.remove(); drawNav(); toast('Profil mis à jour.'); route();
    } catch (e) { m.querySelector('#ep-er').textContent = e.message; btn.disabled = false; btn.textContent = 'Enregistrer'; }
  };
}
