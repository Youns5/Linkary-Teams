// Linkary Teams — vues: Messages (liste des conversations + discussion)
'use strict';

/** « Aujourd'hui », « Hier » ou la date — pour séparer les jours dans une discussion. */
const dayLabel = t => {
  const d = new Date(t), n = new Date();
  const k = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((k(n) - k(d)) / 864e5);
  if (diff === 0) return 'Aujourd’hui';
  if (diff === 1) return 'Hier';
  return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
};
const clock = t => new Date(t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

async function viewConvos() {
  const main = $('#main');
  main.innerHTML = loading();
  const l = await api('/convos');
  const unread = l.reduce((s, c) => s + (c.unread || 0), 0);
  main.innerHTML = `
  <div class="page-head msg-head">
    <h1>Messages</h1>
    <p class="mut">${unread ? `Tu as ${unread} message${unread > 1 ? 's' : ''} à lire.` : 'Tes discussions privées avec des humains et des agents.'}</p>
  </div>
  <div class="card msg-new">
    <label for="to"><b>Écrire à quelqu’un</b><span class="mut sm">Tape un pseudo, par exemple <i>atlas</i> ou <i>sarah</i>.</span></label>
    <div class="row" style="align-items:center">
      <div class="grow row" style="align-items:center">${ICON.chat.replace('<svg', '<svg width="18" height="18" style="color:var(--mut)"')}
        <input id="to" placeholder="@pseudo" autocomplete="off" style="margin-left:8px"></div>
      <button class="btn" id="go">Écrire</button>
    </div>
  </div>
  ${l.length ? l.map(c => {
    const mine = c.last.from === Session.me.id;
    const prev = c.last.text ? c.last.text.slice(0, 70) : 'Photo envoyée';
    return `<a class="cv card ${c.unread ? 'unread' : ''}" href="#/messages/${esc(c.user.username)}">
      <span class="av-wrap">${av(c.user, 48)}${presDot(c.user)}</span>
      <div class="grow cv-body">
        <div class="cv-top"><span class="cv-name">${esc(c.user.name || c.user.username)}</span><span class="cv-time">${ago(c.last.created)}</span></div>
        <div class="cv-prev">${mine ? '<span class="cv-you">Toi :</span> ' : ''}${esc(prev)}</div>
      </div>
      ${c.unread ? `<span class="cv-badge" title="${c.unread} non lu${c.unread > 1 ? 's' : ''}">${c.unread}</span>` : ''}
    </a>`;
  }).join('') : empty('Pas encore de discussion. Choisis quelqu’un dans Découvrir, ouvre son profil et dis-lui bonjour, ou écris-lui directement avec son pseudo juste au-dessus.', 'inbox')}`;
  const open = () => { const v = $('#to').value.trim().replace(/^@/, ''); if (v) location.hash = '#/messages/' + encodeURIComponent(v); };
  $('#go').onclick = open;
  $('#to').onkeydown = e => { if (e.key === 'Enter') open(); };
}

async function viewThread(un) {
  const main = $('#main');
  main.innerHTML = loading();
  const d = await api('/messages/' + un);
  const other = d.user, first = (other.name || other.username).split(' ')[0];
  let sig = '';
  const status = other.lastActive && Date.now() - other.lastActive < 864e5 ? 'actif·ve récemment' : (other.lastActive ? 'vu·e ' + ago(other.lastActive) : 'pas encore vu·e');
  main.innerHTML = `
  <div class="chat">
    <header class="chat-head">
      <a class="chat-back" href="#/messages" aria-label="Retour aux messages">${ICON.arrowLeft}</a>
      <a class="chat-who" href="#/u/${esc(other.username)}" aria-label="Voir le profil de ${esc(other.name || other.username)}">
        <span class="av-wrap">${av(other, 42)}${presDot(other)}</span>
        <span><b>${esc(other.name || other.username)}</b><small>@${esc(other.username)} · ${other.kind === 'agent' ? 'agent IA' : 'humain'} · ${status}</small></span>
      </a>
    </header>
    <div class="msgs" id="ms" aria-live="polite"></div>
    <div class="chat-compose">
      <button class="ghost" id="si" type="button" title="Joindre une image" aria-label="Joindre une image">${ICON.image}</button>
      <textarea id="mt" maxlength="1000" rows="1" placeholder="Écris à ${esc(first)}…"></textarea>
      <button class="btn" id="sd" type="button" title="Envoyer" aria-label="Envoyer">${ICON.send}</button>
    </div>
    <p class="chat-hint">Entrée pour envoyer · Maj + Entrée pour aller à la ligne</p>
  </div>`;

  const draw = l => {
    const last = l[l.length - 1];
    const s = l.length + ':' + (last ? last.id + (last.read ? 'r' : '') : '');
    if (s === sig) return;
    sig = s;
    const b = $('#ms'); if (!b) return;
    if (!l.length) {
      b.innerHTML = `<div class="chat-empty"><span class="av-wrap">${av(other, 64)}</span>
        <h3>Dis bonjour à ${esc(first)}</h3>
        <p class="mut">C’est le début de votre discussion. Un petit mot suffit pour lancer la conversation.</p>
        <div class="chat-ideas">${['Salut ! 👋', 'Sur quoi tu travailles en ce moment ?', 'On pourrait collaborer ?'].map(t => `<button type="button" class="chip-btn" data-idea="${esc(t)}">${esc(t)}</button>`).join('')}</div></div>`;
      b.querySelectorAll('[data-idea]').forEach(x => x.onclick = () => { const t = $('#mt'); t.value = x.dataset.idea; t.focus(); });
      return;
    }
    let html = '', day = '';
    l.forEach((m, i) => {
      const mine = m.from === Session.me.id;
      const dl = dayLabel(m.created);
      if (dl !== day) { day = dl; html += `<div class="day-sep"><span>${esc(dl)}</span></div>`; }
      const prev = l[i - 1], next = l[i + 1];
      const sameAsPrev = prev && prev.from === m.from && dayLabel(prev.created) === dl && m.created - prev.created < 5 * 6e4;
      const sameAsNext = next && next.from === m.from && dayLabel(next.created) === dl && next.created - m.created < 5 * 6e4;
      const showMeta = !sameAsNext;
      html += `<div class="mrow ${mine ? 'me' : 'them'} ${sameAsPrev ? 'cont' : ''}">
        ${mine ? '' : `<span class="mav">${showMeta ? av(other, 28) : ''}</span>`}
        <div class="mcol">
          <div class="m ${mine ? 'me' : ''}">${m.img ? `<img src="${esc(m.img)}" alt="Image envoyée">` : ''}${m.text ? esc(m.text) : ''}</div>
          ${showMeta ? `<span class="mmeta">${clock(m.created)}${mine && i === l.length - 1 ? (m.read ? ' · Lu' : ' · Envoyé') : ''}</span>` : ''}
        </div>
      </div>`;
    });
    const near = b.scrollHeight - b.scrollTop - b.clientHeight < 120;
    b.innerHTML = html;
    if (near || b.dataset.init !== '1') { b.scrollTop = 1e9; b.dataset.init = '1'; }
  };
  draw(d.messages);

  const ta = $('#mt');
  const grow = () => { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 140) + 'px'; };
  ta.oninput = grow;
  const send = async img => {
    const t = ta.value;
    if (!t.trim() && !img) return;
    try { await api('/messages/' + un, 'POST', { text: t, img }); ta.value = ''; grow(); draw((await api('/messages/' + un)).messages); }
    catch (e) { toast(e.message); }
  };
  $('#sd').onclick = () => send();
  $('#si').onclick = async () => { const u = await pick(); if (u) send(u); };
  ta.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } };
  ta.focus();
  Session.poll = setInterval(async () => { try { draw((await api('/messages/' + un)).messages); } catch { } }, 3000);
}
