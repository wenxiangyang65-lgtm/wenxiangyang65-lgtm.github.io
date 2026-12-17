'use strict';
const motionButton = document.querySelector('.motion-toggle');
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
let motionPaused = motionPreference.matches;
let collageFrame = 0;
function applyMotion() {
  document.body.classList.toggle('motion-paused', motionPaused);
  motionButton.setAttribute('aria-pressed', String(motionPaused));
  motionButton.textContent = motionPaused ? '开启动效' : '暂停动态';
  document.documentElement.style.scrollBehavior = motionPaused ? 'auto' : 'smooth';
  cancelAnimationFrame(collageFrame);
  const collage = document.querySelector('.opening-board');
  if (collage) collage.style.transform = 'none';
  document.dispatchEvent(new CustomEvent('memoir:motionchange'));
}
motionPreference.addEventListener?.('change', e => { motionPaused = e.matches; applyMotion(); });
motionButton.addEventListener('click', () => { motionPaused = !motionPaused; applyMotion(); });
applyMotion();

const menuButton = document.querySelector('.menu-toggle');
const menu = document.querySelector('#mobile-menu');
function setMenu(open) {
  menu.hidden = !open;
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? '关闭目录' : '打开目录');
  menuButton.querySelector('span').textContent = open ? '－' : '＋';
}
menuButton.addEventListener('click', () => setMenu(menu.hidden));
menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });

const frames = window.MEMOIR_FRAMES;
const lightbox = document.querySelector('#lightbox');
const backgroundDialog = document.querySelector('#background-dialog');
const photoDialog = document.querySelector('#photo-dialog');
const filmDialog = document.querySelector('#film-dialog');
const film = document.querySelector('#full-film');
let activeFrame = 0;
const dialogFocus = new WeakMap();
let pendingSeek = null;
let hdPlayer = null;
let filmInitialized = false;
const filmStatus = document.querySelector('#film-status');
function initializeFilm() {
  if (filmInitialized) {
    hdPlayer?.startLoad(pendingSeek ?? film.currentTime);
    return true;
  }
  filmStatus.hidden = false;
  filmStatus.textContent = '正在加载高清影片…';
  if (/\.mp4(?:[?#]|$)/i.test(film.dataset.src)) {
    film.src = film.dataset.src;
    filmInitialized = true;
    return true;
  }
  if (film.canPlayType('application/vnd.apple.mpegurl')) {
    film.src = film.dataset.src;
    filmInitialized = true;
    return true;
  }
  if (window.Hls?.isSupported()) {
    const player = new window.Hls({
      startPosition: pendingSeek ?? 0,
      maxBufferLength: 30,
      backBufferLength: 30,
      capLevelToPlayerSize: false
    });
    hdPlayer = player;
    filmInitialized = true;
    let recoveryCount = 0;
    player.on(window.Hls.Events.MANIFEST_PARSED, () => {
      seekFilm();
      if (filmDialog.open) film.play().catch(() => {});
    });
    player.on(window.Hls.Events.ERROR, (_, data) => {
      if (!data.fatal) return;
      if (recoveryCount++ < 2) {
        if (data.type === window.Hls.ErrorTypes.NETWORK_ERROR) { player.startLoad(film.currentTime); return; }
        if (data.type === window.Hls.ErrorTypes.MEDIA_ERROR) { player.recoverMediaError(); return; }
      }
      filmStatus.hidden = false;
      filmStatus.textContent = '高清影片加载失败，请关闭后重新打开，或在快手观看。';
      player.destroy();
      hdPlayer = null;
      filmInitialized = false;
    });
    player.loadSource(film.dataset.src);
    player.attachMedia(film);
    return true;
  }
  filmStatus.textContent = '当前浏览器无法播放高清影片，请使用下方的快手入口观看。';
  return false;
}
function openDialog(dialog) {
  if (dialog.open) return;
  const current = document.activeElement;
  const parentDialog = current?.closest?.("dialog");
  dialogFocus.set(dialog, parentDialog ? dialogFocus.get(parentDialog) : current);
  dialog.showModal();
  document.body.classList.add('dialog-open');
  dialog.querySelector('[data-close-dialog]').focus();
}
function displayFrame(index) {
  activeFrame = (index + frames.length) % frames.length;
  const f = frames[activeFrame];
  const im = document.querySelector('#lightbox-image');
  im.src = window.memoirFrameSource(f);
  im.alt = f.name.replace('资料影像_', '');
  document.querySelector('#lightbox-title').textContent = im.alt;
  document.querySelector('#lightbox-time').textContent = f.time;
  document.querySelector('#lightbox-play').dataset.filmTime = String(f.seconds);
  const download = document.querySelector('#lightbox-download');
  download.href = window.memoirFrameSource(f);
  download.download = `${f.name}_${f.time.replace(':', '-')}.webp`;
  document.querySelector('#lightbox-count').textContent = `${String(activeFrame + 1).padStart(2, '0')} / ${frames.length}`;
}
function seekFilm() {
  if (pendingSeek !== null && film.readyState >= 1) {
    try { film.currentTime = pendingSeek; pendingSeek = null; } catch { /* Retry when metadata becomes available. */ }
  }
}
film.addEventListener('loadedmetadata', seekFilm);
film.addEventListener('playing', () => { filmStatus.hidden = true; });
film.addEventListener('waiting', () => { filmStatus.hidden = false; filmStatus.textContent = '正在缓冲高清影片…'; });
film.addEventListener('error', () => {
  if (hdPlayer) return;
  filmStatus.hidden = false;
  filmStatus.textContent = '高清影片加载失败，请关闭后重新打开，或在快手观看。';
  filmInitialized = false;
});
document.addEventListener('click', e => {
  if (e.target.closest('[data-panel="background-dialog"]')) openDialog(backgroundDialog);
  const photo = e.target.closest('[data-photo]');
  if (photo) {
    const image = photo.querySelector('img');
    const full = photoDialog.querySelector('img');
    full.src = image.currentSrc || image.src;
    full.alt = image.alt;
    photoDialog.querySelector('h2').textContent = image.alt;
    openDialog(photoDialog);
  }
  const frame = e.target.closest('[data-seconds]');
  if (frame) {
    const index = frames.findIndex(f => f.seconds === Number(frame.dataset.seconds));
    if (index >= 0) { displayFrame(index); openDialog(lightbox); }
  }
  const play = e.target.closest('[data-play-film]');
  if (play) {
    const requestedTime = play.getAttribute('data-film-time');
    pendingSeek = requestedTime !== null ? Number(requestedTime) : 0;
    if (lightbox.open) lightbox.close();
    const supported = initializeFilm();
    seekFilm();
    openDialog(filmDialog);
    if (supported) film.play().catch(() => {});
  }
  const close = e.target.closest('[data-close-dialog]');
  if (close) close.closest('dialog').close();
});
document.querySelector('.lightbox-prev').addEventListener('click', () => displayFrame(activeFrame - 1));
document.querySelector('.lightbox-next').addEventListener('click', () => displayFrame(activeFrame + 1));
lightbox.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft') { e.preventDefault(); displayFrame(activeFrame - 1); }
  if (e.key === 'ArrowRight') { e.preventDefault(); displayFrame(activeFrame + 1); }
});
for (const dialog of [lightbox, filmDialog, photoDialog, backgroundDialog]) {
  dialog.addEventListener('close', () => {
    const otherDialogOpen = Boolean(document.querySelector('dialog[open]'));
    document.body.classList.toggle('dialog-open', otherDialogOpen);
    if (dialog === filmDialog && !filmDialog.open) {
      film.pause();
      pendingSeek = null;
      if (hdPlayer) hdPlayer.stopLoad();
      else {
        filmInitialized = false;
        film.removeAttribute('src');
        film.load();
      }
    }
    if (!otherDialogOpen) dialogFocus.get(dialog)?.focus({ preventScroll: true });
  });
  dialog.addEventListener('click', e => {
    if (e.target === dialog) {
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
    }
  });
}
let touchX = 0, touchY = 0;
lightbox.addEventListener('touchstart', e => { touchX = e.changedTouches[0].clientX; touchY = e.changedTouches[0].clientY; }, { passive: true });
lightbox.addEventListener('touchend', e => {
  const dx = e.changedTouches[0].clientX - touchX, dy = e.changedTouches[0].clientY - touchY;
  if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy)) displayFrame(activeFrame + (dx < 0 ? 1 : -1));
}, { passive: true });
filmDialog.addEventListener('cancel', () => film.pause());

if ('IntersectionObserver' in window) {
  document.body.classList.add('motion-ready');
  const revealObserver = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) { entry.target.classList.add('revealed'); revealObserver.unobserve(entry.target); }
  }, { threshold: .07, rootMargin: '0px 0px -20px 0px' });
  document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));
}
const chapterSections = [...document.querySelectorAll('[data-memory]')];
const chapterLinks = [...document.querySelectorAll('[data-chapter]')];
let scrollTick = false, lastChapter = '';
function trackReading() {
  const max = document.documentElement.scrollHeight - innerHeight;
  document.body.classList.toggle('past-opening', scrollY >= hero.offsetHeight);
  document.querySelector('.reading-progress i').style.transform = `scaleX(${max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0})`;
  let current = '';
  for (const section of chapterSections) if (section.getBoundingClientRect().top < innerHeight * .43) current = section.id;
  if (current && current !== lastChapter) {
    lastChapter = current;
    for (const link of chapterLinks) {
      const active = link.dataset.chapter === current;
      link.setAttribute('aria-current', String(active));
      if (active && innerWidth < 761) {
        const nav = link.parentElement;
        nav.scrollTo({ left: link.offsetLeft - nav.clientWidth / 2 + link.clientWidth / 2, behavior: motionPaused ? 'auto' : 'smooth' });
      }
    }
  }
  scrollTick = false;
}
addEventListener('scroll', () => { if (!scrollTick) { requestAnimationFrame(trackReading); scrollTick = true; } }, { passive: true });
addEventListener('resize', trackReading, { passive: true });
const hero = document.querySelector('#top'), collage = document.querySelector('.opening-board');
trackReading();
hero.addEventListener('pointermove', e => {
  if (motionPaused || e.pointerType !== 'mouse' || innerWidth < 1100) return;
  cancelAnimationFrame(collageFrame);
  collageFrame = requestAnimationFrame(() => {
    const r = hero.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    collage.style.transform = `translate(${x * 4}px,${y * 3}px)`;
  });
});
hero.addEventListener('pointerleave', () => { cancelAnimationFrame(collageFrame); collage.style.transform = 'none'; });
const count = document.querySelector('[data-count]');
if ('IntersectionObserver' in window) {
  const counterObserver = new IntersectionObserver(entries => {
    if (entries.some(e => e.isIntersecting)) {
      counterObserver.disconnect();
      if (motionPaused) return;
      const start = performance.now();
      function step(now) {
        const p = Math.min((now - start) / 900, 1);
        count.textContent = (900.3 * (1 - Math.pow(1 - p, 3))).toFixed(1);
        if (p < 1 && !motionPaused) requestAnimationFrame(step); else count.textContent = '900.3';
      }
      requestAnimationFrame(step);
    }
  }, { threshold: .7 });
  counterObserver.observe(count);
}
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !menu.hidden) { setMenu(false); menuButton.focus(); }
});

// Only confirmed credit information is shown. Empty fields remain editable.
const credit = window.MEMOIR_CREDIT || {};
const roles = Array.isArray(credit.roles) ? credit.roles.filter(Boolean).join(' · ') : '';
if (credit.name || roles) {
  document.querySelector('.project-credit').hidden = false;
  document.querySelector('#project-role').textContent = roles;
  document.querySelector('#project-credit-name').textContent = credit.name || '';
  document.querySelector('#creator').hidden = false;
  document.querySelector('#creator-title').textContent = credit.name || '创作职责';
  document.querySelector('#creator-role').textContent = roles;
  if (credit.contactUrl && /^(https?:\/\/|mailto:|tel:)/i.test(credit.contactUrl)) {
    const contact = document.querySelector('#creator-contact');
    contact.hidden = false; contact.href = credit.contactUrl; contact.textContent = credit.contactLabel || '联系作者';
  }
}
