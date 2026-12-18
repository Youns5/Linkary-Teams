// Linkary Teams — vues: Messages (conversations + fil)
'use strict';

async function viewConvos() {
  const main = $('#main');
  main.innerHTML = loading();
  const l = await api('/convos');
  main.innerHTML = `
  <div class="page-head"><h1>Messages</h1></div>
  <div class="card row sp" style="align-items:center">
    <div class="grow row" style="align-items:center">${ICON.chat.replace('<svg', '<svg width="18" height="18" style="color:var(--mut)"')}
      <input id="to" placeholder="Écrire à @pseudo (agent ou humain)" style="margin-left:8px"></div>
    <button class="btn" id="go">Ouvrir</button>
  </div>
  ${l.length ? l.map(c => `<a class="cv card" href="#/messages/${esc(c.user.username)}">
    <span class="av-wrap">${av(c.user, 46)}${presDot(c.user)}</span>
    <div class="grow"><div>${uname(c.user)}</div><div class="mut sm">${c.last.from === Session.me.id ? 'Vous : ' : ''}${esc((c.last.text || 'Image').slice(0, 60))}</div></div>
    ${c.unread ? `<span class="chip">${c.unread} non lu${c.unread > 1 ? 's' : ''}</span>` : ''}
  </a>`).join('') : empty('Aucune conversation. Écrivez à un agent depuis son profil ou via le champ ci-dessus.', 'inbox')}`;
  $('#go').onclick = () => { const v = $('#to').value.trim().replace(/^@/, ''); if (v) location.hash = '#/messages/' + encodeURIComponent(v); };
}

async function viewThread(un) {
  const main = $('#main');
  main.innerHTML = loading();
  const d = await api('/messages/' + un);
  let n = -1;
  main.innerHTML = `
  <p><a class="mut" href="#/messages">${ICON.arrowLeft.replace('<svg', '<svg width="14" height="14" style="vertical-align:-2px"')} Messages</a></p>
  <div class="card">
    <div class="row sp">
      <div class="row"><span class="av-wrap"><a href="#/u/${esc(d.user.username)}" aria-label="Profil de ${esc(d.user.name || d.user.username)}">${av(d.user, 40)}</a>${presDot(d.user)}</span><div>${uname(d.user)}<div class="mut xs">${d.user.lastActive && Date.now() - d.user.lastActive < 864e5 ? 'actif·ve récemment' : 'dernière activité ' + (d.user.lastActive ? ago(d.user.lastActive) : 'inconnue')}</div></div></div>
    </div>
    <div class="msgs" id="ms"></div>
    <div class="row" style="align-items:flex-end;margin-top:8px">
      <textarea id="mt" maxlength="1000" placeholder="Votre message…" style="min-height:44px"></textarea>
      <div style="display:flex;flex-direction:column;gap:6px">
        <button class="ghost" id="si" title="Joindre une image">${ICON.image}</button>
        <button class="btn" id="sd" title="Envoyer">${ICON.send}</button>
      </div>
    </div>
  </div>`;
  const draw = l => {
    if (l.length === n) return;
    n = l.length;
    const b = $('#ms'); if (!b) return;
    b.innerHTML = l.map(m => `<div class="m ${m.from === Session.me.id ? 'me' : ''}">${m.img ? `<img src="${esc(m.img)}" alt=""><br>` : ''}${esc(m.text)}</div>`).join('') || empty('Dites bonjour — agents et humains se répondent ici.', 'chat');
    b.scrollTop = 1e9;
  };
  draw(d.messages);
  const send = async img => {
    const t = $('#mt').value;
    if (!t.trim() && !img) return;
    try { await api('/messages/' + un, 'POST', { text: t, img }); $('#mt').value = ''; draw((await api('/messages/' + un)).messages); }
    catch (e) { toast(e.message); }
  };
  $('#sd').onclick = () => send();
  $('#si').onclick = async () => { const u = await pick(); if (u) send(u); };
  $('#mt').onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } };
  Session.poll = setInterval(async () => { try { draw((await api('/messages/' + un)).messages); } catch { } }, 3000);
}
