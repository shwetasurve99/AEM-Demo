import { getMetadata } from '../../scripts/aem.js';
import { loadFragment } from '../fragment/fragment.js';

/**
 * Splits default content into a brand column (everything before the first h4)
 * and one column per h4 + following content.
 * @param {Element} section footer links section
 */
function buildLinkColumns(section) {
  const content = section.querySelector('.default-content-wrapper');
  if (!content) return;
  const grid = document.createElement('div');
  grid.className = 'footer-grid';
  const brand = document.createElement('div');
  brand.className = 'footer-brand';
  grid.append(brand);
  let current = brand;
  [...content.children].forEach((el) => {
    if (el.tagName === 'H4' || el.tagName === 'H3') {
      current = document.createElement('div');
      current.className = 'footer-col';
      grid.append(current);
    }
    current.append(el);
  });
  // social links: paragraph made only of icon links
  brand.querySelectorAll('p').forEach((p) => {
    const links = [...p.querySelectorAll('a')];
    if (links.length > 1 && links.every((a) => a.querySelector('.icon'))) {
      p.classList.add('footer-socials');
      links.forEach((a) => {
        const name = [...a.querySelector('.icon').classList].find((c) => c.startsWith('icon-'));
        if (name && !a.getAttribute('aria-label')) a.setAttribute('aria-label', name.replace('icon-', ''));
      });
    }
  });
  content.replaceWith(grid);
}

/**
 * Explore bar: list items with an image + link become large link tiles.
 * @param {Element} section footer explore section
 */
function buildExploreBar(section) {
  section.querySelectorAll('li').forEach((li) => {
    const link = li.querySelector('a');
    const picture = li.querySelector('picture') || li.querySelector('img');
    if (!link) return;
    const tile = document.createElement('a');
    tile.href = link.href;
    tile.className = 'footer-explore-item';
    const thumb = document.createElement('span');
    thumb.className = 'footer-explore-thumb';
    if (picture) thumb.append(picture);
    const label = document.createElement('span');
    label.className = 'footer-explore-label';
    label.textContent = link.textContent.trim();
    const arrow = document.createElement('span');
    arrow.className = 'footer-explore-arrow';
    arrow.setAttribute('aria-hidden', 'true');
    tile.append(thumb, label, arrow);
    li.replaceChildren(tile);
  });
}

/**
 * loads and decorates the footer
 * @param {Element} block The footer block element
 */
export default async function decorate(block) {
  const footerMeta = getMetadata('footer');
  const footerPath = footerMeta ? new URL(footerMeta, window.location).pathname : '/footer';
  const fragment = await loadFragment(footerPath);

  block.textContent = '';
  if (!fragment) return;

  const sections = [...fragment.children];
  const names = sections.length >= 4
    ? ['newsletter', 'explore', 'links', 'bottom']
    : ['newsletter', 'links', 'bottom'];
  sections.forEach((section, i) => {
    if (names[i]) section.classList.add(`footer-${names[i]}`);
  });

  const explore = fragment.querySelector('.footer-explore');
  if (explore) buildExploreBar(explore);
  const links = fragment.querySelector('.footer-links');
  if (links) buildLinkColumns(links);

  fragment.querySelectorAll('.footer-bottom a[href*="market"]').forEach((a) => a.classList.add('footer-market'));
  fragment.querySelectorAll('a').forEach((a) => {
    if (a.hostname && a.hostname !== window.location.hostname) {
      a.target = '_blank';
      a.rel = 'noopener';
    }
  });

  const footer = document.createElement('div');
  while (fragment.firstElementChild) footer.append(fragment.firstElementChild);
  block.append(footer);
}
