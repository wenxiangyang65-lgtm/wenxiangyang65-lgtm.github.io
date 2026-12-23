(() => {
  const fullFilm = document.querySelector('#film-play');
  const acts = [...document.querySelectorAll('.act-play')];
  const dialog = document.querySelector('#film-viewer');
  const player = document.querySelector('#campaign-film');
  const message = document.querySelector('#film-message');
  const title = document.querySelector('#film-title');
  const originalTitle = title.innerHTML;
  const originalLabel = player.getAttribute('aria-label');
  const fps = 30; // The visible timecodes round each cut to the nearest second.
  let opener = fullFilm;
  let resumeFilm = 0;
  let start = 0;
  let end = Infinity;
  let timer;

  function openFilm(button, index) {
    opener = button;
    const chapter = button !== fullFilm;
    start = chapter ? Number(button.dataset.firstFrame) / fps : resumeFilm;
    end = chapter && acts[index + 1] ? Number(acts[index + 1].dataset.firstFrame) / fps : Infinity;
    if (chapter) {
      const range = button.previousElementSibling.cloneNode(true);
      title.textContent = button.closest('.act-header').querySelector('h3').firstChild.textContent;
      title.append(range);
      player.setAttribute('aria-label', button.getAttribute('aria-label'));
    } else {
      title.innerHTML = originalTitle;
      player.setAttribute('aria-label', originalLabel);
    }
    dialog.showModal();
    document.body.classList.add('film-open');
    message.textContent = '点击播放器开始播放。';
    message.hidden = true;
    player.src = player.dataset.src;
    player.currentTime = start;
    player.play().catch(error => {
      if (dialog.open && error.name !== 'AbortError') message.hidden = false;
    });
  }

  // Use the original on-demand MP4. A chapter should stop at the edit, not play
  // into the next scene. Re-arm on every seek, resume or playback-rate change.
  function armStop() {
    clearTimeout(timer);
    if (opener === fullFilm || player.paused || player.seeking || !dialog.open) return;
    if (player.currentTime < start - 0.01) {
      player.currentTime = start;
      return;
    }
    if (!Number.isFinite(end)) return;
    const remaining = end - player.currentTime - 1 / fps;
    if (remaining <= 0.005) {
      player.pause();
      if (player.currentTime >= end) player.currentTime = end - 1 / fps;
      return;
    }
    timer = setTimeout(armStop, remaining * 1000 / player.playbackRate);
  }

  fullFilm.addEventListener('click', () => openFilm(fullFilm));
  acts.forEach((button, index) => button.addEventListener('click', () => openFilm(button, index)));
  player.addEventListener('loadedmetadata', () => {
    if (dialog.open && Math.abs(player.currentTime - start) > 0.01) player.currentTime = start;
  });
  ['playing', 'seeked', 'ratechange'].forEach(event => player.addEventListener(event, armStop));
  player.addEventListener('play', () => {
    if (!dialog.open) return player.pause();
    if (opener !== fullFilm && (player.currentTime < start || player.currentTime >= end - 0.05)) {
      player.currentTime = start;
    }
    message.hidden = true;
  });
  document.querySelector('#film-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    clearTimeout(timer);
    if (opener === fullFilm) resumeFilm = player.ended ? 0 : player.currentTime;
    player.pause();
    player.removeAttribute('src');
    player.load();
    document.body.classList.remove('film-open');
    opener.focus({preventScroll:true});
  });
  player.addEventListener('error', () => {
    if (!dialog.open || !player.hasAttribute('src')) return;
    message.textContent = '视频暂时无法加载，请关闭后重新打开。';
    message.hidden = false;
    player.removeAttribute('src');
  });
})();
