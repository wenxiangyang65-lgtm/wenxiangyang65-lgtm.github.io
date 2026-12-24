/* The original catalog data drives the type index, disc art and project links. */
window.createPortfolioDirectory = function ({projects, filmPreview, reduced, restoreProjectGallery}) {
  const groups = [
    {id: 'integrated', name: '品牌整合与营销设计'},
    {id: 'film', name: 'AI 创意影像与人物叙事'},
    {id: 'operations', name: '运营视觉与节点传播'},
    {id: 'explore', name: '个人设计探索'}
  ];
  const items = projects.flatMap(parent => (parent.catalogItems || []).map(item => ({
    ...item,
    cover: item.image,
    isCard: item.image === parent.card,
    films: item.filmFirst ? parent.films : null
  })));
  const index = document.querySelector('#catalog-index');
  const directory = document.querySelector('#catalog-folders');
  const gallery = document.querySelector('#catalog-gallery');
  const filmDialog = document.querySelector('#catalog-film-dialog');
  const root = document.documentElement;
  const stage = gallery.querySelector('.gallery-stage');
  const artworks = gallery.querySelector('.gallery-artworks');
  const codeTrail = gallery.querySelector('.gallery-code-trail');
  const indexTrail = document.createElement('div');
  indexTrail.className = 'gallery-code-trail directory-code-trail';
  indexTrail.setAttribute('aria-hidden', 'true');
  document.body.append(indexTrail);
  const galleryTrailPointer = {trailX: null, trailY: null, time: 0};
  const indexTrailPointer = {trailX: null, trailY: null, time: 0};
  const title = gallery.querySelector('.gallery-title');
  const count = gallery.querySelector('.gallery-count');
  const openLink = gallery.querySelector('.gallery-open');
  const back = gallery.querySelector('.gallery-back');
  const status = document.querySelector('#directory-status');
  const storageKey = 'portfolio-category-directory';
  const buttons = new Map();
  const number = n => String(n).padStart(2, '0');
  let group = null;
  let discs = [];
  let selected = 0;
  let openTimer = 0;
  let wheelTime = -Infinity;
  let wheelDistance = 0;
  let wheelDirection = 0;
  let wheelStepped = false;
  let drag = null;
  let tilt = null;
  let suppressClickUntil = 0;
  let trailIndex = 0;
  const trailGlyphs = ['01{0}', '1/010', '[10]', '20/1', '{011}', '0]101'];

  function remember() {
    try {
      if (!group) sessionStorage.removeItem(storageKey);
      else sessionStorage.setItem(storageKey, JSON.stringify({open: group.id, item: discs[selected]?.item.id}));
    } catch {}
  }

  function openProject(event, item, trigger) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
        event.shiftKey || event.altKey) return;
    event.preventDefault();
    remember();
    if (filmPreview.open(item, trigger)) {
      syncDiscMotion();
      return;
    }
    if (!reduced.matches) {
      document.querySelector('.transition-curtain img').src = item.cover;
      document.body.classList.add('is-opening');
      setTimeout(() => { location.href = item.entry; }, 180);
    } else location.href = item.entry;
  }

  function createDisc(item, position) {
    const link = document.createElement('a');
    link.className = 'gallery-disc';
    link.href = item.entry;
    link.draggable = false;
    link.hidden = true;
    const art = document.createElement('span');
    art.className = 'gallery-disc-art';
    if (item.isCard) art.classList.add('is-card');
    const image = document.createElement('img');
    image.alt = '';
    image.decoding = 'async';
    image.draggable = false;
    if (Array.isArray(item.imageFocus) && item.imageFocus.length === 2) {
      image.style.objectPosition = item.imageFocus.map(value => Math.max(0, Math.min(100, value)) + '%').join(' ');
    }
    art.append(image);
    let video;
    if (item.coverVideo) {
      video = document.createElement('video');
      video.className = 'gallery-disc-motion';
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      video.preload = 'none';
      video.setAttribute('aria-hidden', 'true');
      video.style.objectPosition = image.style.objectPosition;
      video.addEventListener('playing', () => video.classList.add('is-playing'));
      video.addEventListener('error', () => video.classList.remove('is-playing'));
      art.append(video);
    }
    const rim = document.createElement('span');
    rim.className = 'gallery-disc-rim';
    rim.setAttribute('aria-hidden', 'true');
    const body = document.createElement('span');
    body.className = 'gallery-disc-body';
    body.append(rim, art);
    link.append(body);
    link.addEventListener('click', event => {
      if (performance.now() < suppressClickUntil) {
        event.preventDefault();
        return;
      }
      if (position !== selected && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
        event.preventDefault();
        select(position);
        link.focus({preventScroll: true});
      } else openProject(event, item, link);
    });
    return {item, link, image, video};
  }

  function syncDiscMotion() {
    const canPlay = !gallery.hidden && !document.hidden && !reduced.matches && !filmDialog.open;
    for (const {item, link, video} of discs) {
      if (!video) continue;
      if (canPlay && !link.hidden) {
        if (!video.hasAttribute('src')) video.src = item.coverVideo;
        if (video.paused) video.play().catch(() => {});
        continue;
      }
      video.pause();
      video.classList.remove('is-playing');
      if ((gallery.hidden || link.hidden) && video.hasAttribute('src')) {
        video.removeAttribute('src');
        video.load();
      }
    }
  }

  function select(position, announce = true) {
    clearDiscTilt();
    const length = discs.length;
    if (!length) return;
    selected = (position + length) % length;
    const previous = length === 2 ? selected - 1 : (selected - 1 + length) % length;
    const next = length === 2 ? selected + 1 : (selected + 1) % length;
    discs.forEach(({item, link, image}, i) => {
      const slot = i === selected ? 'active' : i === previous ? 'previous' : i === next ? 'next' : '';
      link.hidden = !slot;
      if (!slot) return;
      link.dataset.slot = slot;
      if (!image.hasAttribute('src')) image.src = item.cover;
      link.setAttribute('aria-label', i === selected ? `打开${item.title}` : `切换至${item.title}`);
      if (i === selected && item.films?.length) link.setAttribute('aria-haspopup', 'dialog');
      else link.removeAttribute('aria-haspopup');
    });
    syncDiscMotion();

    const {item} = discs[selected];
    count.textContent = `${number(selected + 1)} / ${number(length)}`;
    title.textContent = item.title;
    openLink.href = item.entry;
    openLink.textContent = item.films?.length ? '观看影片 ↗' : '查看项目 ↗';
    if (item.films?.length) openLink.setAttribute('aria-haspopup', 'dialog');
    else openLink.removeAttribute('aria-haspopup');
    if (announce) {
      status.textContent = `${count.textContent} · ${item.title}`;
      remember();
    }
  }

  const routeFor = entry => '#gallery-' + entry.id;

  function renderArtworkSections(entries) {
    for (const entry of entries) {
      const section = document.createElement('section');
      section.className = 'gallery-artwork-section';
      const heading = document.createElement('h4');
      heading.textContent = entry.title;
      const grid = document.createElement('div');
      grid.className = 'gallery-artwork-grid';
      for (const {src, alt, width, height} of entry.artwork) {
        const image = document.createElement('img');
        image.alt = alt;
        image.width = width;
        image.height = height;
        image.loading = 'lazy';
        image.decoding = 'async';
        image.src = src;
        grid.append(image);
      }
      section.append(heading);
      if (entry.credit) {
        const credit = document.createElement('p');
        credit.className = 'gallery-artwork-credit';
        credit.textContent = '个人创作　—　' + entry.credit;
        section.append(credit);
      }
      section.append(grid);
      artworks.append(section);
    }
  }

  function showGallery(nextGroup, itemId = null, animate = false) {
    const projectsInGroup = items.filter(item => item.group === nextGroup.id);
    if (!projectsInGroup.length) return;
    group = nextGroup;
    const imageGallery = group.id === 'explore';
    gallery.classList.toggle('is-image-gallery', imageGallery);
    artworks.hidden = !imageGallery;
    gallery.querySelector('#gallery-category').textContent = group.name;
    gallery.hidden = false;
    root.classList.add('catalog-gallery-open');
    buttons.get(group.id).setAttribute('aria-expanded', 'true');
    if (imageGallery) {
      renderArtworkSections(projectsInGroup);
      gallery.scrollTop = 0;
      remember();
      gallery.focus({preventScroll: true});
      return;
    }
    discs = projectsInGroup.map(createDisc);
    wheelTime = -Infinity;
    stage.replaceChildren(...discs.map(disc => disc.link));
    select(Math.max(0, discs.findIndex(disc => disc.item.id === itemId)));
    gallery.classList.toggle('is-entering', animate && !reduced.matches);
    back.focus({preventScroll: true});
  }

  function hideGallery() {
    if (!group) return;
    buttons.get(group.id).setAttribute('aria-expanded', 'false');
    group = null;
    gallery.hidden = true;
    syncDiscMotion();
    discs = [];
    clearDiscTilt();
    gallery.classList.remove('is-entering');
    artworks.replaceChildren();
    stage.replaceChildren();
    codeTrail.replaceChildren();
    indexTrail.replaceChildren();
    drag = null;
    stage.classList.remove('is-dragging');
    stage.style.removeProperty('--drag-x');
    root.classList.remove('catalog-gallery-open');
    if (filmDialog.open) filmDialog.close();
  }

  function openGroup(nextGroup, button) {
    if (openTimer || group) return;
    function enter() {
      openTimer = 0;
      button.classList.remove('is-dissolving');
      history.pushState(history.state, '', routeFor(nextGroup));
      showGallery(nextGroup, null, true);
    }
    if (reduced.matches) enter();
    else {
      button.classList.add('is-dissolving');
      openTimer = setTimeout(enter, 240);
    }
  }

  const hoverGlyphs = '01{10}/01[0]';
  const codeStrip = hoverGlyphs.repeat(2);
  const fragmentOffsets = [
    [-.45, -.39], [.11, -.57], [.46, .17], [-.3, .4], [.13, .46],
    [.42, -.28], [-.58, -.04], [-.08, .09], [.25, -.11]
  ];
  function categoryButton(labelText, i) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'catalog-category';
    button.setAttribute('aria-label', labelText);
    const label = document.createElement('span');
    label.className = 'catalog-category-label';
    label.setAttribute('aria-hidden', 'true');
    const ordinal = document.createElement('span');
    ordinal.className = 'catalog-category-number';
    label.append(ordinal);
    Array.from(labelText).forEach((character, position) => {
      if (character === ' ') {
        label.append(character);
        return;
      }
      const letter = document.createElement('span');
      letter.className = 'catalog-category-letter';
      letter.textContent = character;
      letter.style.setProperty('--resolve-delay', `${30 + 24 * position}ms`);
      const wide = character.codePointAt(0) > 127;
      fragmentOffsets.slice(0, wide ? fragmentOffsets.length : 5).forEach(([x, y], index) => {
        const fragment = document.createElement('span');
        fragment.className = 'catalog-category-code';
        const start = (position * 3 + i + index * 5) % hoverGlyphs.length;
        fragment.dataset.code = codeStrip.slice(start, start + 1 + (position + index) % 3);
        const spreadX = (x + (Math.random() - .5) * .24) * (wide ? 1 : .6);
        const spreadY = y + (Math.random() - .5) * .24;
        fragment.style.setProperty('--code-x', `${spreadX.toFixed(2)}em`);
        fragment.style.setProperty('--code-y', `${spreadY.toFixed(2)}em`);
        fragment.style.setProperty('--code-angle', `${Math.round(Math.random() * 36 - 18)}deg`);
        letter.append(fragment);
      });
      (position < 2 ? ordinal : label).append(letter);
    });
    const bits = document.createElement('span');
    bits.className = 'catalog-category-bits';
    bits.textContent = `${number(i + 1)} / 0101 { 01 } · 1010`;
    bits.setAttribute('aria-hidden', 'true');
    button.append(label, bits);
    return button;
  }

  groups.forEach((entry, i) => {
    const button = categoryButton(`${number(i + 1)} ${entry.name}`, i);
    button.id = 'folder-' + entry.id;
    button.setAttribute('aria-controls', gallery.id);
    button.setAttribute('aria-expanded', 'false');
    button.addEventListener('click', () => openGroup(entry, button));
    directory.append(button);
    buttons.set(entry.id, button);
  });
  const resumeButton = categoryButton(`${number(groups.length + 1)} 简历`, groups.length);
  resumeButton.dataset.resumeOpen = '';
  resumeButton.setAttribute('aria-haspopup', 'dialog');
  resumeButton.setAttribute('aria-controls', 'resume-dialog');
  directory.append(resumeButton);

  directory.addEventListener('pointermove', event => {
    if (event.pointerType === 'mouse' && directory.dataset.markerInput !== 'pointer') {
      directory.dataset.markerInput = 'pointer';
    }
  });
  directory.addEventListener('focusin', event => {
    if (event.target.matches('.catalog-category:focus-visible')) {
      directory.dataset.markerInput = 'keyboard';
    }
  });
  function updateTouchMarker(event) {
    if (event.pointerType !== 'touch' || !event.isPrimary) return;
    const button = event.target.closest('.catalog-category');
    button?.classList.toggle('is-touch-pressed', event.type === 'pointerdown');
  }
  for (const event of ['pointerdown', 'pointerup', 'pointercancel']) {
    directory.addEventListener(event, updateTouchMarker);
  }

  document.querySelector('#directory-total').textContent = `${number(groups.length)} DIRECTIONS / ${items.length} WORKS`;

  function returnToIndex() {
    if (!group) return;
    const button = buttons.get(group.id);
    history.replaceState(history.state, '', '#' + index.id);
    hideGallery();
    remember();
    index.scrollIntoView({block: 'start', behavior: 'instant'});
    button.focus({preventScroll: true});
  }

  back.addEventListener('click', returnToIndex);
  gallery.addEventListener('keydown', event => {
    if (event.key === 'Escape') returnToIndex();
  });
  gallery.addEventListener('wheel', event => {
    if (!discs.length || event.ctrlKey) return;
    const delta = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
    if (!delta) return;
    event.preventDefault();
    const now = performance.now();
    const direction = Math.sign(delta);
    if (now - wheelTime > 145 || direction !== wheelDirection) {
      wheelDistance = 0;
      wheelStepped = false;
    }
    wheelTime = now;
    wheelDirection = direction;
    if (wheelStepped) return;
    wheelDistance += Math.abs(delta) * (event.deltaMode ? 24 : 1);
    if (wheelDistance < 42) return;
    wheelStepped = true;
    select(selected + direction);
  }, {passive: false});

  gallery.addEventListener('animationend', event => {
    if (event.animationName === 'disc-arrive') gallery.classList.remove('is-entering');
  });
  gallery.querySelector('.gallery-previous').addEventListener('click', () => select(selected - 1));
  gallery.querySelector('.gallery-next').addEventListener('click', () => select(selected + 1));
  openLink.addEventListener('click', event => openProject(event, discs[selected].item, openLink));
  stage.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    select(selected + (['ArrowRight', 'ArrowDown'].includes(event.key) ? 1 : -1));
    stage.focus({preventScroll: true});
  });

  function clearDiscTilt() {
    if (!tilt) return;
    tilt.disc.classList.remove('is-tilting');
    for (const axis of ['pitch', 'yaw', 'roll']) tilt.disc.style.removeProperty('--hover-' + axis);
    tilt = null;
  }

  function tiltDisc(disc, event, held = false) {
    if (reduced.matches || gallery.classList.contains('is-entering')) return;
    if (!disc || disc.hidden) {
      clearDiscTilt();
      return;
    }
    // Keep the original pointer area stable while the disc rotates underneath it.
    const rect = tilt?.disc === disc ? tilt.bounds : disc.getBoundingClientRect();
    const x = 2 * (event.clientX - rect.left) / rect.width - 1;
    const y = 2 * (event.clientY - rect.top) / rect.height - 1;
    if (!held && Math.hypot(x, y) > 1.08) {
      clearDiscTilt();
      return;
    }
    if (tilt?.disc !== disc) {
      clearDiscTilt();
      tilt = {disc, bounds: rect};
      disc.classList.add('is-tilting');
    }
    const horizontal = Math.max(-1, Math.min(1, x));
    const vertical = Math.max(-1, Math.min(1, y));
    const strength = held ? 1.6 : 1;
    disc.style.setProperty('--hover-pitch', `${(-vertical * 14 * strength).toFixed(2)}deg`);
    disc.style.setProperty('--hover-yaw', `${(horizontal * 16 * strength).toFixed(2)}deg`);
    disc.style.setProperty('--hover-roll', `${(horizontal * 5 * strength).toFixed(2)}deg`);
  }

  stage.addEventListener('pointerleave', () => {
    if (!drag) clearDiscTilt();
  });
  reduced.addEventListener('change', () => {
    clearDiscTilt();
    codeTrail.replaceChildren();
    indexTrail.replaceChildren();
  });

  function drawCodeTrail(event, track = drag, layer = codeTrail) {
    if (reduced.matches || !track) return;
    if (track.trailX === null) {
      track.trailX = event.clientX;
      track.trailY = event.clientY;
      return;
    }
    const now = performance.now();
    if (now - (track.time || 0) < 30) return;
    const dx = event.clientX - track.trailX;
    const dy = event.clientY - track.trailY;
    const distance = Math.hypot(dx, dy);
    if (distance < .75) return;
    const count = Math.min(4, Math.max(1, Math.ceil(distance / 14)));
    const ux = dx / distance;
    const uy = dy / distance;
    const bounds = layer.getBoundingClientRect();
    for (let i = 0; i < count; i++) {
      const index = trailIndex++;
      const offset = ((index * 7) % 19) - 9;
      const fraction = (i + 1) / (count + 1);
      const glyph = document.createElement('span');
      glyph.textContent = trailGlyphs[index % trailGlyphs.length];
      glyph.style.setProperty('--trail-x', `${track.trailX + dx * fraction - uy * offset - bounds.left}px`);
      glyph.style.setProperty('--trail-y', `${track.trailY + dy * fraction + ux * offset - bounds.top}px`);
      glyph.style.setProperty('--trail-dx', `${-ux * 27 - uy * offset}px`);
      glyph.style.setProperty('--trail-dy', `${-uy * 27 + ux * offset}px`);
      const angle = Math.random() * 360 - 180;
      glyph.style.setProperty('--trail-size', `${(6 + Math.random() * 2).toFixed(2)}px`);
      glyph.style.setProperty('--trail-angle', `${angle.toFixed(1)}deg`);
      glyph.style.setProperty('--trail-angle-end', `${(angle + Math.random() * 70 - 35).toFixed(1)}deg`);
      glyph.addEventListener('animationend', () => glyph.remove(), {once: true});
      if (layer.childElementCount >= 24) layer.firstElementChild.remove();
      layer.append(glyph);
      setTimeout(() => glyph.remove(), 900);
    }
    track.trailX = event.clientX;
    track.trailY = event.clientY;
    track.time = now;
  }

  function resetTrails() {
    for (const track of [galleryTrailPointer, indexTrailPointer]) {
      track.trailX = null;
      track.trailY = null;
      track.time = 0;
    }
    codeTrail.replaceChildren();
    indexTrail.replaceChildren();
  }
  window.addEventListener('blur', resetTrails);
  document.addEventListener('visibilitychange', () => { if (document.hidden) resetTrails(); });
  reduced.addEventListener('change', resetTrails);

  for (const [surface, track, layer] of [[gallery, galleryTrailPointer, codeTrail], [index, indexTrailPointer, indexTrail]]) {
    surface.addEventListener('pointermove', event => {
      if (track === galleryTrailPointer && !discs.length) return;
      if (event.pointerType === 'mouse' || event.pointerType === 'pen') drawCodeTrail(event, track, layer);
    }, {passive: true});
    surface.addEventListener('pointerleave', () => { track.trailX = null; });
  }
  index.addEventListener('touchstart', event => {
    indexTrailPointer.trailX = event.touches[0]?.clientX ?? null;
    indexTrailPointer.trailY = event.touches[0]?.clientY ?? null;
  }, {passive: true});
  index.addEventListener('touchmove', event => {
    if (event.touches.length === 1) drawCodeTrail(event.touches[0], indexTrailPointer, indexTrail);
  }, {passive: true});
  for (const type of ['touchend', 'touchcancel']) {
    index.addEventListener(type, () => { indexTrailPointer.trailX = null; }, {passive: true});
  }

  stage.addEventListener('pointerdown', event => {
    if (drag || event.button !== 0 || !event.isPrimary) return;
    const disc = reduced.matches ? null : event.target.closest('.gallery-disc');
    drag = {id: event.pointerId, x: event.clientX, y: event.clientY,
      trailX: event.clientX, trailY: event.clientY, disc, intent: null};
    if (!disc) clearDiscTilt();
    else if (event.pointerType !== 'mouse') tiltDisc(disc, event);
  });
  stage.addEventListener('pointermove', event => {
    if (!drag) {
      if (event.pointerType === 'mouse') tiltDisc(event.target.closest('.gallery-disc'), event);
      return;
    }
    if (drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.intent) {
      const horizontal = Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.15;
      const swipe = horizontal && (!drag.disc || event.pointerType === 'touch');
      const tilt = drag.disc && (event.pointerType === 'touch'
        ? Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)
        : Math.hypot(dx, dy) > 5);
      if (!swipe && !tilt) return;
      drag.intent = swipe ? 'browse' : 'tilt';
      if (swipe) clearDiscTilt();
      stage.setPointerCapture(event.pointerId);
      stage.classList.add('is-dragging');
    }
    if (event.pointerType !== 'mouse') drawCodeTrail(event);
    if (drag.intent === 'tilt') tiltDisc(drag.disc, event, true);
    else stage.style.setProperty('--drag-x', `${Math.max(-100, Math.min(100, dx * .45))}px`);
  });
  function endDrag(event) {
    if (drag?.id !== event.pointerId) return;
    if (drag.intent) {
      suppressClickUntil = performance.now() + 250;
      const dx = event.clientX - drag.x;
      if (drag.intent === 'browse' && event.type === 'pointerup' && Math.abs(dx) > 36) select(selected + (dx < 0 ? 1 : -1));
    }
    drag = null;
    clearDiscTilt();
    stage.classList.remove('is-dragging');
    stage.style.removeProperty('--drag-x');
  }
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);
  stage.addEventListener('lostpointercapture', event => {
    if (event.target === stage) endDrag(event);
  });

  function restore(allowProjectReturn = false) {
    document.body.classList.remove('is-opening');
    clearTimeout(openTimer);
    openTimer = 0;
    directory.querySelector('.is-dissolving')?.classList.remove('is-dissolving');
    let saved = null;
    try { saved = JSON.parse(sessionStorage.getItem(storageKey)); } catch {}
    const legacyIpRoute = location.hash === '#gallery-ip';
    const hash = legacyIpRoute ? '#gallery-operations' : location.hash;
    const savedGroup = saved?.open === 'ip' ? 'operations' : saved?.open;
    const route = groups.find(entry => hash === routeFor(entry));
    if (route) {
      if (legacyIpRoute) history.replaceState(history.state, '', hash);
      if (group?.id !== route.id) {
        let item = savedGroup === route.id ? saved.item : null;
        if (legacyIpRoute && saved?.open !== 'ip') item = 'service-ip';
        hideGallery();
        showGallery(route, item);
      }
      return;
    }
    if (group) {
      hideGallery();
      return;
    }
    if (location.hash === '#catalog' && allowProjectReturn) {
      const previous = groups.find(entry => entry.id === savedGroup);
      if (previous) {
        history.replaceState(history.state, '', routeFor(previous));
        showGallery(previous, saved.item);
      }
    }
  }
  document.addEventListener('visibilitychange', syncDiscMotion);
  reduced.addEventListener('change', syncDiscMotion);
  filmDialog.addEventListener('close', syncDiscMotion);
  window.addEventListener('pageshow', () => {
    restore();
    syncDiscMotion();
  });
  window.addEventListener('hashchange', () => restore());
  restore(restoreProjectGallery);
  return {restore};
};
