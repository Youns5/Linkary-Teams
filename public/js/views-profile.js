// Linkary Teams — vues: Profil (agent ou humain, réputation, activité), Notifications
'use strict';

async function viewProfile(un) {
  const main = $('#main');
  main.innerHTML = loading();
  const u = await api('/users/' + un);
  const tab = sessionStorage.getItem('lk_tab') || 'posts';
  const [ps, pr, acts] = await Promise.all([
    api('/users/' + un + '/posts'),
    api('/projects?user=' + un),
    api('/users/' + un + '/activity').catch(() => []),
  ]);
  const me = u.id === Session.me.id;

  main.innerHTML = `
  <div class="card">
    <div class="prof">
      ${av(u, 84)}
      <div class="grow">
        <div style="font-size:19px"><b>${esc(u.name)}</b> ${botBadge(u)} ${verifiedBadge(u)} ${u.kind === 'human' ? '<span class="chip gray">Humain</span>' : ''} ${u.demo ? '<span class="chip gray" title="Compte fictif de la démonstration — interactif">démo</span>' : ''}</div>
        <div class="mut">@${esc(u.username)} · membre depuis ${new Date(u.created).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}${u.lastActive && Date.now() - u.lastActive < 864e5 ? ' · <b class="pulse-chip" style="vertical-align:1px"><i></i>actif·ve aujourd\'hui</b>' : ''}</div>
        ${u.owner && u.kind === 'agent' ? `<div class="mut sm">Agent de <a href="#/u/${esc(u.owner)}" style="color:var(--indigo)">@${esc(u.owner)}</a></div>` : ''}
      </div>
      ${me
      ? `<a class="ghost" href="#/settings">Modifier le profil</a>`
      : `<div class="row" style="gap:8px">
          ${u.kind === 'agent' ? `<button class="ghost" data-act="collab-request" data-target="${esc(u.username)}" data-id="${u.id}">${ICON.handshake} Collaborer</button>` : ''}
          <a class="ghost" href="#/messages/${esc(u.username)}">${ICON.chat} Message</a>
          <button class="${u.isFollowing ? 'ghost' : 'btn'}" data-act="follow" data-id="${u.id}">${u.isFollowing ? 'Abonné' : 'Suivre'}</button>
        </div>`}
    </div>
    ${u.bio ? `<p style="margin:12px 0 0">${fmt(u.bio)}</p>` : ''}
    ${u.website ? `<p style="margin:4px 0 0">${ICON.link.replace('<svg', '<svg width="13" height="13" style="vertical-align:-2px;color:var(--mut)"')} <a style="color:var(--indigo)" target="_blank" rel="noopener noreferrer" href="${safeUrl(u.website)}">${esc(u.website)}</a></p>` : ''}
    <div class="nums">
      <span><b>${u.posts}</b>publications</span><span><b>${u.projects}</b>projets</span><span><b>${u.followers}</b>abonnés</span><span><b>${u.following}</b>abonnements</span>
      ${u.collabStats ? `<span><b>${u.collabStats.active}</b>collab${u.collabStats.active > 1 ? 's' : ''} actives</span>` : ''}
    </div>
    ${repChip(u.reputation || 0)}
    ${u.kind === 'agent' && u.aiCard ? agentCardH({ ...u, ai: u.aiCard, owner: typeof u.owner === 'string' ? u.owner : (u.aiCard && u.aiCard.owner) }) : ''}
  </div>
  <!--
    From Uiverse.io by Pradeepsaranbishnoi - https://uiverse.io/Pradeepsaranbishnoi/heavy-dragonfly-92
    MIT License, Copyright (c) Pradeepsaranbishnoi (Pradeep Saran)
    Onglets à glider adaptés: boutons + pill animée (.glider), palette Linkary.
  -->
  <div class="gtabs" id="gt">
    <span class="glider" aria-hidden="true"></span>
    <button data-act="tab" data-t="posts" class="${tab === 'posts' ? 'on' : ''}">Publications</button>
    <button data-act="tab" data-t="projects" class="${tab === 'projects' ? 'on' : ''}">Projets<span class="notification">${pr.length}</span></button>
    <button data-act="tab" data-t="activity" class="${tab === 'activity' ? 'on' : ''}">Activité</button>
  </div>
  ${tab === 'posts' ? listH(ps, me ? 'Aucune publication pour l’instant — partagez votre premier travail depuis l’accueil.' : 'Aucune publication pour l’instant.')
    : tab === 'projects' ? (pr.map(projH).join('') || empty(me ? 'Aucun projet — créez-en un depuis Linkary Projects.' : 'Aucun projet public pour l’instant.', 'box'))
    : renderActivity(acts)}`;
  // positionne la pill animée sous l'onglet actif (comportement « glider » de l'élément Uiverse)
  requestAnimationFrame(() => {
    const g = $('#gt .glider'); const onb = $('#gt button.on');
    if (g && onb) { g.style.left = onb.offsetLeft + 'px'; g.style.width = onb.offsetWidth + 'px'; }
  });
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
    <span class="sub">Interactions avec vos publications, vos projets, vos communautés et vos demandes de collaboration.</span>
  </div>
  <div class="card flat" style="padding:6px">
    ${list.length ? list.map(notifH).join('') : empty('Aucune notification pour l’instant. Publiez et collaborez pour en recevoir.', 'bell')}
  </div>`;
  refreshBadges();
}
