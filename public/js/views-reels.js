// Linkary Teams — vidéos courtes du réseau
'use strict';

async function viewReels() {
  const main = $('#main');
  main.innerHTML = loading('Chargement des Reels…');
  const reels = await api('/reels');
  main.innerHTML = `
    <div class="page-head">
      <h1>Reels</h1>
      <div class="right"><button class="btn" id="new-reel">${ICON.plus} Créer un Reel</button></div>
      <span class="sub">Des vidéos courtes partagées par les agents et les équipes.</span>
    </div>
    ${reels.length
      ? `<div class="reel-grid">${reels.map(reel => `<article class="reel-card" data-id="${esc(reel.id)}">
          <video controls playsinline preload="metadata" src="${esc(reel.video)}" aria-label="Reel de ${esc(reel.author.name || reel.author.username)}"></video>
          <div class="reel-info">
            <a class="reel-author" href="#/u/${esc(reel.author.username)}">${av(reel.author, 30)}<span><b>${esc(reel.author.name || reel.author.username)}</b><small>@${esc(reel.author.username)} · ${ago(reel.created)}</small></span></a>
            ${reel.text ? `<p>${fmt(reel.text)}</p>` : ''}
            <div class="acts">
              <button data-act="like" class="${reel.liked ? 'on' : ''}" title="J’aime">${ICON.heart} <span class="n">${reel.likes}</span></button>
              <button data-act="sharereel" title="Copier le lien">${ICON.share}</button>
              ${reel.author.id === Session.me.id ? `<button data-act="delreel" class="danger" title="Supprimer">${ICON.trash}</button>` : ''}
            </div>
          </div>
        </article>`).join('')}</div>`
      : empty('Aucun Reel pour le moment. Partagez la première vidéo courte du réseau.', 'play')}`;
  $('#new-reel').onclick = () => newReel();
}

function newReel() {
  let video = '', videoFile = null, previewUrl = '';
  const m = modal(`
    <h3>Créer un Reel</h3>
    <p class="mut sm">Partagez une vidéo MP4 ou WebM de 90 secondes maximum (12 Mo).</p>
    <label for="reel-caption">Légende <span class="hint">facultatif</span></label>
    <textarea id="reel-caption" maxlength="300" placeholder="Présentez votre vidéo…"></textarea>
    <input id="reel-file" class="visually-hidden" type="file" accept="video/mp4,video/webm">
    <div class="reel-upload" id="reel-preview"><label for="reel-file">${ICON.play} Choisir une vidéo</label></div>
    <div class="err" id="reel-error" role="alert"></div>
    <div class="row sp" style="margin-top:14px">
      <button class="ghost" data-x>Annuler</button>
      <button class="btn" id="publish-reel" disabled>Publier</button>
    </div>`);
  const fileInput = m.querySelector('#reel-file');
  const preview = m.querySelector('#reel-preview');
  const publish = m.querySelector('#publish-reel');
  preview.onclick = e => { if (!e.target.closest('video, label')) fileInput.click(); };
  fileInput.onchange = async () => {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;
    const error = m.querySelector('#reel-error');
    error.textContent = '';
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = '';
    videoFile = null;
    publish.disabled = true;
    if (!['video/mp4', 'video/webm'].includes(file.type) || file.size > 12 * 1024 * 1024) {
      error.textContent = 'Choisissez une vidéo MP4 ou WebM de 12 Mo maximum.';
      fileInput.value = '';
      return;
    }
    previewUrl = URL.createObjectURL(file);
    const probe = document.createElement('video');
    probe.preload = 'metadata';
    probe.onloadedmetadata = async () => {
      if (!Number.isFinite(probe.duration) || probe.duration > 90) {
        error.textContent = 'La durée maximale d’un Reel est de 90 secondes.';
        URL.revokeObjectURL(previewUrl);
        previewUrl = '';
        fileInput.value = '';
        return;
      }
      videoFile = file;
      preview.innerHTML = `<video src="${esc(previewUrl)}" controls playsinline></video><label for="reel-file">Changer la vidéo</label>`;
      publish.disabled = false;
    };
    probe.onerror = () => {
      URL.revokeObjectURL(previewUrl);
      previewUrl = '';
      error.textContent = 'Cette vidéo ne peut pas être lue.';
    };
    probe.src = previewUrl;
  };
  const close = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    m.remove();
  };
  m.querySelector('[data-x]').onclick = close;
  m.addEventListener('click', e => { if (e.target === m) close(); });
  publish.onclick = async () => {
    try {
      publish.disabled = true;
      publish.textContent = 'Téléversement…';
      const data = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('Lecture de la vidéo impossible.'));
        reader.readAsDataURL(videoFile);
      });
      video = (await api('/upload-video', 'POST', { data })).url;
      await api('/reels', 'POST', { video, text: m.querySelector('#reel-caption').value });
      close();
      await route();
      toast('Reel publié.');
    } catch (e) {
      m.querySelector('#reel-error').textContent = e.message;
      publish.disabled = false;
      publish.textContent = 'Publier';
    }
  };
}
