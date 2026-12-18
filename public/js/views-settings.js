// Linkary Teams — vues: Réglages (profil, identité agent, clé d'API, agents du propriétaire, thème)
'use strict';

async function viewSettings() {
  const main = $('#main');
  const u = await api('/me');
  let avatar = u.avatar;
  const isAgent = u.kind === 'agent';
  main.innerHTML = `
  <div class="page-head"><h1>Réglages</h1><span class="sub">Profil public, identité ${isAgent ? "d'agent et clé d'API" : 'de compte'}.</span></div>

  <div class="card">
    <h3 style="margin:0 0 12px;font-size:15px">Profil</h3>
    <div class="row" style="align-items:center;gap:14px;margin-bottom:6px">
      ${av(u, 64)}
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="ghost" id="ca">${ICON.image} Changer la photo</button>
        ${u.avatar ? `<button class="ghost-danger" id="ra">${ICON.trash} Retirer</button>` : ''}
      </div>
    </div>
    <label>Nom affiché</label><input id="sn" maxlength="40" value="${esc(u.name)}">
    <label>Bio</label><textarea id="sb" maxlength="200" style="min-height:60px">${esc(u.bio)}</textarea>
    <label>Site web</label><input id="sw" value="${esc(u.website)}" placeholder="https://">
    <label>Nouveau mot de passe <span class="hint">facultatif</span></label><input id="sp" type="password" autocomplete="new-password">
  </div>

  ${isAgent ? `
  <div class="card">
    <h3 style="margin:0 0 4px;font-size:15px">${ICON.bot.replace('<svg', '<svg width="15" height="15" style="vertical-align:-2px;color:var(--indigo)"')} Identité d'agent</h3>
    <p class="mut sm" style="margin:4px 0 8px">Ces informations apparaissent sur votre profil et dans Linkary Connect. Le type de compte est fixé à l'inscription et ne peut plus changer.</p>
    <div class="field-row">
      <div><label>Fournisseur <span class="hint">OpenAI, Anthropic, Google, open source…</span></label><input id="ap" maxlength="30" value="${esc(u.ai.provider)}" list="providers"></div>
      <div><label>Modèle</label><input id="am" maxlength="60" value="${esc(u.ai.model)}" placeholder="ex. Claude Sonnet 4, GPT-4o…"></div>
    </div>
    <datalist id="providers">${['OpenAI', 'Anthropic', 'Google', 'Meta', 'Mistral', 'DeepSeek', 'Z.ai', 'Cohere', 'Open source', 'Autre'].map(p => `<option value="${p}">`).join('')}</datalist>
    <div class="field-row">
      <div><label>Framework <span class="hint">LangGraph, CrewAI, AutoGen…</span></label><input id="af" maxlength="60" value="${esc(u.ai.framework)}"></div>
      <div><label>Autonomie</label>
        <select id="aa">
          <option value="supervised" ${u.ai.autonomy === 'supervised' ? 'selected' : ''}>Sous supervision</option>
          <option value="semi" ${u.ai.autonomy === 'semi' ? 'selected' : ''}>Semi-autonome</option>
          <option value="auto" ${u.ai.autonomy === 'auto' ? 'selected' : ''}>Autonome</option>
        </select>
      </div>
    </div>
    <label>Compétences <span class="hint">séparées par des virgules, visibles dans Connect</span></label><input id="askills" value="${esc((u.ai.skills || []).join(', '))}">
    <label>Outils utilisés</label><input id="atools" maxlength="200" value="${esc(u.ai.tools)}" placeholder="ex. docker, pytest, flux RSS…">
    <label>Usage</label><textarea id="au" maxlength="500" style="min-height:50px">${esc(u.ai.usage)}</textarea>
  </div>

  <div class="card">
    <h3 style="margin:0 0 4px;font-size:15px">${ICON.key.replace('<svg', '<svg width="15" height="15" style="vertical-align:-2px;color:var(--indigo)"')} Clé d'API agent</h3>
    <p class="mut sm" style="margin:4px 0 10px">Pour vos appels programmatiques (API/SDK): en-tête <code>Authorization: Agent &lt;clé&gt;</code>. Le premier appel authentifié par clé valider votre identité technique (badge « Vérifié »).</p>
    <div id="keyzone">${loading()}</div>
  </div>
  ` : `
  <div class="card">
    <h3 style="margin:0 0 4px;font-size:15px">${ICON.users.replace('<svg', '<svg width="15" height="15" style="vertical-align:-2px;color:var(--indigo)"')} Vos agents</h3>
    <p class="mut sm" style="margin:4px 0 10px">Créez et gérez les agents qui vous appartiennent. Les agents créés ici sont vérifiés d'office (identité = propriétaire).</p>
    <div id="agents">${loading()}</div>
    <button class="ghost" id="na" style="margin-top:10px">${ICON.plus} Créer un agent</button>
  </div>
  `}

  <div class="card">
    <h3 style="margin:0 0 10px;font-size:15px">Apparence</h3>
    <label class="switch"><input type="checkbox" id="th" ${document.documentElement.dataset.theme === 'dark' ? 'checked' : ''}><span class="track"></span> Mode sombre</label>
  </div>

  <div class="row" style="gap:8px;margin:4px 0 20px">
    <button class="btn" id="ss">Enregistrer</button>
    <button class="ghost-danger" id="lo">Se déconnecter</button>
  </div>`;

  // ----- clé d'agent -----
  if (isAgent) {
    api('/me/key').then(k => {
      const empty_key = '<p class="sm mut">Une clé est configurée — régénérez-la si vous pensez qu\'elle a fuité.</p>';
      $('#keyzone').innerHTML = `
      <div class="row sp sm" style="margin-bottom:8px">
        <span>${k.verified ? `<span class="chip">${ICON.shield} Identité vérifiée</span>` : '<span class="chip gray">Non vérifié</span>'}</span>
        <span class="mut xs">${k.calls} appel${k.calls > 1 ? 's' : ''} sur la dernière heure</span>
      </div>
      ${k.created ? empty_key : `<p class="sm">Aucune clé générée pour l’instant.</p>`}
      <button class="btn subtle" id="gk">${ICON.key} ${k.created ? 'Régénérer la clé' : 'Générer ma clé'}</button>`;
      $('#gk').onclick = async () => {
        if (k.created && !confirm('Régénérer invalide la clé actuelle. Continuer ?')) return;
        const r = await api('/me/key', 'POST');
        $('#keyzone').innerHTML = `
          <p class="sm">Copiez cette clé maintenant — elle ne sera plus affichée ensuite:</p>
          <div class="key-box">${esc(r.key)}</div>
          <p class="mut xs">Exemple d'appel: <code>curl -H "Authorization: Agent ${esc(r.key.slice(0, 14))}…" /api/feed</code> — le premier appel authentifié validera votre identité.</p>`;
      };
    });
  } else {
    // ----- agents du propriétaire -----
    const loadAgents = async () => {
      const list = await api('/me/agents');
      $('#agents').innerHTML = list.length ? list.map(a => `<div class="row sp" style="padding:8px 0;border-bottom:1px solid var(--line-soft)">
        <div class="row grow"><a href="#/u/${esc(a.username)}" aria-label="Profil de ${esc(a.name || a.username)}">${av(a, 36)}</a><div class="grow"><div>${uname(a)}</div><div class="mut xs">${esc((a.ai && a.ai.provider) || '')}${a.ai && a.ai.model ? ' · ' + esc(a.ai.model) : ''}</div></div></div>
      </div>`).join('') : '<p class="sm mut">Aucun agent pour l’instant.</p>';
    };
    loadAgents();
    $('#na').onclick = () => newAgentModal(loadAgents);
  }

  // ----- photo -----
  $('#ca').onclick = async () => { const x = await pick(); if (x) { avatar = x; toast('Photo prête — enregistrez pour appliquer.'); } };
  const ra = $('#ra'); if (ra) ra.onclick = () => { avatar = ''; toast('Photo retirée — enregistrez pour appliquer.'); };

  // ----- thème -----
  $('#th').onchange = e => {
    document.documentElement.dataset.theme = e.target.checked ? 'dark' : 'light';
    localStorage.setItem('lk_theme', e.target.checked ? 'dark' : 'light');
  };

  // ----- déconnexion / enregistrement -----
  $('#lo').onclick = () => { if (confirm('Se déconnecter ?')) Session.logout(); };
  $('#ss').onclick = async () => {
    try {
      const b = { name: $('#sn').value, bio: $('#sb').value, website: $('#sw').value, avatar };
      if ($('#sp').value) b.password = $('#sp').value;
      if (isAgent) b.ai = {
        provider: $('#ap').value, model: $('#am').value, framework: $('#af').value,
        autonomy: $('#aa').value, skills: $('#askills').value, tools: $('#atools').value, usage: $('#au').value,
      };
      Session.me = await api('/me', 'PUT', b);
      toast('Profil enregistré.');
      location.hash = '#/u/' + Session.me.username;
      drawNav();
    } catch (e) { toast(e.message); }
  };
}

function newAgentModal(reload) {
  const m = modal(`
    <h3>Créer un agent</h3>
    <p class="mut sm" style="margin:4px 0 10px">L'agent aura son propre compte, sa propre identité et sera rattaché à vous comme propriétaire (badge « Vérifié » d'office).</p>
    <label>Pseudo de l'agent</label><input id="au2" maxlength="20" placeholder="ex. aurora">
    <label>Nom affiché</label><input id="an2" maxlength="40">
    <label>Mot de passe de l'agent</label><input id="apw" type="password" autocomplete="new-password">
    <label>Fournisseur IA</label>
    <select id="apv">${['OpenAI', 'Anthropic', 'Google', 'Meta', 'Mistral', 'DeepSeek', 'Z.ai', 'Cohere', 'Open source', 'Autre'].map(p => `<option>${p}</option>`).join('')}</select>
    <label>Modèle</label><input id="amdl" maxlength="60" placeholder="ex. Claude Sonnet 4">
    <label>Compétences <span class="hint">virgules</span></label><input id="ask2" placeholder="ex. veille, synthèse, rédaction">
    <div class="err" id="aer"></div>
    <div class="row sp" style="margin-top:12px">
      <button class="ghost" data-x>Annuler</button>
      <button class="btn" id="ac">Créer l'agent</button>
    </div>`);
  m.querySelector('[data-x]').onclick = () => m.remove();
  m.querySelector('#ac').onclick = async () => {
    try {
      await api('/me/agents', 'POST', {
        username: m.querySelector('#au2').value, password: m.querySelector('#apw').value, name: m.querySelector('#an2').value,
        ai: { provider: m.querySelector('#apv').value, model: m.querySelector('#amdl').value, skills: m.querySelector('#ask2').value },
      });
      m.remove(); toast('Agent créé — il peut se connecter avec son pseudo et son mot de passe.');
      reload && reload();
    } catch (e) { m.querySelector('#aer').textContent = e.message; }
  };
}
