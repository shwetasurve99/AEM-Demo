import { getMetadata } from '../../scripts/aem.js';
import { loadFragment } from '../fragment/fragment.js';

const isDesktop = window.matchMedia('(width >= 961px)');

function closeAllDropdowns(nav, except) {
  nav.querySelectorAll('.nav-drop[aria-expanded="true"]').forEach((drop) => {
    if (drop !== except) {
      drop.setAttribute('aria-expanded', 'false');
      const btn = drop.querySelector(':scope > .nav-drop-toggle');
      if (btn) btn.setAttribute('aria-expanded', 'false');
    }
  });
}

function toggleMenu(nav, force) {
  const expanded = force !== undefined ? !force : nav.getAttribute('aria-expanded') === 'true';
  nav.setAttribute('aria-expanded', expanded ? 'false' : 'true');
  document.body.classList.toggle('nav-open', !expanded && !isDesktop.matches);
  const button = nav.querySelector('.nav-hamburger button');
  if (button) button.setAttribute('aria-label', expanded ? 'Open menu' : 'Close menu');
  if (expanded) closeAllDropdowns(nav);
}

function samePath(href) {
  if (!href || href.endsWith('#') || /#./.test(href)) return false;
  try {
    const url = new URL(href, window.location);
    const strip = (p) => p.replace(/\/$/, '') || '/';
    return url.origin === window.location.origin
      && strip(url.pathname) === strip(window.location.pathname);
  } catch {
    return false;
  }
}

/**
 * Builds the top-level menu: each li gets a link (or label) and an optional dropdown.
 */
function decorateSections(navSections, nav) {
  const list = navSections.querySelector('ul');
  if (!list) return;
  list.classList.add('nav-menu');
  [...list.children].forEach((li, idx) => {
    const sub = li.querySelector(':scope > ul');
    const topLink = li.querySelector(':scope > a, :scope > p > a, :scope > strong > a');
    let label = topLink ? topLink.textContent.trim() : '';
    if (!label) {
      const clone = li.cloneNode(true);
      clone.querySelectorAll('ul').forEach((u) => u.remove());
      label = clone.textContent.trim();
    }
    if (topLink) topLink.classList.add('nav-link');

    if (!sub) {
      if (topLink && samePath(topLink.getAttribute('href'))) topLink.classList.add('active');
      return;
    }

    li.classList.add('nav-drop');
    li.setAttribute('aria-expanded', 'false');
    sub.classList.add('nav-dropdown');
    const subId = `nav-dropdown-${idx}`;
    sub.id = subId;

    // rebuild the top row: link (desktop) + toggle button
    [...li.childNodes].forEach((n) => { if (n !== sub) n.remove(); });
    const row = document.createElement('div');
    row.className = 'nav-drop-row';
    if (topLink) {
      row.append(topLink);
    } else {
      const span = document.createElement('span');
      span.className = 'nav-link';
      span.textContent = label;
      row.append(span);
    }
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'nav-drop-toggle';
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-controls', subId);
    toggle.setAttribute('aria-label', `${label} menu`);
    row.append(toggle);
    li.prepend(row);

    sub.querySelectorAll('a').forEach((a) => {
      if (samePath(a.getAttribute('href'))) {
        a.setAttribute('aria-current', 'page');
        const top = row.querySelector('.nav-link');
        if (top) top.classList.add('active');
      }
      if (a.hostname && a.hostname !== window.location.hostname) {
        a.classList.add('external');
        a.target = '_blank';
        a.rel = 'noopener';
      }
    });

    toggle.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = li.getAttribute('aria-expanded') === 'true';
      closeAllDropdowns(nav, li);
      li.setAttribute('aria-expanded', open ? 'false' : 'true');
      toggle.setAttribute('aria-expanded', open ? 'false' : 'true');
    });

    li.addEventListener('mouseenter', () => {
      if (!isDesktop.matches) return;
      closeAllDropdowns(nav, li);
      li.setAttribute('aria-expanded', 'true');
      toggle.setAttribute('aria-expanded', 'true');
    });
    li.addEventListener('mouseleave', () => {
      if (!isDesktop.matches) return;
      li.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-expanded', 'false');
    });
  });
}

function decorateTools(navTools) {
  navTools.querySelectorAll('a').forEach((a) => {
    const strong = a.closest('strong');
    if (strong) {
      a.classList.add('button', 'primary');
      strong.replaceWith(a);
    }
    if (a.querySelector('.icon') && !a.textContent.trim()) {
      const name = [...a.querySelector('.icon').classList].find((c) => c.startsWith('icon-'));
      a.classList.add('nav-icon-link');
      a.setAttribute('aria-label', (name || 'icon-link').replace('icon-', ''));
    }
  });
}

/**
 * loads and decorates the header, mainly the nav
 * @param {Element} block The header block element
 */
export default async function decorate(block) {
  const navMeta = getMetadata('nav');
  const navPath = navMeta ? new URL(navMeta, window.location).pathname : '/nav';
  const fragment = await loadFragment(navPath);

  block.textContent = '';
  if (!fragment) return;

  const sections = [...fragment.children];
  const names = sections.length >= 4
    ? ['utility', 'brand', 'sections', 'tools']
    : ['brand', 'sections', 'tools'];

  const nav = document.createElement('nav');
  nav.id = 'nav';
  nav.setAttribute('aria-label', 'Main');
  nav.setAttribute('aria-expanded', 'false');

  let utility = null;
  sections.forEach((section, i) => {
    const name = names[i];
    if (!name) return;
    section.classList.add(`nav-${name}`);
    if (name === 'utility') {
      utility = section;
    } else {
      nav.append(section);
    }
  });

  const navBrand = nav.querySelector('.nav-brand');
  if (navBrand) {
    const brandLink = navBrand.querySelector('a');
    if (brandLink) {
      brandLink.className = 'nav-logo';
      brandLink.closest('.button-wrapper')?.classList.remove('button-wrapper');
      if (!brandLink.getAttribute('aria-label')) brandLink.setAttribute('aria-label', 'Massey Ferguson home');
    }
  }

  const navSections = nav.querySelector('.nav-sections');
  if (navSections) decorateSections(navSections, nav);

  const navTools = nav.querySelector('.nav-tools');
  if (navTools) decorateTools(navTools);

  // hamburger for mobile
  const hamburger = document.createElement('div');
  hamburger.classList.add('nav-hamburger');
  hamburger.innerHTML = `<button type="button" aria-controls="nav" aria-label="Open menu">
      <span class="nav-hamburger-icon"></span>
    </button>`;
  hamburger.querySelector('button').addEventListener('click', () => toggleMenu(nav));
  nav.append(hamburger);

  // mobile drawer copy of the primary CTA
  const cta = navTools && navTools.querySelector('a.button');
  if (cta && navSections) {
    const drawerCta = cta.cloneNode(true);
    drawerCta.classList.add('nav-drawer-cta');
    navSections.append(drawerCta);
  }

  document.addEventListener('click', (e) => {
    if (!nav.contains(e.target)) closeAllDropdowns(nav);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const open = nav.querySelector('.nav-drop[aria-expanded="true"]');
    if (open) {
      closeAllDropdowns(nav);
      open.querySelector('.nav-drop-toggle')?.focus();
    } else if (!isDesktop.matches && nav.getAttribute('aria-expanded') === 'true') {
      toggleMenu(nav, false);
      hamburger.querySelector('button').focus();
    }
  });
  isDesktop.addEventListener('change', () => {
    toggleMenu(nav, false);
    closeAllDropdowns(nav);
  });

  const wrapper = document.createElement('div');
  wrapper.className = 'nav-wrapper';
  wrapper.append(nav);
  if (utility) block.append(utility);
  block.append(wrapper);
}
