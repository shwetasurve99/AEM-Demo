import { createOptimizedPicture } from '../../scripts/aem.js';

const ICONS = {
  close: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  prev: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true" focusable="false"><path d="M15 6l-6 6 6 6"/></svg>',
  next: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true" focusable="false"><path d="M9 6l6 6-6 6"/></svg>',
};

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function iconButton(className, label, iconName) {
  const btn = el('button', className);
  btn.type = 'button';
  btn.setAttribute('aria-label', label);
  btn.innerHTML = ICONS[iconName];
  return btn;
}

function isSameOrigin(src) {
  try {
    return new URL(src, window.location.href).origin === window.location.origin;
  } catch {
    return false;
  }
}

/** Large source for the lightbox: optimized 2000w for same-origin, original otherwise. */
function largeSrc(src) {
  if (!isSameOrigin(src)) return src;
  const url = new URL(src, window.location.href);
  return `${url.pathname}?width=2000&format=webply&optimize=medium`;
}

function buildLightbox(images) {
  const dialog = el('dialog', 'gallery-lightbox');
  dialog.setAttribute('aria-label', 'Image viewer');
  const figure = el('figure', 'gallery-lightbox-figure');
  const img = el('img');
  img.alt = '';
  const caption = el('figcaption', 'gallery-lightbox-caption');
  const counter = el('span', 'gallery-lightbox-count');
  counter.setAttribute('aria-live', 'polite');
  figure.append(img, caption);

  const close = iconButton('gallery-lightbox-close', 'Close', 'close');
  const prev = iconButton('gallery-lightbox-nav gallery-lightbox-prev', 'Previous image', 'prev');
  const next = iconButton('gallery-lightbox-nav gallery-lightbox-next', 'Next image', 'next');
  dialog.append(close, prev, figure, next, counter);

  let index = 0;
  let returnFocus = null;
  const single = images.length < 2;
  prev.hidden = single;
  next.hidden = single;

  const show = (i) => {
    index = (i + images.length) % images.length;
    const item = images[index];
    img.src = largeSrc(item.src);
    img.alt = item.alt;
    caption.textContent = item.caption;
    caption.hidden = !item.caption;
    counter.textContent = `${index + 1} / ${images.length}`;
  };

  close.addEventListener('click', () => dialog.close());
  prev.addEventListener('click', () => show(index - 1));
  next.addEventListener('click', () => show(index + 1));
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog || e.target === figure) dialog.close();
  });
  dialog.addEventListener('keydown', (e) => {
    if (single) return;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      show(index - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      show(index + 1);
    }
  });
  dialog.addEventListener('close', () => {
    document.body.classList.remove('gallery-lightbox-open');
    if (returnFocus) returnFocus.focus();
  });

  return {
    dialog,
    open(i, trigger) {
      returnFocus = trigger;
      show(i);
      document.body.classList.add('gallery-lightbox-open');
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
      close.focus();
    },
  };
}

export default function decorate(block) {
  const images = [];
  const list = el('ul', 'gallery-list');

  [...block.children].forEach((row) => {
    const img = row.querySelector('img');
    if (!img) {
      row.remove();
      return;
    }
    const cells = [...row.children];
    const captionCell = cells.find((c) => !c.querySelector('img') && c.textContent.trim());
    const caption = captionCell ? captionCell.textContent.trim() : '';
    const { src } = img;
    const alt = img.alt || caption || '';

    const n = images.length;
    images.push({ src, alt, caption });

    const li = el('li', 'gallery-item');
    const button = el('button', 'gallery-item-button');
    button.type = 'button';
    button.dataset.index = n;
    const picture = isSameOrigin(src)
      ? createOptimizedPicture(src, alt, n === 0, [{ media: '(min-width: 600px)', width: '1200' }, { width: '750' }])
      : (img.closest('picture') || img);
    if (!isSameOrigin(src)) img.loading = n === 0 ? 'eager' : 'lazy';
    button.append(picture);
    li.append(button);
    if (caption) {
      li.append(el('p', 'gallery-item-caption', caption));
    }
    list.append(li);
  });

  if (!images.length) {
    block.textContent = '';
    return;
  }

  const total = images.length;
  list.querySelectorAll('.gallery-item-button').forEach((btn) => {
    const i = Number(btn.dataset.index);
    const { alt } = images[i];
    btn.setAttribute('aria-label', `Open image ${i + 1} of ${total}${alt ? `: ${alt}` : ''}`);
    btn.setAttribute('aria-haspopup', 'dialog');
  });

  const lightbox = buildLightbox(images);
  list.addEventListener('click', (e) => {
    const btn = e.target.closest('.gallery-item-button');
    if (btn) lightbox.open(Number(btn.dataset.index), btn);
  });

  block.textContent = '';
  block.classList.add(`gallery-count-${Math.min(total, 6)}`);
  block.append(list, lightbox.dialog);
}
