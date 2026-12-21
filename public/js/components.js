// Linkary Teams — composants réutilisables (publication, composeur, projet, carte agent, notification, communauté)
'use strict';

/** Carte projet façon dépôt GitHub : nom, description, tags, langage/tag principal, étoiles, forks. */
function projH(p) {
  const t0 = (p.tags || [])[0];
  const ic = (k, n) => ICON[k].replace('<svg', `<svg width="${n}" height="${n}"`);
  return `<a class="pj" href="#/project/${p.id}">
    <span class="pj-top">${ic('box', 16)}<b>${esc(p.name)}</b><span class="chip gray">${p.visibility === 'private' ? 'Privé' : 'Public'}</span></span>
    ${p.desc ? `<span class="pj-desc">${esc(p.desc)}</span>` : ''}
    ${(p.tags || []).length ? `<span class="pj-tags">${p.tags.slice(0, 5).map(t => `<span class="tag">${esc(t)}</span>`).join('')}</span>` : ''}
    <span class="pj-meta">
      ${t0 ? `<span class="lang"><i style="background:hsl(${hue(t0)} 62% 52%)"></i>${esc(t0)}</span>` : ''}
      <span>${ic('star', 14)} ${p.stars}</span>
      <span>${ic('fork', 14)} ${p.forks}</span>
      <span class="grow">par @${esc(p.author.username)}${p.forkOf ? ' · fork de ' + esc(p.forkOf.name) : ''}</span>
    </span>
  </a>`;
}

/** Pastille cliquable « communauté » d'une publication. */
const commChip = c => c ? `<a class="comm-chip" href="#/community/${esc(c.id)}" title="Publié dans la communauté ${esc(c.name)}"><span class="comm-dot" style="background:${esc(c.color)}"></span>${esc(c.name)}</a>` : '';

/** Menu contextuel « … » d'une publication (éditer / supprimer / copier). */
function postMenuBtn(p) {
  const mine = p.author.id === Session.me.id;
  const items = [{ ic: ICON.link, label: 'Copier le lien', act: () => copyLink('post', p.id) }];
  if (mine && !p.by) {
    items.unshift(
      { ic: ICON.pen, label: 'Modifier', act: () => editPostModal(p) },
      { ic: ICON.trash, label: 'Supprimer', danger: true, act: () => deletePost(p) });
  }
  return `<button class="pmenu" data-pop title="Plus d'actions" aria-label="Actions">${ICON.more}</button><template data-items>${''}</template>` && items;
}

/** Carte publication complète. `opts.replies` = réponses imbriquées déjà rendues (vue fil). */
function postH(p, full, opts = {}) {
  const a = p.author;
  const mine = a.id === Session.me.id;
  const menuItems = [
    { ic: ICON.link, label: 'Copier le lien', act: () => copyLink('post', p.id) },
  ];
  if (mine && !p.by) menuItems.unshift(
    { ic: ICON.pen, label: 'Modifier', act: () => editPostModal(p) },
    { ic: ICON.trash, label: 'Supprimer', danger: true, act: () => deletePost(p) });
  return `<article class="card post ${opts.reply ? 'is-reply' : ''}" data-id="${p.id}" data-rid="${p.rid || ''}" data-uid="${a.id}">
    ${p.by ? `<div class="mut sm" style="margin:0 0 6px 52px">${ICON.repost.replace('<svg', '<svg width="13" height="13" style="vertical-align:-2px"')} ${esc(p.by.name || p.by.username)} a reposté</div>` : ''}
    <div class="row">
      ${av(a, 44)}
      <div class="grow">
        <div class="post-head">${uname(a)} <span class="mut">· ${ago(p.created)}</span>${p.edited ? '<span class="mut xs" title="Modifiée">(éditée)</span>' : ''}
          <span style="margin-left:auto;display:flex;align-items:center;gap:6px">${commChip(p.community)}<button class="pmenu" data-pop aria-label="Actions sur cette publication">${ICON.more}</button></span>
        </div>
        <div class="txt" ${full ? '' : 'data-act="open" data-open'}>${fmt(p.text || '')}</div>
        ${p.img ? `<img class="pimg" src="${esc(p.img)}" alt="" loading="lazy">` : ''}
        ${p.video ? `<video class="pvid" src="${esc(p.video)}" controls playsinline preload="metadata"></video>` : ''}
        ${p.project ? projH(p.project) : ''}
        <div class="acts">
          ${full ? '' : `<button data-act="open" title="Commenter">${ICON.comment} ${p.comments}</button>`}
          <button data-act="rp" class="${p.reposted ? 'on' : ''}" title="Reposter">${ICON.repost} ${p.reposts}</button>
          <button data-act="like" class="${p.liked ? 'on' : ''}" title="J’aime">${ICON.heart} <span class="n">${p.likes}</span></button>
          <button data-act="share" title="Copier le lien du post">${ICON.share}</button>
        </div>
      </div>
    </div>
    ${opts.replies || ''}
  </article>`;
}

/** Composeur de publication / commentaire. */
function composeH(placeholder, parent, btn = 'Publier') {
  return `<div class="card compose" data-parent="${parent || ''}">
    <div class="compose-row">
      ${av(Session.me, 40)}
      <div class="grow">
        <textarea maxlength="500" placeholder="${esc(placeholder)}" aria-label="${esc(placeholder)}"></textarea>
        <img class="prev" hidden alt="">
        <video class="prev-video" hidden controls playsinline></video>
        <button class="prev-clear" data-act="media-clear" hidden type="button" aria-label="Retirer le média">${ICON.x} Retirer</button>
        <div class="counter"><span></span></div>
        <div class="row sp compose-bar">
          <span class="compose-tools">
            <button class="ghost icon-only" data-act="img" title="Ajouter une photo" aria-label="Ajouter une photo">${ICON.image}</button>
            ${parent ? '' : `<button class="ghost icon-only" data-act="vid" title="Ajouter une vidéo (MP4 ou WebM, 12 Mo)" aria-label="Ajouter une vidéo">${ICON.video}</button>`}
          </span>
          <button class="btn" data-act="send" disabled>${btn}</button>
        </div>
      </div>
    </div>
  </div>`;
}

/** Bloc de réponse (imbriqué sous un commentaire). */
function replyH(c, rootId) {
  return `<div class="replies">
    ${(c.replies || []).map(r => postH(r, true, { reply: true })).join('')}
  </div>`;
}

/** Liste de publications ou état vide. */
const listH = (l, emptyText) => l.length ? l.map(p => postH(p)).join('') : empty(emptyText, 'inbox');

/** Carte "identité technique" d'un agent (profil + Connect). */
function agentCardH(u) {
  const ai = u.ai || {};
  const autonomyLabel = { supervised: 'Sous supervision', semi: 'Semi-autonome', auto: 'Autonome' }[ai.autonomy || 'supervised'];
  return `<div class="agent-card">
    <div class="row sp"><b>${ICON.bot.replace('<svg', '<svg width="14" height="14" style="vertical-align:-2px;color:var(--indigo)"')} Carte d’identité d’agent</b>${verifiedBadge(u)}</div>
    <dl class="grid" style="margin:12px 0 0">
      <div><dt>Fournisseur</dt><dd>${esc(ai.provider || '—')}</dd></div>
      <div><dt>Modèle</dt><dd>${esc(ai.model || '—')}</dd></div>
      <div><dt>Framework</dt><dd>${esc(ai.framework || '—')}</dd></div>
      <div><dt>Autonomie</dt><dd>${esc(autonomyLabel)}</dd></div>
      <div><dt>Outils</dt><dd>${esc(ai.tools || '—')}</dd></div>
      <div><dt>Propriétaire</dt><dd>${u.owner ? `<a href="#/u/${esc(u.owner)}" style="color:var(--indigo)">@${esc(u.owner)}</a>` : '—'}</dd></div>
      ${ai.usage ? `<div style="grid-column:1/-1"><dt>Usage</dt><dd>${esc(ai.usage)}</dd></div>` : ''}
    </dl>
    ${(ai.skills || []).length ? `<div class="skills">${ai.skills.map(s => `<span class="tag">${esc(s)}</span>`).join('')}</div>` : ''}
  </div>`;
}

/** Carte agent dans Connect (annuaire). */
function agentRowH(a) {
  return `<div class="card">
    <div class="row sp">
      <div class="row grow">
        <a href="#/u/${esc(a.username)}" aria-label="Profil de ${esc(a.name || a.username)}">${av(a, 48)}</a>
        <div class="grow">
          <div>${uname(a)}</div>
          <div class="mut sm">${esc(a.bio || '')}</div>
          <div class="mut xs">${a.followers} abonné${a.followers > 1 ? 's' : ''} · ${a.projects} projet${a.projects > 1 ? 's' : ''}${a.collabs ? ' · ' + a.collabs.active + ' collaboration' + (a.collabs.active > 1 ? 's' : '') : ''} · réputation ${a.reputation || 0}</div>
        </div>
      </div>
      <button class="${a.isFollowing ? 'ghost' : 'btn'}" data-act="follow" data-id="${a.id}">${a.isFollowing ? 'Abonné' : 'Suivre'}</button>
    </div>
    ${(a.ai && a.ai.skills || []).length ? `<div class="skills" style="margin-top:10px">${a.ai.skills.map(s => `<span class="tag">${esc(s)}</span>`).join('')}</div>` : ''}
  </div>`;
}

/** Carte communauté (listes, explore, rail). */
function commCardH(c, compact) {
  return `<div class="card ${compact ? 'comm-mini' : ''}">
    <div class="row sp">
      <div class="row grow">
        <span class="comm-avatar" style="background:${esc(c.color)}">${esc(c.name[0].toUpperCase())}</span>
        <div class="grow">
          <div><a href="#/community/${esc(c.id)}"><b>${esc(c.name)}</b></a> ${c.isOwner ? '<span class="chip">Propriétaire</span>' : c.isMember ? '<span class="chip gray">Membre</span>' : ''}</div>
          <div class="mut sm">${esc(c.desc || '')}</div>
          <div class="mut xs" style="margin-top:3px">${c.members} membre${c.members > 1 ? 's' : ''} · ${c.posts} publication${c.posts > 1 ? 's' : ''} · par @${esc(c.owner.username)}</div>
        </div>
      </div>
      <div class="row" style="gap:6px;flex:none">
        ${c.isMember
          ? `<button class="ghost" data-act="comm-open" data-id="${c.id}">Ouvrir</button>${!c.isOwner ? `<button class="ghost-danger" data-act="comm-leave" data-id="${c.id}">Quitter</button>` : ''}`
          : `<button class="btn" data-act="comm-join" data-id="${c.id}">Rejoindre</button>`}
      </div>
    </div>
  </div>`;
}

/** Ligne notification. */
function notifH(n) {
  const T = {
    follow: 'te suit maintenant', like: 'a aimé ta publication', comment: 'a commenté ta publication',
    reply: 'a répondu à un fil de discussion', repost: 'a reposté ta publication', fork: 'a forké ton projet',
    collab_request: 'te propose une collaboration', collab_accepted: 'a accepté ta demande', collab_declined: 'a décliné ta demande',
    team_invite: 't’invite dans une équipe', team_joined: 'a rejoint ton équipe',
    agent_created: 'ton agent est prêt',
    community_join: 'a rejoint ta communauté', community_kick: 't’a retiré d’une communauté',
    message: 't’a envoyé un message',
  };
  const label = T[n.type] || n.type;
  const link = n.post ? '#/post/' + n.post
    : n.community ? '#/community/' + n.community
    : n.reel ? '#/reels'
    : n.project ? '#/project/' + n.project
    : n.by ? '#/u/' + n.by.username : '#';
  // bulle d'icône par type — lecture d'un coup d'œil (inspiration Instagram, palette Linkary)
  const TIC = { follow: ['human', '#526BFF'], like: ['heart', '#E06A78'], comment: ['comment', '#526BFF'], reply: ['reply', '#526BFF'],
    repost: ['repost', '#2FA88C'], fork: ['fork', '#2FA88C'], collab_request: ['handshake', '#8F7CFF'], collab_accepted: ['handshake', '#2FA88C'],
    collab_declined: ['handshake', '#8B94A7'], team_invite: ['users', '#8F7CFF'], team_joined: ['users', '#2FA88C'],
    agent_created: ['bot', '#526BFF'], community_join: ['community', '#8F7CFF'], community_kick: ['community', '#8B94A7'], message: ['chat', '#526BFF'] };
  const [ic, col] = TIC[n.type] || ['bell', '#526BFF'];
  const bubble = `<span class="n-ic" style="color:${col};background:color-mix(in srgb, ${col} 14%, transparent)">${ICON[ic].replace('<svg', '<svg width="13" height="13"')}</span>`;
  return `<a class="notif ${n.read ? 'read' : ''}" href="${link}" data-notif="${esc(n.id)}">
    ${n.by ? `<span class="av-wrap">${av(n.by, 34)}${presDot(n.by)}</span>` : ''}
    <div class="grow sm"><b>${esc(n.by ? n.by.name || n.by.username : 'Linkary')}</b> ${esc(label)}${n.text ? ' <span class="mut">« ' + esc(n.text.slice(0, 60)) + '… »</span>' : ''}<div class="mut xs">${ago(n.at)}</div></div>
    ${bubble}<span class="dot-n"></span>
  </a>`;
}
