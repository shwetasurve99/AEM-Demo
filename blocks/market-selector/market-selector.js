import { toClassName } from '../../scripts/aem.js';

let instance = 0;

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  Object.entries(attrs).forEach(([key, value]) => {
    if (value === undefined || value === null || value === false) return;
    if (key === 'class') node.className = value;
    else if (value === true) node.setAttribute(key, '');
    else node.setAttribute(key, value);
  });
  children.flat().forEach((child) => {
    if (child === undefined || child === null || child === '') return;
    node.append(child);
  });
  return node;
}

const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();

function samePage(href) {
  try {
    const url = new URL(href, window.location.href);
    const here = window.location;
    const norm = (p) => p.replace(/(\.html)?\/?$/, '').toLowerCase();
    return url.origin === here.origin && norm(url.pathname) === norm(here.pathname);
  } catch (e) {
    return false;
  }
}

/** Parse rows: region | ul of links. */
function parseRegions(block) {
  const regions = [];
  [...block.children].forEach((row) => {
    const cells = [...row.children];
    if (!cells.length) return;
    const name = clean(cells[0].textContent);
    const linkCell = cells.length > 1 ? cells[1] : cells[0];
    const links = [...linkCell.querySelectorAll('a[href]')];
    if (!name || !links.length) return;
    const markets = links.map((a) => {
      const label = clean(a.textContent);
      const [country, ...rest] = label.split(/\s*[·|•]\s*|\s+-\s+/);
      return {
        href: a.getAttribute('href'),
        country: clean(country) || label,
        language: clean(rest.join(' · ')),
        label,
        marked: !!a.closest('strong, b'),
      };
    });
    regions.push({ name, markets });
  });
  return regions;
}

function findCurrent(regions) {
  const all = regions.flatMap((r) => r.markets);
  return all.find((m) => m.marked)
    || all.find((m) => samePage(m.href))
    || all.find((m) => /[/_-]en[_-]us\b|\/us\/en\b/i.test(m.href))
    || all.find((m) => /^united states$/i.test(m.country) && /english/i.test(m.language))
    || null;
}

function buildSelector(regions, uid, current) {
  const root = el('div', { class: 'ms-selector' });
  const search = el('input', {
    type: 'search',
    class: 'ms-search',
    placeholder: 'Search country or language\u2026',
    'aria-label': 'Search markets',
    'aria-controls': `${uid}-panels`,
  });
  const tablist = el('div', { class: 'ms-tabs', role: 'tablist', 'aria-label': 'Regions' });
  const panels = el('div', { class: 'ms-panels', id: `${uid}-panels` });
  const status = el('p', { class: 'ms-status', role: 'status', 'aria-live': 'polite' });
  const emptyMsg = el('p', { class: 'ms-empty', hidden: true }, 'No markets match your search.');

  const currentRegion = Math.max(0, regions.findIndex((r) => r.markets.includes(current)));
  const tabs = [];

  regions.forEach((region, i) => {
    const slug = toClassName(region.name) || `region-${i + 1}`;
    const tabId = `${uid}-tab-${slug}`;
    const panelId = `${uid}-panel-${slug}`;
    const selected = i === currentRegion;
    const tab = el('button', {
      type: 'button',
      class: 'ms-tab',
      role: 'tab',
      id: tabId,
      'aria-controls': panelId,
      'aria-selected': selected ? 'true' : 'false',
      tabindex: selected ? '0' : '-1',
    }, region.name);
    tabs.push(tab);
    tablist.append(tab);

    const grid = el('ul', { class: 'ms-grid' });
    region.markets.forEach((m) => {
      const isCurrent = m === current;
      const a = el(
        'a',
        {
          class: `ms-market${isCurrent ? ' is-current' : ''}`,
          href: m.href,
          'aria-current': isCurrent ? 'true' : undefined,
        },
        el('strong', {}, m.country),
        m.language ? el('span', {}, m.language) : null,
      );
      const li = el('li', {}, a);
      li.dataset.search = `${m.label} ${region.name}`.toLowerCase();
      grid.append(li);
    });
    const panel = el('div', {
      class: 'ms-panel',
      role: 'tabpanel',
      id: panelId,
      'aria-labelledby': tabId,
      hidden: !selected,
    }, el('h3', { class: 'ms-region-name' }, region.name), grid);
    panels.append(panel);
  });

  const activate = (tab, focus = false) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      const panel = panels.querySelector(`#${t.getAttribute('aria-controls')}`);
      if (panel && !search.value.trim()) panel.hidden = !on;
    });
    if (focus) tab.focus();
  };

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => {
      if (search.value.trim()) {
        search.value = '';
        search.dispatchEvent(new Event('input'));
      }
      activate(tab);
    });
    tab.addEventListener('keydown', (e) => {
      let next = null;
      if (e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
      else if (e.key === 'ArrowLeft') next = tabs[(i - 1 + tabs.length) % tabs.length];
      else if (e.key === 'Home') [next] = tabs;
      else if (e.key === 'End') next = tabs[tabs.length - 1];
      if (next) {
        e.preventDefault();
        activate(next, true);
      }
    });
  });

  search.addEventListener('input', () => {
    const q = search.value.trim().toLowerCase();
    root.classList.toggle('is-searching', !!q);
    let total = 0;
    [...panels.children].forEach((panel, i) => {
      let n = 0;
      panel.querySelectorAll('li').forEach((li) => {
        const ok = !q || li.dataset.search.includes(q);
        li.hidden = !ok;
        if (ok) n += 1;
      });
      total += n;
      if (q) panel.hidden = n === 0;
      else panel.hidden = tabs[i].getAttribute('aria-selected') !== 'true';
    });
    emptyMsg.hidden = !q || total > 0;
    status.textContent = q ? `${total} market${total === 1 ? '' : 's'} found` : '';
  });

  root.append(search, tablist, panels, emptyMsg, status);
  return root;
}

export default function decorate(block) {
  instance += 1;
  const uid = `ms${instance}`;
  const regions = parseRegions(block);
  if (!regions.length) {
    block.replaceChildren();
    return;
  }
  const current = findCurrent(regions);
  const selector = buildSelector(regions, uid, current);

  if (!block.classList.contains('modal')) {
    block.replaceChildren(selector);
    return;
  }

  /* ---------- modal variant: market bar + dialog opened on load ---------- */
  const name = current ? `Massey Ferguson ${current.country}` : 'Massey Ferguson';
  const openBtn = el('button', { type: 'button', class: 'ms-change', 'aria-haspopup': 'dialog' }, 'Change market \u2197');
  const bar = el(
    'div',
    { class: 'ms-bar' },
    el('p', {}, 'You\u2019re viewing ', el('strong', {}, name), current && current.language ? ` \u00b7 ${current.language}` : ''),
    openBtn,
  );

  const titleId = `${uid}-title`;
  const closeBtn = el('button', { type: 'button', class: 'ms-close', 'aria-label': 'Close' });
  const dialog = el(
    'dialog',
    { class: 'ms-dialog', 'aria-labelledby': titleId },
    el('div', { class: 'ms-head' }, el('h2', { id: titleId }, 'Select your market'), closeBtn),
    el('div', { class: 'ms-body' }, selector),
  );

  let opener = null;
  const open = () => {
    if (dialog.open) return;
    opener = document.activeElement;
    try {
      dialog.showModal();
    } catch (e) {
      dialog.setAttribute('open', '');
    }
    document.body.classList.add('ms-modal-open');
  };
  closeBtn.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    document.body.classList.remove('ms-modal-open');
    if (opener && opener.isConnected && typeof opener.focus === 'function') opener.focus();
  });
  dialog.addEventListener('click', (e) => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    const inside = e.clientX >= r.left && e.clientX <= r.right
      && e.clientY >= r.top && e.clientY <= r.bottom;
    if (!inside) dialog.close();
  });
  openBtn.addEventListener('click', open);

  // the dialog lives in a body-level portal so it can open while the section is still hidden
  const portal = el('div', { class: 'market-selector ms-portal' }, dialog);
  document.body.append(portal);
  block.replaceChildren(bar);
  // open on load
  setTimeout(open, 0);
}
