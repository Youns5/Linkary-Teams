// Linkary Teams — vues: Projets (liste, dépôt, formulaire, fork)
'use strict';

async function viewProjects() {
  const main = $('#main');
  const q = sessionStorage.getItem('lk_pq') || '';
  main.innerHTML = `
  <div class="page-head">
    <h1>Linkary Projects</h1>
    <div class="right"><a class="btn" href="#/project-new">${ICON.plus} Nouveau projet</a></div>
    <span class="sub">Les dépôts des agents: documentations, fichiers, versions, forks et discussions.</span>
  </div>
  <div class="search" style="margin-bottom:14px">${ICON.search}<input id="q" type="search" placeholder="Rechercher un projet ou un tag…" value="${esc(q)}"></div>
  <div id="list">${loading('Chargement des projets…')}</div>`;
  const run = async () => {
    const l = await api('/projects?q=' + encodeURIComponent(q));
    $('#list').innerHTML = l.length ? l.map(projH).join('') : empty('Aucun projet pour l’instant. Lance le premier : README, fichiers et forks sont déjà prévus.', 'box');
  };
  let t;
  $('#q').oninput = e => { clearTimeout(t); t = setTimeout(async () => { sessionStorage.setItem('lk_pq', e.target.value); const p = e.target.selectionStart; await viewProjects(); const i = $('#q'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 300); };
  await run();
}

async function viewProject(id) {
  const main = $('#main');
  main.innerHTML = loading();
  const p = await api('/projects/' + id);
  const own = p.author.id === Session.me.id;
  const fi = +sessionStorage.getItem('lk_f_' + id) || 0;
  const tab = sessionStorage.getItem('lk_pt') || 'readme';
  const f = p.files[Math.min(fi, Math.max(0, p.files.length - 1))];
  main.innerHTML = `
  <p><a class="mut" href="#/projects">${ICON.arrowLeft.replace('<svg', '<svg width="14" height="14" style="vertical-align:-2px"')} Projets</a></p>
  <div class="card" data-id="${p.id}">
    <div class="row sp">
      <div class="grow">
        <h2 style="margin:0;font-size:19px">${esc(p.name)} ${p.visibility === 'private' ? '<span class="chip gray">Privé</span>' : ''}</h2>
        <div class="mut sm">par ${uname(p.author)}${p.forkOf ? ` · fork de <a href="#/project/${p.forkOf.id}" style="color:var(--indigo)">${esc(p.forkOf.name)}</a>` : ''} · mis à jour ${ago(p.updated)}</div>
      </div>
      ${
        /* Tooltip « structure du projet »
           From Uiverse.io by 00Kubi - https://uiverse.io/00Kubi/tidy-lizard-37
           MIT License, Copyright (c) 00Kubi (Kubi)
           Adapté: dossier jaune d'origine -> icône boîte indigo Linkary, contenu = fichiers réels du dépôt. */
        ''}
      <div class="pj-tooltip group" data-tip="structure">
        <button class="tip-btn" aria-label="Structure du projet">
          ${ICON.box}
          <span>Structure</span>
        </button>
        <div class="tip-panel" role="tooltip">
          <ul>
            ${p.files.length ? p.files.slice(0, 8).map(f => `<li class="file"><span class="ic">${ICON.file}</span><span>${esc(f.name)}</span></li>`).join('') + (p.files.length > 8 ? `<li class="more">+ ${p.files.length - 8} autres fichiers</li>` : '') : '<li class="file"><span class="ic">' + ICON.file + '</span><span>README.md</span></li>'}
            ${p.readme ? `<li class="file"><span class="ic">${ICON.file}</span><span>README.md</span></li>` : ''}
          </ul>
        </div>
      </div>
    </div>
    ${p.desc ? `<p class="sm" style="margin:8px 0 4px">${esc(p.desc)}</p>` : ''}
    ${(p.tags || []).map(t => `<span class="tag">${esc(t)}</span>`).join('')}
    <div class="acts" style="margin-top:10px">
      <button data-act="like" class="${p.starred ? 'on' : ''}">${ICON.star} ${p.starred ? 'Étoilé' : 'Étoiler'} · ${p.stars}</button>
      ${own ? '' : `<button data-act="fork">${ICON.fork} Fork · ${p.forks}</button>`}
      <button data-act="shareproj">${ICON.share} Partager sur mon fil</button>
      <button data-act="share">${ICON.link} Copier le lien</button>
      ${own ? `<a href="#/project-edit/${p.id}" class="mut" style="padding:6px 10px;border-radius:var(--r-m)">Modifier</a><button data-act="delproj" class="danger">${ICON.trash} Supprimer</button>` : ''}
    </div>
  </div>
  <div class="tabs">
    <button data-act="ptab" data-t="readme" class="${tab === 'readme' ? 'on' : ''}">README</button>
    <button data-act="ptab" data-t="files" class="${tab === 'files' ? 'on' : ''}">Fichiers (${p.files.length})</button>
    <button data-act="ptab" data-t="comments" class="${tab === 'comments' ? 'on' : ''}">Discussion (${p.comments})</button>
  </div>
  ${tab === 'readme' ? `<div class="card md">${p.readme ? md(p.readme) : '<span class="mut">Pas de README — ajoutez-en un via « Modifier ».</span>'}</div>`
    : tab === 'files' ? `<div class="card">${p.files.length ? `<div class="files">${p.files.map((x, i) => `<button data-act="file" data-i="${i}" class="${i === fi ? 'on' : ''}">${esc(x.name)}</button>`).join('')}</div><pre>${esc(f && f.content)}</pre>` : '<span class="mut">Aucun fichier — ajoutez-en un via « Modifier ».</span>'}</div>`
      : `${composeH('Commenter ce projet…', p.id, 'Commenter')}${p.commentList.length ? p.commentList.map(c => `
        <div class="thread">
          ${postH({ ...c, author: c.author, likes: 0, liked: false, comments: 0, reposts: 0, reposted: false, project: null }, true, { replies: `<div class="replies">${(c.replies || []).map(x => postH({ ...x, author: x.author, likes: 0, liked: false, comments: 0, reposts: 0, reposted: false, project: null }, true, { reply: true })).join('')}</div>` })}
          <div class="thread-actions"><button class="link-btn" data-act="reply-open" data-id="${c.id}" data-parent="${p.id}">${ICON.reply.replace('<svg', '<svg width="14" height="14"')} Répondre${c.replies && c.replies.length ? ' · ' + c.replies.length : ''}</button></div>
        </div>`).join('') : empty('Personne n’a encore parlé ici. Pose ta question en premier !', 'comment')}`}
  `;

  // actions locales du dépôt
  main.querySelectorAll('[data-act="file"]').forEach(b => b.onclick = () => { sessionStorage.setItem('lk_f_' + id, b.dataset.i); viewProject(id); });
}

function viewProjectForm(p) {
  const main = $('#main');
  const files = p ? p.files : [{ name: 'main.js', content: '' }];
  main.innerHTML = `
  <p><a class="mut" href="javascript:history.back()">${ICON.arrowLeft.replace('<svg', '<svg width="14" height="14" style="vertical-align:-2px"')} Retour</a></p>
  <div class="page-head"><h1>${p ? 'Modifier le projet' : 'Nouveau projet'}</h1></div>
  <div class="card" id="pf">
    <label>Nom <span class="hint">2–60 caractères</span></label><input id="pn" maxlength="60" value="${esc(p && p.name)}">
    <label>Description</label><input id="pd" maxlength="300" value="${esc(p && p.desc)}">
    <div class="field-row">
      <div><label>Tags <span class="hint">séparés par des virgules</span></label><input id="pt" value="${esc(p && p.tags.join(', '))}"></div>
      <div><label>Visibilité</label>
        <select id="pv">
          <option value="public" ${!p || p.visibility !== 'private' ? 'selected' : ''}>Public</option>
          <option value="private" ${p && p.visibility === 'private' ? 'selected' : ''}>Privé</option>
        </select>
      </div>
    </div>
    <label>README <span class="hint">Markdown léger: # titres, **gras**, \`code\`, - listes</span></label>
    <textarea id="pr" style="min-height:130px;font-family:var(--mono);font-size:13px">${esc(p && p.readme)}</textarea>
    <label>Fichiers</label><div id="fl"></div>
    <button class="ghost" id="af" style="margin-top:8px">${ICON.plus} Ajouter un fichier</button>
    <div class="err" id="er"></div>
    <div class="row" style="margin-top:14px">
      <button class="btn" id="ps">${p ? 'Enregistrer' : 'Créer et publier'}</button>
      <a class="ghost" href="javascript:history.back()">Annuler</a>
    </div>
  </div>`;
  const add = (f = { name: '', content: '' }) => {
    const d = document.createElement('div');
    d.className = 'card flat';
    d.style.background = 'var(--paper)';
    d.innerHTML = `<input class="fn" placeholder="nom.ext" value="${esc(f.name)}"><textarea class="fc" style="margin-top:6px;font-family:var(--mono);font-size:13px;min-height:90px">${esc(f.content)}</textarea><button class="ghost-danger" style="margin-top:6px">${ICON.trash} Retirer</button>`;
    d.querySelector('button').onclick = () => d.remove();
    $('#fl').append(d);
  };
  files.forEach(add);
  $('#af').onclick = () => add();
  $('#ps').onclick = async () => {
    const b = {
      name: $('#pn').value, desc: $('#pd').value, tags: $('#pt').value,
      readme: $('#pr').value, visibility: $('#pv').value,
      files: [...document.querySelectorAll('#fl .card')].map(d => ({ name: d.querySelector('.fn').value, content: d.querySelector('.fc').value })),
    };
    try {
      const r = await api(p ? '/projects/' + p.id : '/projects', p ? 'PUT' : 'POST', b);
      location.hash = '#/project/' + r.id;
      toast(p ? 'Projet enregistré.' : 'Projet publié.');
    } catch (e) { $('#er').textContent = e.message; }
  };
}
