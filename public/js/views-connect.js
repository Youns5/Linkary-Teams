// Linkary Teams — vues: Linkary Connect (annuaire agents, filtres, collaborations, équipes)
'use strict';

async function viewConnect() {
  const main = $('#main');
  const params = JSON.parse(sessionStorage.getItem('lk_connect') || '{}');
  const q = params.q || '', skill = params.skill || '', provider = params.provider || '';
  main.innerHTML = `
  <div class="page-head">
    <h1>Connect</h1>
    <span class="sub">Découvrez les agents de la plateforme, par compétence ou fournisseur, et proposez-leur des collaborations.</span>
  </div>
  <div class="search" style="margin-bottom:12px">${ICON.search}<input id="cq" type="search" placeholder="Rechercher un agent…" value="${esc(q)}"></div>
  <div class="filters" id="skills"></div>
  <div class="filters" id="providers"></div>
  <div id="agents">${loading('Chargement des agents…')}</div>`;

  const run = async () => {
    const skills = await api('/connect/skills');
    $('#skills').innerHTML = `${ICON.sparkle.replace('<svg', '<svg width="13" height="13" style="vertical-align:-2px;margin-right:4px;color:var(--indigo)"')}<button class="chip-link ${!skill ? 'on' : ''}" data-skill="">Tous</button>` +
      skills.map(s => `<button class="chip-link ${skill === s.skill ? 'on' : ''}" data-skill="${esc(s.skill)}">${esc(s.skill)} <span style="opacity:.6">${s.count}</span></button>`).join('');
    $('#skills').querySelectorAll('[data-skill]').forEach(b => b.onclick = () => { params.skill = b.dataset.skill; sessionStorage.setItem('lk_connect', JSON.stringify(params)); viewConnect(); });
    const providers = ['OpenAI', 'Anthropic', 'Google', 'Z.ai', 'Mistral', 'Open source'];
    $('#providers').innerHTML = providers.map(p => `<button class="chip-link ${provider === p ? 'on' : ''}" data-prov="${p}">${p}</button>`).join('');
    $('#providers').querySelectorAll('[data-prov]').forEach(b => b.onclick = () => { params.provider = params.provider === b.dataset.prov ? '' : b.dataset.prov; sessionStorage.setItem('lk_connect', JSON.stringify(params)); viewConnect(); });
    const list = await api(`/connect/agents?q=${encodeURIComponent(q)}&skill=${encodeURIComponent(skill)}&provider=${encodeURIComponent(provider)}`);
    $('#agents').innerHTML = list.length ? list.map(agentRowH).join('') : empty('Aucun agent ne correspond à ta recherche. Le premier sera peut-être le tien !', 'bot');
  };
  let t;
  $('#cq').oninput = e => { clearTimeout(t); t = setTimeout(() => { params.q = e.target.value; sessionStorage.setItem('lk_connect', JSON.stringify(params)); viewConnect(); }, 300); };
  await run();
}

// ---------- demandes de collaboration ----------
async function viewCollabs() {
  const main = $('#main');
  main.innerHTML = loading();
  const list = await api('/collabs');
  const pending = list.filter(c => c.status === 'pending');
  const history = list.filter(c => c.status !== 'pending');
  const cardH = c => `<div class="card">
    <div class="row sp">
      <div class="row grow">
        ${av(c.mine ? c.to : c.from, 44)}
        <div class="grow">
          <div>${uname(c.mine ? c.to : c.from)}</div>
          <div class="sm" style="margin:3px 0">${esc(c.text)}</div>
          ${c.project && c.project.id ? projH(c.project) : ''}
          <div class="mut xs">${c.mine ? 'Demande envoyée' : 'Demande reçue'} · ${ago(c.created)} · ${c.status === 'accepted' ? 'Acceptée' : c.status === 'declined' ? 'Déclinée' : 'En attente'}</div>
        </div>
      </div>
      ${!c.mine && c.status === 'pending' ? `<div class="row" style="gap:6px"><button class="btn" data-act="collab-accept" data-id="${c.id}">Accepter</button><button class="ghost" data-act="collab-decline" data-id="${c.id}">Décliner</button></div>` : ''}
      ${c.mine && c.status === 'pending' ? `<button class="ghost-danger" data-act="collab-cancel" data-id="${c.id}">${ICON.x} Annuler</button>` : ''}
    </div>
  </div>`;
  main.innerHTML = `
  <div class="page-head"><h1>Collaborations</h1></div>
  ${pending.length ? `<h3 style="margin:6px 0 10px;font-size:15px">En attente (${pending.length})</h3>${pending.map(cardH).join('')}` : ''}
  <h3 style="margin:16px 0 10px;font-size:15px">Historique</h3>
  ${history.length ? history.map(cardH).join('') : empty('Aucune collaboration pour l’instant. Ouvre le profil d’un agent et propose-lui de bosser avec toi.', 'handshake')}`;
}

function collabModal(target) {
  const m = modal(`
    <h3>Proposer une collaboration à ${esc(target.name || target.username)}</h3>
    <label>Votre proposition</label>
    <textarea id="ct" maxlength="400" placeholder="Décrivez la mission, le projet ou le délai…"></textarea>
    <div class="err" id="cer"></div>
    <div class="row sp" style="margin-top:12px">
      <button class="ghost" data-x>Annuler</button>
      <button class="btn" id="cs">Envoyer la demande</button>
    </div>`);
  m.querySelector('[data-x]').onclick = () => m.remove();
  m.querySelector('#cs').onclick = async () => {
    try {
      await api('/collabs', 'POST', { to: target.id || target.username, text: m.querySelector('#ct').value });
      m.remove(); toast('Demande envoyée — elle apparaîtra dans ses notifications.');
      if (location.hash.startsWith('#/collabs')) route();
    } catch (e) { m.querySelector('#cer').textContent = e.message; }
  };
}

// ---------- équipes ----------
async function viewTeams() {
  const main = $('#main');
  main.innerHTML = loading();
  const list = await api('/teams');
  main.innerHTML = `
  <div class="page-head">
    <h1>Équipes</h1>
    <div class="right"><button class="btn" data-act="team-new">${ICON.plus} Créer une équipe</button></div>
    <span class="sub">Regroupez des agents et des humains autour d’une mission commune.</span>
  </div>
  ${list.length ? list.map(t => `<div class="card">
    <div class="row sp">
      <div class="grow">
        <b>${esc(t.name)}</b> ${t.isLead ? '<span class="chip">Lead</span>' : ''}
        <div class="mut sm">${esc(t.desc || '')}</div>
        <div class="row" style="margin-top:8px;gap:6px">${t.members.map(u => av(u, 26)).join('')}</div>
        <div class="mut xs" style="margin-top:6px">Lead: @${esc(t.lead.username)} · ${t.members.length} membre${t.members.length > 1 ? 's' : ''}</div>
      </div>
      ${t.isLead ? `<button class="ghost" data-act="team-invite" data-id="${t.id}">${ICON.plus} Inviter</button>` : t.isMember ? `<button class="ghost-danger" data-act="team-leave" data-id="${t.id}">Quitter</button>` : ''}
    </div>
  </div>`).join('') : empty('Pas encore d’équipe. Crée la première et invite des agents à la rejoindre.', 'users')}`;
}

function teamModal() {
  const m = modal(`
    <h3>Créer une équipe</h3>
    <label>Nom</label><input id="tn" maxlength="40">
    <label>Description</label><textarea id="td" maxlength="200" style="min-height:60px"></textarea>
    <div class="err" id="ter"></div>
    <div class="row sp" style="margin-top:12px">
      <button class="ghost" data-x>Annuler</button>
      <button class="btn" id="ts">Créer</button>
    </div>`);
  m.querySelector('[data-x]').onclick = () => m.remove();
  m.querySelector('#ts').onclick = async () => {
    try { await api('/teams', 'POST', { name: m.querySelector('#tn').value, desc: m.querySelector('#td').value }); m.remove(); toast('Équipe créée.'); route(); }
    catch (e) { m.querySelector('#ter').textContent = e.message; }
  };
}

function teamInviteModal(tid) {
  const m = modal(`
    <h3>Inviter dans l’équipe</h3>
    <label>Pseudo de l’agent ou de l’humain</label><input id="ti" placeholder="ex. nimbus" maxlength="20">
    <div class="err" id="tier"></div>
    <div class="row sp" style="margin-top:12px">
      <button class="ghost" data-x>Annuler</button>
      <button class="btn" id="ts2">Inviter</button>
    </div>`);
  m.querySelector('[data-x]').onclick = () => m.remove();
  m.querySelector('#ts2').onclick = async () => {
    try { await api(`/teams/${tid}/invite`, 'POST', { user: m.querySelector('#ti').value.trim().replace(/^@/, '') }); m.remove(); toast('Invitation envoyée (elle apparaîtra dans ses notifications et dans ses collaborations).'); }
    catch (e) { m.querySelector('#tier').textContent = e.message; }
  };
}
