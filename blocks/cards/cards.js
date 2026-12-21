import { createOptimizedPicture } from '../../scripts/aem.js';

const ICONS = {
  arrow: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true" focusable="false"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  prev: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true" focusable="false"><path d="M15 6l-6 6 6 6"/></svg>',
  next: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true" focusable="false"><path d="M9 6l6 6-6 6"/></svg>',
  close: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  clock: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
};

let uid = 0;
const nextId = (prefix) => {
  uid += 1;
  return `${prefix}-${uid}`;
};

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function icon(name, className = '') {
  const span = document.createElement('span');
  span.className = `cards-ico ${className}`.trim();
  span.innerHTML = ICONS[name];
  return span;
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function isSameOrigin(src) {
  try {
    return new URL(src, window.location.href).origin === window.location.origin;
  } catch {
    return false;
  }
}

function isEmptyCell(cell) {
  return !cell || (!cell.textContent.trim() && !cell.querySelector('picture, img'));
}

function isPictureOnly(cell) {
  return !!cell && !!cell.querySelector('picture, img') && !cell.textContent.trim();
}

function isButtonPara(node) {
  return node && node.tagName === 'P' && node.classList.contains('button-wrapper');
}

function isPlainPara(node) {
  return node && node.tagName === 'P' && !isButtonPara(node) && !node.querySelector('a, picture, img');
}

/* -------- row parsing -------- */

function parseRow(row) {
  const cells = [...row.children];
  let i = 0;
  let media = null;
  if (cells.length && (isPictureOnly(cells[0]) || (cells.length > 1 && isEmptyCell(cells[0])))) {
    [media] = cells;
    i = 1;
  }
  const body = cells[i] || document.createElement('div');
  const catsCell = cells[i + 1];
  const detail = cells[i + 2];

  // picture authored as first element of the body cell → treat as media
  if (!media || !media.querySelector('picture, img')) {
    const first = body.firstElementChild;
    const pic = first && (first.tagName === 'PICTURE' ? first : first.querySelector(':scope > picture'));
    if (pic && (first.tagName === 'PICTURE' || !first.textContent.trim())) {
      media = media || document.createElement('div');
      media.append(pic);
      if (first !== pic && !first.textContent.trim() && !first.children.length) first.remove();
    }
  }

  const cats = catsCell
    ? catsCell.textContent.split(',').map((c) => c.trim()).filter(Boolean)
    : [];

  return {
    media: media && media.querySelector('picture, img') ? media : null,
    body,
    cats,
    detail: isEmptyCell(detail) ? null : detail,
  };
}

/* -------- body decoration -------- */

function decorateEyebrow(body) {
  const first = body.firstElementChild;
  const next = first && first.nextElementSibling;
  if (isPlainPara(first) && next && /^H[1-3]$/.test(next.tagName)
    && first.textContent.trim().length < 60) {
    first.classList.add('eyebrow');
  }
}

function groupButtons(body) {
  let group = null;
  [...body.children].forEach((child) => {
    if (isButtonPara(child)) {
      if (!group) {
        group = el('div', 'cards-card-actions');
        child.before(group);
      }
      group.append(child);
    } else {
      group = null;
    }
  });
}

function decorateArrowLink(body) {
  const last = body.lastElementChild;
  if (!last || last.tagName !== 'P' || isButtonPara(last)) return;
  const links = last.querySelectorAll('a[href]');
  if (links.length !== 1 || last.textContent.trim() !== links[0].textContent.trim()) return;
  last.classList.add('cards-card-more');
  links[0].classList.add('cards-link');
  links[0].append(icon('arrow'));
}

function findRate(body) {
  return [...body.children].find((p) => p.tagName === 'P' && !isButtonPara(p)
    && !p.querySelector('a') && p.firstElementChild && p.firstElementChild.tagName === 'STRONG'
    && p.textContent.trim().startsWith(p.firstElementChild.textContent.trim()));
}

function findValid(body, rate) {
  const paras = [...body.children].filter(isPlainPara);
  const emOnly = paras.find((p) => p !== rate && p.querySelector('em')
    && p.textContent.trim() === p.querySelector('em').textContent.trim());
  if (emOnly) return emOnly;
  if (rate) {
    let next = rate.nextElementSibling;
    while (next && /^H[1-6]$/.test(next.tagName)) next = next.nextElementSibling;
    if (isPlainPara(next)) return next;
  }
  return null;
}

function decorateOffer(body, feature) {
  const rate = findRate(body);
  if (rate) {
    rate.classList.add('cards-card-rate');
    if (feature) {
      const strong = rate.firstElementChild;
      const rest = el('span', 'cards-card-rate-label');
      while (strong.nextSibling) rest.append(strong.nextSibling);
      // label authored as its own paragraph right after the rate (`0%` / `For 48 months`)
      const next = rate.nextElementSibling;
      const nextEm = next && next.querySelector('em');
      if (!rest.textContent.trim() && isPlainPara(next)
        && !(nextEm && nextEm.textContent.trim() === next.textContent.trim())) {
        rest.append(...next.childNodes);
        next.remove();
      }
      if (rest.textContent.trim()) rate.append(rest);
    }
  }
  const valid = findValid(body, rate);
  if (valid) {
    valid.classList.add('cards-card-valid');
    if (feature) valid.prepend(icon('clock'));
  }
}

/* -------- pictures -------- */

function optimizePictures(root) {
  root.querySelectorAll('img').forEach((img) => {
    const picture = img.closest('picture');
    if (!img.src || !isSameOrigin(img.src)) {
      img.loading = img.loading || 'lazy';
      return;
    }
    const optimized = createOptimizedPicture(img.src, img.alt, false, [{ width: '750' }]);
    if (picture) picture.replaceWith(optimized);
    else img.replaceWith(optimized);
  });
}

/* -------- offer details dialog -------- */

function wrapNotes(container) {
  let note = null;
  [...container.children].forEach((child) => {
    const isText = (child.tagName === 'P' && !isButtonPara(child) && !child.querySelector('picture')
      && !child.classList.contains('cards-card-rate') && !child.classList.contains('cards-card-valid'))
      || child.tagName === 'UL' || child.tagName === 'OL';
    if (isText) {
      if (!note) {
        note = el('div', 'cards-dialog-note');
        child.before(note);
      }
      note.append(child);
    } else {
      note = null;
    }
  });
}

function getDialog(block) {
  let dialog = block.querySelector(':scope > dialog.cards-dialog');
  if (dialog) return dialog;
  dialog = el('dialog', 'cards-dialog');
  const inner = el('div', 'cards-dialog-inner');
  const close = el('button', 'cards-dialog-close');
  close.type = 'button';
  close.setAttribute('aria-label', 'Close');
  close.append(icon('close'));
  close.addEventListener('click', () => dialog.close());
  const content = el('div', 'cards-dialog-content');
  inner.append(close, content);
  dialog.append(inner);
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    document.body.classList.remove('cards-dialog-open');
    if (dialog.returnFocusTo) dialog.returnFocusTo.focus();
  });
  block.append(dialog);
  return dialog;
}

function openDetails(block, item, trigger) {
  const dialog = getDialog(block);
  const content = dialog.querySelector('.cards-dialog-content');
  content.textContent = '';

  const media = el('div', 'cards-dialog-media');
  const pic = item.li.querySelector('.cards-card-image picture, .cards-card-image img');
  if (pic) media.append(pic.cloneNode(true));
  else media.classList.add('cards-dialog-media-empty');

  const copy = el('div', 'cards-dialog-copy');
  const detail = item.detail.cloneNode(true);
  const titleId = nextId('cards-dialog-title');
  const first = detail.firstElementChild;
  let title;
  if (first && /^H[1-6]$/.test(first.tagName)) {
    // detail cell is self-contained: title, rate, validity, disclaimer, button
    title = el('h2');
    title.innerHTML = first.innerHTML;
    first.remove();
    const rate = findRate(detail);
    if (rate) rate.classList.add('cards-card-rate');
    const valid = findValid(detail, rate);
    if (valid) valid.classList.add('cards-card-valid');
    title.id = titleId;
    copy.append(title);
  } else {
    // detail cell only holds the extra copy: reuse the card's title, rate and validity
    const cardTitle = item.body.querySelector('h1, h2, h3, h4, h5, h6');
    title = el('h2', '', cardTitle ? cardTitle.textContent.trim() : '');
    title.id = titleId;
    copy.append(title);
    const rate = item.body.querySelector('.cards-card-rate');
    if (rate) copy.append(rate.cloneNode(true));
    const valid = item.body.querySelector('.cards-card-valid');
    if (valid) copy.append(valid.cloneNode(true));
  }
  const detailBody = el('div', 'cards-dialog-detail');
  detailBody.append(...detail.children);
  wrapNotes(detailBody);
  copy.append(detailBody);

  content.append(media, copy);
  dialog.setAttribute('aria-labelledby', titleId);
  dialog.returnFocusTo = trigger;
  document.body.classList.add('cards-dialog-open');
  if (typeof dialog.showModal === 'function') dialog.showModal();
  else dialog.setAttribute('open', '');
  dialog.querySelector('.cards-dialog-close').focus();
}

function setupDetails(block, item) {
  if (!item.detail) return;
  let trigger = [...item.body.querySelectorAll('a[href]')]
    .find((a) => a.getAttribute('href') === '#details');
  if (!trigger) {
    const p = el('p', 'button-wrapper');
    trigger = el('a', 'button primary', 'Find out more');
    trigger.href = '#details';
    p.append(trigger);
    let actions = item.body.querySelector('.cards-card-actions');
    if (!actions) {
      actions = el('div', 'cards-card-actions');
      item.body.append(actions);
    }
    actions.append(p);
  }
  trigger.setAttribute('aria-haspopup', 'dialog');
  trigger.classList.add('cards-details-trigger');
  trigger.addEventListener('click', (e) => {
    e.preventDefault();
    openDetails(block, item, trigger);
  });
}

/* -------- filters -------- */

function buildFilters(block, items, onChange) {
  const counts = new Map();
  items.forEach(({ cats }) => cats.forEach((c) => counts.set(c, (counts.get(c) || 0) + 1)));
  if (!counts.size) return null;

  const showCounts = !block.classList.contains('product');
  const bar = el('div', 'cards-filters');
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', 'Filter by category');

  const chips = [];
  const select = (chip) => {
    chips.forEach((c) => c.setAttribute('aria-pressed', c === chip ? 'true' : 'false'));
    const { value } = chip.dataset;
    items.forEach(({ li, cats }) => {
      li.hidden = !!value && !cats.includes(value);
    });
    onChange();
  };
  const make = (label, value, count) => {
    const chip = el('button', 'cards-filter', showCounts ? `${label} (${count})` : label);
    chip.type = 'button';
    chip.dataset.value = value;
    chip.setAttribute('aria-pressed', value ? 'false' : 'true');
    chip.addEventListener('click', () => select(chip));
    chip.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      const idx = chips.indexOf(chip);
      const target = chips[(idx + (e.key === 'ArrowRight' ? 1 : -1) + chips.length) % chips.length];
      target.focus();
    });
    chips.push(chip);
    bar.append(chip);
  };
  make('All', '', items.length);
  counts.forEach((count, cat) => make(cat, cat, count));
  return bar;
}

/* -------- track pager -------- */

function buildPager(list) {
  const pager = el('div', 'cards-pager');
  const prev = el('button', 'cards-pager-btn cards-pager-prev');
  prev.type = 'button';
  prev.setAttribute('aria-label', 'Previous');
  prev.append(icon('prev'));
  const count = el('span', 'cards-pager-count');
  count.setAttribute('aria-live', 'polite');
  const next = el('button', 'cards-pager-btn cards-pager-next');
  next.type = 'button';
  next.setAttribute('aria-label', 'Next');
  next.append(icon('next'));
  pager.append(prev, count, next);

  const update = () => {
    const visible = [...list.children].filter((li) => !li.hidden);
    const first = visible[0];
    const maxScroll = Math.max(0, list.scrollWidth - list.clientWidth);
    let pages = 1;
    if (first && list.clientWidth) {
      const gap = parseFloat(getComputedStyle(list).columnGap) || 0;
      const cardW = first.getBoundingClientRect().width || 1;
      const perView = Math.max(1, Math.round((list.clientWidth + gap) / (cardW + gap)));
      pages = Math.max(1, Math.ceil(visible.length / perView));
    }
    let page = list.clientWidth ? Math.round(list.scrollLeft / list.clientWidth) + 1 : 1;
    if (maxScroll > 2 && list.scrollLeft >= maxScroll - 2) page = pages;
    page = Math.min(pages, Math.max(1, page));
    count.innerHTML = `<b>${page}</b> / ${pages}`;
    prev.disabled = list.scrollLeft <= 2;
    next.disabled = list.scrollLeft >= maxScroll - 2;
  };

  const go = (dir) => list.scrollBy({
    left: dir * list.clientWidth,
    behavior: reducedMotion() ? 'auto' : 'smooth',
  });
  prev.addEventListener('click', () => go(-1));
  next.addEventListener('click', () => go(1));

  let raf = 0;
  const schedule = () => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      update();
    });
  };
  list.addEventListener('scroll', schedule, { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(list);
  else window.addEventListener('resize', schedule);
  schedule();

  return { pager, update: schedule };
}

/* -------- specs (quick view) -------- */

function decorateSpecItem(item) {
  const picture = item.querySelector('picture, img');
  let label = '';
  let value = '';
  const strong = item.querySelector('strong, b');
  if (strong) {
    value = strong.textContent.trim();
    label = item.textContent.replace(strong.textContent, '').replace(/[:\s]+$/, '').trim();
  } else {
    const text = item.textContent.trim();
    const idx = text.indexOf(':');
    if (idx > 0) {
      label = text.slice(0, idx).trim();
      value = text.slice(idx + 1).trim();
    } else {
      value = text;
    }
  }
  item.textContent = '';
  if (picture) {
    const ico = el('span', 'cards-spec-icon');
    ico.append(picture.closest('picture') || picture);
    item.append(ico);
  }
  const text = el('span', 'cards-spec-text');
  if (label) text.append(el('small', '', label));
  text.append(el('b', '', value));
  item.append(text);
}

function takeBarText(block) {
  const wrapper = block.parentElement;
  const prev = wrapper && wrapper.previousElementSibling;
  if (!prev || !prev.classList.contains('default-content-wrapper')) return null;
  const last = prev.lastElementChild;
  const text = last ? last.textContent.trim() : '';
  if (!isPlainPara(last) || !text || text.length > 80) return null;
  last.remove();
  if (!prev.children.length) prev.remove();
  return text;
}

function decorateSpecs(block, items) {
  const panels = [];
  items.forEach((item) => {
    const { li, body } = item;
    const heading = body.querySelector('h1, h2, h3, h4, h5, h6');
    let hp = heading ? heading.nextElementSibling : body.querySelector('p');
    if (hp && !isPlainPara(hp)) hp = null;
    if (hp) {
      hp.classList.add('cards-card-hp');
      const tagline = hp.nextElementSibling;
      if (isPlainPara(tagline)) tagline.classList.add('cards-card-tagline');
    }

    const list = body.querySelector(':scope > ul, :scope > ol');
    if (!list) return;
    const panel = el('div', 'cards-card-quickview');
    panel.id = nextId('cards-qv');
    panel.hidden = true;
    list.classList.add('cards-card-specs');
    [...list.children].forEach(decorateSpecItem);
    const close = el('button', 'cards-qv-close', 'Close');
    close.type = 'button';
    close.setAttribute('aria-label', 'Close quick view');
    close.append(icon('close'));
    panel.append(close, list);
    li.append(panel);

    const btn = el('button', 'cards-qv-btn', 'Quick View');
    btn.type = 'button';
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', panel.id);
    let actions = body.querySelector('.cards-card-actions');
    if (!actions) {
      actions = el('div', 'cards-card-actions');
      body.append(actions);
    }
    actions.append(btn);

    const set = (open) => {
      panel.hidden = !open;
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    btn.addEventListener('click', () => set(panel.hidden));
    close.addEventListener('click', () => {
      set(false);
      btn.focus();
    });
    panels.push(set);
  });

  if (!panels.length) return null;
  const bar = el('div', 'cards-specs-bar');
  const toggleText = takeBarText(block) || 'Quick View';
  bar.append(el('span', 'cards-specs-count', `${items.length} Available Products`));
  const label = el('label', 'cards-qv-toggle');
  const input = el('input');
  input.type = 'checkbox';
  input.setAttribute('role', 'switch');
  input.addEventListener('change', () => panels.forEach((set) => set(input.checked)));
  label.append(el('span', '', toggleText), input, el('i'));
  label.querySelector('i').setAttribute('aria-hidden', 'true');
  bar.append(label);
  return bar;
}

/* -------- main -------- */

export default function decorate(block) {
  const has = (v) => block.classList.contains(v);
  const isProduct = has('product');
  const isOffer = has('offer');
  const isFeature = has('offer-feature');
  const isNews = has('news');
  const tagVariant = isProduct || isFeature || isNews;
  const autoLinked = has('linked') || isProduct || isFeature || isNews;

  const list = el('ul', 'cards-list');
  const items = [];

  [...block.children].forEach((row) => {
    if (isEmptyCell(row)) {
      row.remove();
      return;
    }
    const {
      media, body, cats, detail,
    } = parseRow(row);
    const li = el('li', 'cards-card');

    if (media && !has('text')) {
      const image = el('div', 'cards-card-image');
      image.append(...media.querySelectorAll('picture, :scope > img, p > img'));
      if (tagVariant && cats.length) image.append(el('span', 'cards-card-tag', cats[0]));
      li.append(image);
    } else {
      li.classList.add('cards-card-no-image');
    }

    body.className = 'cards-card-body';
    body.querySelectorAll(':scope > p').forEach((p) => {
      if (!p.textContent.trim() && !p.querySelector('picture, img')) p.remove();
    });
    decorateEyebrow(body);
    groupButtons(body);
    decorateArrowLink(body);
    if (isOffer || isFeature) decorateOffer(body, isFeature);
    li.append(body);

    if (autoLinked) {
      const links = body.querySelectorAll('a[href]');
      if (links.length === 1 && links[0].getAttribute('href') !== '#details') {
        li.classList.add('cards-card-linked');
        links[0].classList.add('cards-card-cover');
      }
    }

    row.remove();
    list.append(li);
    items.push({
      li, body, cats, detail,
    });
  });

  if (has('numbered')) {
    items.forEach(({ body }, i) => {
      body.prepend(el('span', 'cards-card-number', String(i + 1).padStart(2, '0')));
    });
  }

  items.forEach((item) => setupDetails(block, item));
  optimizePictures(list);

  const controls = el('div', 'cards-controls');
  let pagerApi = null;
  if (has('track')) {
    list.classList.add('cards-track');
    pagerApi = buildPager(list);
  }

  const onFilter = () => {
    if (!pagerApi) return;
    list.scrollTo({ left: 0, behavior: 'auto' });
    pagerApi.update();
  };
  const filters = (isFeature || isNews) ? null : buildFilters(block, items, onFilter);
  if (filters) controls.append(filters);
  if (pagerApi) controls.append(pagerApi.pager);

  const specsBar = has('specs') ? decorateSpecs(block, items) : null;

  if (isNews) {
    const rows = Math.max(1, items.length - 1);
    list.style.setProperty('--cards-news-rows', rows);
    list.style.setProperty('--cards-news-span', rows + 1);
  }

  block.textContent = '';
  if (controls.children.length) block.append(controls);
  if (specsBar) block.append(specsBar);
  block.append(list);
}
