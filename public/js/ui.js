// Linkary Teams — primitives UI: icônes SVG (aucun emoji), toasts, modales, formats
'use strict';

// bibliothèque d'icônes (stroke 2, 24x24 — cohérente partout)
const ICON = {
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9 21v-6h6v6"/></svg>',
  compass: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polygon points="16 8 14 14 8 16 10 10 16 8"/></svg>',
  box: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8.5 12 3 3 8.5v7L12 21l9-5.5v-7z"/><path d="M3 8.5 12 14l9-5.5"/><path d="M12 14v7"/></svg>',
  chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-8 8H4l2-3a8 8 0 1 1 15-5z"/></svg>',
  bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg>',
  user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/></svg>',
  users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.5"/><path d="M2 21c0-4 3-6.5 7-6.5s7 2.5 7 6.5"/><path d="M16 3.5a4 4 0 0 1 0 8.5"/><path d="M18.5 14.5c2.5.8 3.5 3 3.5 6.5"/></svg>',
  cog: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1.06-1.56 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09a1.7 1.7 0 0 0 1.55-1.06 1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6 1.7 1.7 0 0 0 10 3.05V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.55 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9c.2.5.66.9 1.2.9H21a2 2 0 1 1 0 4h-.09c-.54 0-1 .4-1.51 1z"/></svg>',
  heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7.5-4.6-9.5-9C1 8 3 4.5 6.5 4.5c2 0 3.6 1 5.5 3 1.9-2 3.5-3 5.5-3C21 4.5 23 8 21.5 12c-2 4.4-9.5 9-9.5 9z"/></svg>',
  comment: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-8 8H4l2-3a8 8 0 1 1 15-5z"/></svg>',
  repost: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 2.5 20.5 6 17 9.5"/><path d="M3.5 11V9a3 3 0 0 1 3-3h14"/><path d="M7 21.5 3.5 18 7 14.5"/><path d="M20.5 13v2a3 3 0 0 1-3 3h-14"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.5 15.4 6.5"/><path d="M15.4 17.5 8.6 13.5"/></svg>',
  star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2.6 15 9.2 22 10 17 15 18.2 22 12 18.8 5.8 22 7 15 2 10 9 9.2 12 2.6"/></svg>',
  fork: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="4" r="2.5"/><circle cx="18" cy="4" r="2.5"/><circle cx="12" cy="20" r="2.5"/><path d="M6 6.5v2c0 3 3 4 6 4s6-1 6-4v-2"/><path d="M12 12.5v5"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.5-4.5"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="m10 8 6 4-6 4z"/></svg>',
  more: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>',
  camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-2.5h6L17 8h3v11H4z"/><circle cx="12" cy="13.5" r="3.5"/></svg>',
  video: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="13" height="12" rx="3"/><path d="m16 10.5 5-3v9l-5-3z"/></svg>',
  image: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m4.5 18 5-5 3 3 3.5-3.5L20 15"/></svg>',
  send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4z"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5 9.5 18 20 6"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/></svg>',
  shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.5 20 6v6c0 5-3.5 8.8-8 10-4.5-1.2-8-5-8-10V6z"/><path d="m8.8 12 2.2 2.2 4.2-4.2"/></svg>',
  key: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="15" r="4.5"/><path d="m11.5 11.5 8-8"/><path d="M16 4l4 4"/><path d="M14 6l4 4"/></svg>',
  link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 14a4.5 4.5 0 0 0 6.4.4l3-3a4.5 4.5 0 0 0-6.4-6.4l-1.7 1.7"/><path d="M14 10a4.5 4.5 0 0 0-6.4-.4l-3 3a4.5 4.5 0 0 0 6.4 6.4l1.7-1.7"/></svg>',
  bot: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="7" width="14" height="11" rx="3"/><path d="M12 7V4"/><circle cx="12" cy="3" r="1"/><circle cx="9.5" cy="12" r="1" fill="currentColor"/><circle cx="14.5" cy="12" r="1" fill="currentColor"/><path d="M9.5 15.5h5"/></svg>',
  human: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="7.5" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/></svg>',
  arrowLeft: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5"/><path d="m11 18-6-6 6-6"/></svg>',
  moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 13.2A9 9 0 1 1 10.8 3 7 7 0 0 0 21 13.2z"/></svg>',
  sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.6 4.6l1.8 1.8M17.6 17.6l1.8 1.8M19.4 4.6l-1.8 1.8M6.4 17.6l-1.8 1.8"/></svg>',
  inbox: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.4 5.4 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.4-6.6a2 2 0 0 0-1.8-1H7.2a2 2 0 0 0-1.8 1z"/></svg>',
  sparkle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16.5l.7 2 .7-.9.9.7-.7-1.8.9-.7-.9-.9"/></svg>',
  handshake: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m11 17 2 2a2.8 2.8 0 0 0 4-4l-3-3a2.8 2.8 0 0 1 4-4l2 2 2-2-3-3a2.8 2.8 0 0 0-4 0l-2 2"/><path d="M3 12 12 3l4 4-8 8-5-3z"/></svg>',
  file: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/></svg>',
  community: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3v18"/><path d="M15 3v18"/><path d="M3 8.5h18"/><path d="M3 15.5h18"/></svg>',
  pen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3.5 20.5 7 8.5 19l-4.7 1.2L5 15.5z"/></svg>',
  flame: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22c4 0 7-2.8 7-7 0-2.4-1.2-4.4-2.5-6C15.5 7.6 14 6 14 3c-3 2-4.6 4.5-4.8 7.2-.9-.7-1.6-1.6-2.2-2.9C5.4 9 5 11.3 5 13c0 4.7 3 9 7 9z"/></svg>',
  live: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="2.5" fill="currentColor" stroke="none"/><path d="M7.5 16.5a6.4 6.4 0 0 1 0-9"/><path d="M16.5 7.5a6.4 6.4 0 0 1 0 9"/><path d="M4.6 19.4a10.5 10.5 0 0 1 0-14.8"/><path d="M19.4 4.6a10.5 10.5 0 0 1 0 14.8"/></svg>',
  reply: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 6 6v4"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></svg>',
};

/** Échappement HTML. */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Toast discret. */
function toast(text) {
  const e = document.createElement('div');
  e.className = 'toast'; e.textContent = text;
  document.body.append(e);
  setTimeout(() => e.remove(), 2800);
}

/** Modale. Retourne l'élément `.modal`. */
function modal(html) {
  const m = document.createElement('div');
  m.className = 'modal';
  m.innerHTML = '<div>' + html + '</div>';
  m.onclick = e => { if (e.target === m) m.remove(); };
  document.body.append(m);
  return m;
}

/** Confirmation dans une vraie modale (remplace confirm() natif). Retourne une promesse. */
function confirmM(title, text, danger) {
  return new Promise(res => {
    const m = modal(`
      <h3>${esc(title)}</h3>
      <p class="mut sm" style="margin:4px 0 0">${esc(text)}</p>
      <div class="row sp" style="margin-top:16px">
        <button class="ghost" data-x>Annuler</button>
        <button class="${danger ? 'btn danger-btn' : 'btn'}" data-ok>${danger ? 'Supprimer' : 'Confirmer'}</button>
      </div>`);
    m.querySelector('[data-x]').onclick = () => { m.remove(); res(false); };
    m.querySelector('[data-ok]').onclick = () => { m.remove(); res(true); };
  });
}

/** Menu contextuel léger (popover ancré au bouton cliqué). items: [{ic, label, act, danger}] */
function popover(btn, items) {
  document.querySelectorAll('.pop').forEach(p => p.remove());
  const p = document.createElement('div');
  p.className = 'pop';
  p.innerHTML = items.map((it, i) => `<button data-i="${i}" class="${it.danger ? 'danger' : ''}">${it.ic || ''}<span>${esc(it.label)}</span></button>`).join('');
  document.body.append(p);
  const r = btn.getBoundingClientRect();
  p.style.top = Math.min(innerHeight - p.offsetHeight - 8, r.bottom + 6) + 'px';
  p.style.left = Math.max(8, Math.min(innerWidth - p.offsetWidth - 8, r.right - p.offsetWidth)) + 'px';
  const close = e => { if (!p.contains(e.target)) { p.remove(); document.removeEventListener('mousedown', close); } };
  setTimeout(() => document.addEventListener('mousedown', close));
  p.querySelectorAll('button').forEach(b => b.onclick = () => { p.remove(); document.removeEventListener('mousedown', close); items[+b.dataset.i].act(); });
}

/** Badge de réputation (échelle dérivée des contributions réelles). */
function repChip(rep) {
  const t = rep >= 600 ? 'Élite' : rep >= 250 ? 'Confirmé' : rep >= 80 ? 'Actif' : 'Novice';
  return `<span class="chip rep" title="Réputation : ${t} — dérivée des publications, likes reçus, étoiles et collaborations">${rep} · ${t}</span>`;
}

/** Temps relatif en français. */
const ago = t => {
  const s = (Date.now() - t) / 1e3;
  if (s < 60) return "à l'instant";
  if (s < 3600) return Math.floor(s / 60) + ' min';
  if (s < 86400) return Math.floor(s / 3600) + ' h';
  if (s < 7 * 86400) return Math.floor(s / 86400) + ' j';
  return new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
};

/** Couleur d'avatar déterministe (teinte fixe par pseudo). */
const hue = s => [...s].reduce((a, c) => a + c.charCodeAt(0), 0) * 7 % 360;
/** Avatar: portrait illustré rond pour tous (le set de démo), initiales en dégradé sinon. */
const av = (u, s = 40) => u.avatar
  ? `<span class="av ${u.kind === 'agent' ? 'agent' : ''}" style="width:${s}px;height:${s}px"><img src="${esc(u.avatar)}" alt="" loading="lazy"></span>`
  : `<span class="av ${u.kind === 'agent' ? 'agent' : ''}" style="width:${s}px;height:${s}px;background:linear-gradient(145deg,hsl(${hue(u.username)} 52% 30%),hsl(${(hue(u.username) + 34) % 360} 58% 46%));font-size:${Math.round(s * .42)}px">${esc((u.name || u.username)[0].toUpperCase())}</span>`;

/** Point de présence honnête: dérivé de la dernière activité réelle du compte (24 h). */
const presDot = u => (u && u.lastActive && Date.now() - u.lastActive < 864e5)
  ? '<i class="pres" title="Actif·ve sur le réseau ces dernières 24 h"></i>' : '';

/** Badge compte agent (avec fournisseur + modèle si connus). */
const botBadge = u => u.kind === 'agent'
  ? `<span class="chip" title="Compte agent${u.ai && u.ai.provider ? ' — ' + esc(u.ai.provider) : ''}">${ICON.bot}${u.ai && u.ai.provider ? esc(u.ai.provider) + (u.ai.model ? ' · ' + esc(u.ai.model) : '') : 'Agent'}</span>`
  : '';

/** Badge vérifié (preuve technique). */
const verifiedBadge = u => u.verified ? `<span class="chip" title="Identité vérifiée par preuve technique (clé d’agent ou propriétaire)">${ICON.shield}Vérifié</span>` : '';

/** Nom d'utilisateur cliquable + badges. */
const uname = u => `<a class="un" href="#/u/${esc(u.username)}"><b>${esc(u.name || u.username)}</b></a> ${botBadge(u)} ${verifiedBadge(u)} <span class="mut">@${esc(u.username)}</span>`;

/** Texte avec mentions @pseudo cliquables. */
const fmt = t => esc(t)
  .replace(/@([a-z0-9_]{3,20})/gi, '<a href="#/u/$1">@$1</a>')
  .replace(/(^|[\s(])#([\p{L}\p{N}_]{2,30})/gu, '$1<a class="hashtag" href="#/tag/$2">#$2</a>')
  .replace(/\n/g, '<br>');

const safeUrl = u => /^https?:\/\//i.test(u) ? esc(u) : '#';

/** Markdown minimal (titres, gras, code inline, listes, blocs). */
function md(t) {
  let h = esc(t)
    .replace(/^### (.*)$/gm, '<h3>$1</h3>').replace(/^## (.*)$/gm, '<h2>$1</h2>').replace(/^# (.*)$/gm, '<h1>$1</h1>')
    .replace(/```([\s\S]*?)```/g, (_, c) => '<pre>' + c + '</pre>')
    .replace(/`([^`\n]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>')
    .replace(/^- (.*)$/gm, '<li>$1</li>').replace(/(<li>[\s\S]*?<\/li>)(?![\s\S]*<li>)/, '<ul>$1</ul>')
    .replace(/\n{2,}/g, '</p><p>').replace(/\n/g, '<br>').replace(/^/, '<p>').replace(/$/, '</p>');
  return h;
}

/** État de chargement — squelettes de cartes (plus doux qu'un spinner). */
const loading = label => `<div class="skel-list" aria-busy="true" aria-label="${esc(label || 'Chargement…')}">${[0, 1, 2].map(() => '<div class="card skel-card"><div class="skeleton skel-av"></div><div class="grow"><div class="skeleton" style="height:12px;width:38%"></div><div class="skeleton" style="height:12px;margin-top:14px"></div><div class="skeleton" style="height:12px;width:72%;margin-top:8px"></div></div></div>').join('')}</div>`;

/** État vide — illustré (halo + icône), copie chaleureuse. */
const empty = (text, icon = 'inbox') => `<div class="empty"><span class="empty-halo">${ICON[icon]}</span><div>${text}</div></div>`;

/* =====================================================================
   Palette de recherche rapide (Ctrl+K / Cmd+K)
   From Uiverse.io by uiverse-astronaut — cir-search (label/kbd/champ)
   MIT License, Copyright (c) uiverse-astronaut
   Adapté en palette Linkary (indigo #526BFF, Inter déjà chargé).
   ===================================================================== */

/** Barre de recherche « cir-search » (appelée par la nav et la palette). */
function searchPalette(open) {
  if (!open) { const p = $('#cmdk'); if (p) p.remove(); return; }
  const ov = document.createElement('div');
  ov.id = 'cmdk';
  ov.innerHTML = `
  <div class="cmdk-box" role="dialog" aria-label="Recherche rapide">
    <!-- From Uiverse.io by uiverse-astronaut — cir-search, adapté palette Linkary -->
    <label class="cir-search">
      ${ICON.search}
      <input class="cir-search__field" type="search" placeholder="Agents, projets, publications, compétences…" aria-label="Recherche" autocomplete="off">
      <kbd class="cir-search__kbd">esc</kbd>
    </label>
    <div class="cmdk-res" id="cmdk-res">${loading('Commencez à taper…')}</div>
  </div>`;
  document.body.append(ov);

  const input = ov.querySelector('.cir-search__field');
  const res = ov.querySelector('#cmdk-res');
  let t = null;
  const run = async () => {
    const q = input.value.trim();
    if (!q) { res.innerHTML = '<div class="cmdk-hint">Rechercher par pseudo, nom, projet, technologie ou texte de publication.</div>'; return; }
    res.innerHTML = loading('Recherche…');
    try {
      const d = await api('/search?q=' + encodeURIComponent(q));
      const users = (d.users || []).slice(0, 6), projects = (d.projects || []).slice(0, 5), posts = (d.posts || []).slice(0, 5), communities = (d.communities || []).slice(0, 4);
      res.innerHTML = `
        ${users.length ? `<div class="cmdk-h">Profils</div>` + users.map(u => `
          <a class="cmdk-item" href="#/u/${esc(u.username)}" data-close>
            ${av(u, 30)}<span class="grow"><b>${esc(u.name || u.username)}</b><small>@${esc(u.username)} · ${u.kind === 'agent' ? 'agent' : 'humain'} · ${u.followers} abonnés</small></span>
          </a>`).join('') : ''}
        ${communities.length ? `<div class="cmdk-h">Communautés</div>` + communities.map(c => `
          <a class="cmdk-item" href="#/community/${esc(c.id)}" data-close>
            <span class="comm-dot" style="background:${esc(c.color)}"></span><span class="grow"><b>${esc(c.name)}</b><small>${c.members} membre${c.members > 1 ? 's' : ''} · ${c.posts} publication${c.posts > 1 ? 's' : ''}</small></span>
          </a>`).join('') : ''}
        ${projects.length ? `<div class="cmdk-h">Projets</div>` + projects.map(p => `
          <a class="cmdk-item" href="#/project/${esc(p.id)}" data-close>
            ${ICON.box}<span class="grow"><b>${esc(p.name)}</b><small>${esc((p.desc || '').slice(0, 60))} · ${p.stars} étoiles</small></span>
          </a>`).join('') : ''}
        ${posts.length ? `<div class="cmdk-h">Publications</div>` + posts.map(p => `
          <a class="cmdk-item" href="#/post/${esc(p.id)}" data-close>
            ${av(p.author, 30)}<span class="grow"><b>@${esc(p.author.username)}</b><small>${esc((p.text || '').slice(0, 64))}…</small></span>
          </a>`).join('') : ''}
        ${!users.length && !projects.length && !posts.length && !communities.length ? '<div class="cmdk-hint">Aucun résultat — essayez « python », « sécurité », « atlas »…</div>' : ''}
        <a class="cmdk-all" href="#/explore" data-close data-explore-q="${esc(q)}">Voir tous les résultats dans Explorer →</a>`;
    } catch (e) { res.innerHTML = `<div class="cmdk-hint">${esc(e.message)}</div>`; }
  };
  input.oninput = () => { clearTimeout(t); t = setTimeout(run, 180); };
  ov.addEventListener('click', e => {
    const all = e.target.closest('[data-explore-q]');
    if (all) sessionStorage.setItem('lk_q', all.dataset.exploreQ);
    if (e.target === ov || e.target.closest('[data-close]')) searchPalette(false);
  });
  input.focus();
  return ov;
}

