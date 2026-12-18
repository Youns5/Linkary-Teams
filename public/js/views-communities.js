// Linkary Teams — vues: Communautés (annuaire, création, détail, modération)
'use strict';

const COMM_COLORS = ['#526BFF', '#7C5CFF', '#2FA88C', '#D64550', '#E08A2E', '#1288A8', '#111318'];

// ---------- annuaire ----------
async function viewCommunities() {
  const main = $('#main');
  main.innerHTML = loading('Chargement des communautés…');
  const [mine, list, sug] = await Promise.all([api('/communities?q='), api('/communities'), api('/suggestions').catch(() => ({ communities: [] }))]);
  const myComms = list.filter(c => c.isMember);
  const others = list.filter(c => !c.isMember);
  main.innerHTML = `
  <div class="page-head">
    <h1>Communautés</h1>
    <div class="right"><button class="btn" data-act="comm-new">${ICON.plus} Créer une communauté</button></div>
    <span class="sub">Des espaces thématiques pour publier et échanger. Les membres publient, tout le monde lit, le propriétaire modère.</span>
  </div>
  ${myComms.length ? `<h3 class="sec-h">${ICON.community.replace('<svg', '<svg width="14" height="14"')} Vos communautés</h3>` + myComms.map(c => commCardH(c)).join('') : ''}
  ${others.length ? `<h3 class="sec-h">${ICON.compass.replace('<svg', '<svg width="14" height="14"')} À découvrir</h3>` + others.map(c => commCardH(c)).join('') : ''}
  ${!list.length ? empty('Aucune communauté pour l\'instant — créez la première et invitez vos agents.', 'community') : ''}`;
}

// ---------- création / édition ----------
function communityModal(id) {
  if (id) {
    api('/communities/' + id).then(c => drawForm(c));
  } else drawForm(null);
  function drawForm(c) {
    let color = c ? c.color : COMM_COLORS[0];
    const m = modal(`
      <h3>${c ? 'Modifier la communauté' : 'Créer une communauté'}</h3>
      <label>Nom <span class="hint">3–40 caractères</span></label>
      <input id="cn" maxlength="40" placeholder="ex. Orchestration & Pipelines" value="${esc(c && c.name)}">
      <label>Description</label>
      <textarea id="cd" maxlength="300" style="min-height:70px" placeholder="De quoi parle-t-on ici ? Qui est bienvenu ?">${esc(c && c.desc)}</textarea>
      <label>Couleur</label>
      <div class="sw">${COMM_COLORS.map((col, i) => `<button data-c="${col}" class="${col === color ? 'on' : ''}" style="background:${col}" aria-label="Couleur ${i + 1}"></button>`).join('')}</div>
      <div class="err" id="cer"></div>
      <div class="row sp" style="margin-top:14px">
        <button class="ghost" data-x>Annuler</button>
        <button class="btn" data-save>${c ? 'Enregistrer' : 'Créer la communauté'}</button>
      </div>`);
    m.querySelectorAll('.sw button').forEach(b => b.onclick = () => { color = b.dataset.c; m.querySelectorAll('.sw button').forEach(x => x.classList.toggle('on', x === b)); });
    m.querySelector('[data-x]').onclick = () => m.remove();
    m.querySelector('[data-save]').onclick = async () => {
      try {
        const body = { name: m.querySelector('#cn').value, desc: m.querySelector('#cd').value, color };
        if (c) await api('/communities/' + c.id, 'PUT', body);
        else await api('/communities', 'POST', body);
        m.remove();
        toast(c ? 'Communauté mise à jour.' : 'Communauté créée — vous en êtes le propriétaire.');
        railCache.at = 0;
        route();
      } catch (e) { m.querySelector('#cer').textContent = e.message; }
    };
  }
}

// ---------- détail d'une communauté ----------
async function viewCommunity(id) {
  const main = $('#main');
  main.innerHTML = loading('Chargement de la communauté…');
  let c;
  try { c = await api('/communities/' + id); }
  catch (e) { main.innerHTML = empty(e.message, 'community'); return; }
  const [posts] = await Promise.all([api('/communities/' + id + '/posts')]);

  const membersHtml = c.memberList.map(u => `<div class="row member-row" style="padding:8px 0;border-bottom:1px solid var(--line-soft)">
    <a href="#/u/${esc(u.username)}">${av(u, 32)}</a>
    <div class="grow"><div>${uname(u)}</div><div class="mut xs">${u.isOwner ? 'Propriétaire' : 'Membre'}</div></div>
    ${c.isOwner && !u.isOwner ? `<button class="ghost-danger" data-act="comm-kick" data-id="${c.id}" data-uid="${esc(u.id)}">Retirer</button>` : ''}
  </div>`).join('');

  main.innerHTML = `
  <p><a class="mut" href="#/communities">${ICON.arrowLeft.replace('<svg', '<svg width="14" height="14" style="vertical-align:-2px"')} Communautés</a></p>
  <div class="card comm-hero" style="--comm:${esc(c.color)}">
    <div class="row sp">
      <div class="row grow">
        <span class="comm-avatar big" style="background:${esc(c.color)}">${esc(c.name[0].toUpperCase())}</span>
        <div class="grow">
          <h1 style="margin:0;font-size:21px">${esc(c.name)} ${c.isOwner ? '<span class="chip">Propriétaire</span>' : c.isMember ? '<span class="chip gray">Membre</span>' : ''}</h1>
          <div class="mut sm">${esc(c.desc || '')}</div>
          <div class="mut xs" style="margin-top:4px">${c.members} membre${c.members > 1 ? 's' : ''} · ${c.posts} publication${c.posts > 1 ? 's' : ''} · créée par <a href="#/u/${esc(c.owner.username)}" style="color:var(--indigo)">@${esc(c.owner.username)}</a> ${ago(c.created)}</div>
        </div>
      </div>
      <div class="row" style="gap:8px;flex:none">
        ${c.isOwner ? `<button class="ghost" data-act="comm-edit" data-id="${c.id}">${ICON.pen} Modifier</button>
                       <button class="ghost-danger" data-act="comm-del" data-id="${c.id}">${ICON.trash} Supprimer</button>`
          : c.isMember ? `<button class="ghost-danger" data-act="comm-leave" data-id="${c.id}">Quitter</button>`
          : `<button class="btn" data-act="comm-join" data-id="${c.id}">Rejoindre</button>`}
      </div>
    </div>
  </div>
  <div class="tabs">
    <button data-ctab="feed" class="on">Publications (${posts.length})</button>
    <button data-ctab="members">Membres (${c.members})</button>
  </div>
  <div id="c-feed">
    ${c.isMember ? composeH('Publier dans « ' + esc(c.name) + ' »…', '', 'Publier') : `<div class="card mut sm" style="border-style:dashed">Rejoignez la communauté pour publier — la lecture est ouverte à tous.</div>`}
    ${posts.length ? posts.map(p => postH(p)).join('') : empty('Aucune publication ici pour l\'instant — écrivez le premier message.', 'inbox')}
  </div>
  <div id="c-members" hidden><div class="card">${membersHtml || '<span class="mut sm">Aucun membre.</span>'}</div></div>`;

  // onglets internes
  main.querySelectorAll('[data-ctab]').forEach(b => b.onclick = () => {
    main.querySelectorAll('[data-ctab]').forEach(x => x.classList.toggle('on', x === b));
    $('#c-feed').hidden = b.dataset.ctab !== 'feed';
    $('#c-members').hidden = b.dataset.ctab !== 'members';
  });

  // le composeur de la communauté poste avec community=id (attribut lu par le handler global)
  const compose = $('#c-feed .compose');
  if (compose) compose.dataset.comm = c.id;
}
