const AUTOPLAY_MS = 6000;

function decorateEyebrow(container) {
  const first = container.firstElementChild;
  if (!first || first.tagName !== 'P') return;
  const next = first.nextElementSibling;
  if (!next || !/^H[1-3]$/.test(next.tagName)) return;
  const text = first.textContent.trim();
  if (!text || text.length >= 60 || first.querySelector('a, picture, img')) return;
  first.classList.add('eyebrow');
}

function createButton(className, label, html = '') {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.setAttribute('aria-label', label);
  button.innerHTML = html;
  return button;
}

const CHEVRON_LEFT = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>';
const CHEVRON_RIGHT = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>';
const ICON_PAUSE = '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14"/><rect x="14" y="5" width="4" height="14"/></svg>';
const ICON_PLAY = '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5v14l12-7z"/></svg>';

/**
 * Builds one slide from an authored row.
 * @param {Element} row authored row
 * @param {number} index slide index
 * @param {number} total slide count
 * @returns {Element|null}
 */
function buildSlide(row, index, total) {
  const picture = row.querySelector('picture');
  const slide = document.createElement('div');
  slide.className = 'carousel-slide';
  slide.dataset.index = index;
  slide.setAttribute('role', 'group');
  slide.setAttribute('aria-roledescription', 'slide');
  slide.setAttribute('aria-label', `${index + 1} of ${total}`);

  if (picture) {
    const parent = picture.parentElement;
    const media = document.createElement('div');
    media.className = 'carousel-slide-media';
    media.append(picture);
    if (parent && parent.tagName === 'P' && !parent.textContent.trim() && !parent.children.length) {
      parent.remove();
    }
    slide.append(media);
  }

  const inner = document.createElement('div');
  inner.className = 'carousel-slide-inner';
  [...row.children].forEach((cell) => {
    while (cell.firstChild) inner.append(cell.firstChild);
  });
  [...inner.childNodes].forEach((node) => {
    if (node.nodeType === Node.TEXT_NODE && !node.textContent.trim()) node.remove();
    else if (node.nodeType === Node.ELEMENT_NODE && !node.textContent.trim()
      && !node.querySelector('img, picture, span.icon')) node.remove();
  });

  if (inner.children.length) {
    decorateEyebrow(inner);
    const content = document.createElement('div');
    content.className = 'carousel-slide-content';
    content.append(inner);
    slide.append(content);
  } else {
    slide.classList.add('carousel-slide-image-only');
  }

  if (!picture && !inner.children.length) return null;
  return slide;
}

/**
 * Carousel block. Default: full-bleed fading image slider with autoplay.
 * Variant `media`: in-content sliding image/copy carousel.
 * @param {Element} block
 */
export default function decorate(block) {
  const isMedia = block.classList.contains('media');
  const rows = [...block.children];
  const total = rows.length;
  const slides = rows
    .map((row, i) => buildSlide(row, i, total))
    .filter((slide) => slide);

  block.textContent = '';
  if (!slides.length) return;

  // relabel in case empty rows were dropped
  slides.forEach((slide, i) => {
    slide.dataset.index = i;
    slide.setAttribute('aria-label', `${i + 1} of ${slides.length}`);
  });

  block.setAttribute('role', 'region');
  block.setAttribute('aria-roledescription', 'carousel');
  const firstHeading = slides[0].querySelector('h1, h2, h3');
  block.setAttribute('aria-label', firstHeading ? firstHeading.textContent.trim() : 'Featured content');

  if (slides.every((slide) => slide.classList.contains('carousel-slide-image-only'))) {
    block.classList.add('carousel-image-only');
  }

  // first slide image is likely above the fold
  const firstImg = slides[0].querySelector('img');
  if (firstImg && !isMedia) {
    firstImg.loading = 'eager';
    const section = block.closest('.section');
    if (section && !section.previousElementSibling) {
      firstImg.setAttribute('fetchpriority', 'high');
    }
  }

  const viewport = document.createElement('div');
  viewport.className = 'carousel-viewport';
  const track = document.createElement('div');
  track.className = 'carousel-slides';
  track.setAttribute('aria-live', 'off');
  track.append(...slides);
  viewport.append(track);
  block.append(viewport);

  if (slides.length < 2) {
    slides[0].classList.add('active');
    block.classList.add('carousel-single');
    return;
  }

  const controls = document.createElement('div');
  controls.className = 'carousel-controls';
  const controlsInner = document.createElement('div');
  controlsInner.className = 'carousel-controls-inner';
  const prev = createButton('carousel-prev', 'Previous slide', CHEVRON_LEFT);
  const next = createButton('carousel-next', 'Next slide', CHEVRON_RIGHT);
  const dots = document.createElement('div');
  dots.className = 'carousel-dots';
  const dotButtons = slides.map((slide, i) => {
    const dot = createButton('carousel-dot', `Go to slide ${i + 1}`);
    dots.append(dot);
    return dot;
  });
  controlsInner.append(prev, dots, next);
  controls.append(controlsInner);
  block.append(controls);

  let current = 0;
  let timer = null;
  let userPaused = false;
  let hovering = false;
  let focused = false;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const autoplay = !isMedia && !reducedMotion;
  let pauseButton = null;

  function show(index) {
    current = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      const active = i === current;
      slide.classList.toggle('active', active);
      slide.setAttribute('aria-hidden', active ? 'false' : 'true');
      if (active) slide.removeAttribute('inert');
      else slide.setAttribute('inert', '');
    });
    dotButtons.forEach((dot, i) => {
      const active = i === current;
      dot.classList.toggle('active', active);
      if (active) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    });
    if (isMedia) track.style.transform = `translateX(-${current * 100}%)`;
  }

  function stop() {
    if (timer) window.clearInterval(timer);
    timer = null;
  }

  function start() {
    stop();
    if (!autoplay || userPaused || hovering || focused || document.hidden) return;
    timer = window.setInterval(() => show(current + 1), AUTOPLAY_MS);
  }

  prev.addEventListener('click', () => { show(current - 1); start(); });
  next.addEventListener('click', () => { show(current + 1); start(); });
  dotButtons.forEach((dot, i) => dot.addEventListener('click', () => { show(i); start(); }));

  controls.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      show(current - 1);
      if (dots.contains(e.target)) dotButtons[current].focus();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      show(current + 1);
      if (dots.contains(e.target)) dotButtons[current].focus();
    }
  });

  if (autoplay) {
    pauseButton = createButton('carousel-pause', 'Pause automatic slide show', ICON_PAUSE);
    controlsInner.append(pauseButton);
    pauseButton.addEventListener('click', () => {
      userPaused = !userPaused;
      pauseButton.innerHTML = userPaused ? ICON_PLAY : ICON_PAUSE;
      pauseButton.setAttribute('aria-label', userPaused ? 'Play automatic slide show' : 'Pause automatic slide show');
      track.setAttribute('aria-live', userPaused ? 'polite' : 'off');
      start();
    });
    block.addEventListener('mouseenter', () => { hovering = true; stop(); });
    block.addEventListener('mouseleave', () => { hovering = false; start(); });
    block.addEventListener('focusin', () => { focused = true; stop(); });
    block.addEventListener('focusout', (e) => {
      if (!block.contains(e.relatedTarget)) { focused = false; start(); }
    });
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  } else {
    track.setAttribute('aria-live', 'polite');
  }

  show(0);
  start();
}
