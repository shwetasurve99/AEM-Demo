/**
 * Anchor-nav block: one cell with a `ul` of in-page links (`#heading-id`).
 * Renders a sticky pill nav that highlights the section currently in view.
 * @param {Element} block
 */
export default function decorate(block) {
  const links = [...block.querySelectorAll('a[href]')];
  const nav = document.createElement('nav');
  nav.className = 'anchor-nav-nav';
  nav.setAttribute('aria-label', 'On this page');
  const list = document.createElement('ul');
  list.className = 'anchor-nav-list';

  const entries = [];
  links.forEach((link) => {
    const label = link.textContent.trim();
    if (!label) return;
    let hash = '';
    try {
      const url = new URL(link.getAttribute('href'), window.location.href);
      if (url.pathname === window.location.pathname || link.getAttribute('href').startsWith('#')) {
        hash = url.hash;
      }
    } catch { /* keep empty */ }

    const a = document.createElement('a');
    a.className = 'anchor-nav-link';
    a.textContent = label;
    a.href = hash || link.getAttribute('href');
    const li = document.createElement('li');
    li.append(a);
    list.append(li);

    if (hash.length > 1) {
      let id = hash.slice(1);
      try { id = decodeURIComponent(id); } catch { /* keep raw */ }
      entries.push({ a, id });
    }
  });

  // default content in the same section (e.g. "Topics covered in this page")
  // becomes the nav label instead of a large heading inside the sticky bar
  const section = block.closest('.section');
  const intro = section && section.querySelector(':scope > .default-content-wrapper');
  const labelText = intro ? intro.textContent.trim().replace(/\s+/g, ' ') : '';
  if (labelText && labelText.length < 80) {
    const label = document.createElement('p');
    label.className = 'anchor-nav-label';
    label.textContent = labelText;
    nav.append(label);
    nav.setAttribute('aria-label', labelText);
    intro.remove();
  }

  nav.append(list);
  block.textContent = '';
  block.append(nav);
  if (!entries.length) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function setActive(entry) {
    entries.forEach(({ a }) => {
      const on = entry && a === entry.a;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
    if (entry) {
      // keep the active pill visible in the horizontally scrolling list
      const { a } = entry;
      const left = a.getBoundingClientRect().left - list.getBoundingClientRect().left
        + list.scrollLeft - 20;
      if (list.scrollWidth > list.clientWidth) {
        list.scrollTo({ left, behavior: reducedMotion ? 'auto' : 'smooth' });
      }
    }
  }

  function getOffset() {
    const header = document.querySelector('header');
    const headerHeight = header ? Math.min(header.getBoundingClientRect().height, 140) : 0;
    return headerHeight + block.getBoundingClientRect().height + 8;
  }

  entries.forEach((entry) => {
    entry.a.addEventListener('click', (e) => {
      const target = document.getElementById(entry.id);
      if (!target) return;
      e.preventDefault();
      const top = target.getBoundingClientRect().top + window.scrollY - getOffset();
      window.scrollTo({ top, behavior: reducedMotion ? 'auto' : 'smooth' });
      window.history.replaceState(null, '', `#${entry.id}`);
      setActive(entry);
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    });
  });

  // observe the section that contains each target heading
  const observed = new Map();
  const resolveTargets = () => entries.forEach((entry) => {
    if (observed.has(entry)) return;
    const target = document.getElementById(entry.id);
    if (target) observed.set(entry, target.closest('.section') || target);
  });
  resolveTargets();

  if (!('IntersectionObserver' in window)) return;
  const visible = new Set();
  const io = new IntersectionObserver((records) => {
    records.forEach((record) => {
      if (record.isIntersecting) visible.add(record.target);
      else visible.delete(record.target);
    });
    // first entry (document order) whose section is in the active band
    const active = entries.find((entry) => visible.has(observed.get(entry)));
    if (active) setActive(active);
  }, { rootMargin: '-35% 0px -55% 0px' });

  const observeAll = () => {
    resolveTargets();
    observed.forEach((el) => io.observe(el));
  };
  observeAll();
  // sections below may still be loading; re-resolve once the page settles
  window.addEventListener('load', observeAll, { once: true });
  setTimeout(observeAll, 3000);
}
