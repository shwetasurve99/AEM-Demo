import { decorateIcons, toClassName } from '../../scripts/aem.js';

const TYPES = ['Dealership', 'Service', 'Parts', 'Service Vehicle'];
const DISTANCES = [
  ['all', 'Any distance'],
  ['50', 'Within 50 mi'],
  ['100', 'Within 100 mi'],
  ['200', 'Within 200 mi'],
];
const TRUCK_NOTE = 'Service truck icons illustrate coverage ranges only and do not indicate current truck locations.';
const PREF_KEY = 'mf-preferred-dealer';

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

const icon = (name) => el('span', { class: `icon icon-${name}` });
const text = (cell) => (cell ? cell.textContent.replace(/\s+/g, ' ').trim() : '');

function addressLines(cell) {
  if (!cell) return [];
  const clone = cell.cloneNode(true);
  clone.querySelectorAll('br').forEach((br) => br.replaceWith('\n'));
  const blocks = clone.querySelectorAll('p, li');
  const raw = blocks.length ? [...blocks].map((p) => p.textContent).join('\n') : clone.textContent;
  return raw.split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
}

function normaliseType(value) {
  const t = value.toLowerCase();
  return TYPES.find((type) => type.toLowerCase() === t) || value || 'Dealership';
}

function telHref(phone) {
  const digits = phone.replace(/[^\d+]/g, '');
  if (!digits) return '';
  if (digits.startsWith('+')) return `tel:${digits}`;
  if (digits.length === 10) return `tel:+1${digits}`;
  return `tel:${digits}`;
}

function readPreferred() {
  try { return localStorage.getItem(PREF_KEY) || ''; } catch (e) { return ''; }
}

function writePreferred(name) {
  try {
    if (name) localStorage.setItem(PREF_KEY, name);
    else localStorage.removeItem(PREF_KEY);
  } catch (e) { /* storage unavailable */ }
}

function parseRows(block) {
  let brands = [];
  const dealers = [];
  [...block.children].forEach((row) => {
    const cells = [...row.children];
    if (!cells.length) return;
    const first = text(cells[0]);
    if (toClassName(first) === 'brands' && cells.length <= 2) {
      brands = text(cells[1]).split(',').map((b) => b.trim()).filter(Boolean);
      return;
    }
    if (!first) return;
    const phoneLink = cells[3] && cells[3].querySelector('a[href^="tel:"]');
    const distance = parseFloat(text(cells[4]).replace(/[^\d.]/g, ''));
    dealers.push({
      name: first,
      type: normaliseType(text(cells[1])),
      lines: addressLines(cells[2]),
      phone: text(cells[3]),
      tel: phoneLink ? phoneLink.getAttribute('href') : telHref(text(cells[3])),
      distance: Number.isFinite(distance) ? distance : null,
    });
  });
  return { brands, dealers };
}

/** Accessible dropdown (button + listbox) */
function dropdown(id, defaultLabel, options, onChange) {
  const label = el('span', {}, defaultLabel);
  const btn = el('button', {
    type: 'button', class: 'dl-dd-btn', 'aria-haspopup': 'listbox', 'aria-expanded': 'false', 'aria-controls': `${id}-menu`,
  }, label, el('span', { class: 'dl-chev', 'aria-hidden': 'true' }));
  const menu = el('ul', {
    class: 'dl-dd-menu', id: `${id}-menu`, role: 'listbox', 'aria-label': defaultLabel, hidden: true,
  });
  const wrap = el('div', { class: 'dl-dd' }, btn, menu);
  const opts = options.map(([value, optText], i) => {
    const li = el('li', {
      role: 'option', tabindex: '-1', 'data-value': value, 'aria-selected': i === 0 ? 'true' : 'false',
    }, optText);
    menu.append(li);
    return li;
  });

  const close = (focusBtn) => {
    menu.hidden = true;
    wrap.classList.remove('open');
    btn.setAttribute('aria-expanded', 'false');
    if (focusBtn) btn.focus();
  };
  const open = () => {
    document.querySelectorAll('.dealer-locator .dl-dd.open').forEach((d) => {
      if (d !== wrap) d.dispatchEvent(new CustomEvent('dl-close'));
    });
    menu.hidden = false;
    wrap.classList.add('open');
    btn.setAttribute('aria-expanded', 'true');
    (opts.find((o) => o.getAttribute('aria-selected') === 'true') || opts[0]).focus();
  };
  const select = (li) => {
    opts.forEach((o) => o.setAttribute('aria-selected', o === li ? 'true' : 'false'));
    const { value } = li.dataset;
    label.textContent = value === 'all' ? defaultLabel : li.textContent;
    wrap.classList.toggle('active', value !== 'all');
    onChange(value);
    close(true);
  };

  wrap.addEventListener('dl-close', () => close(false));
  btn.addEventListener('click', () => (menu.hidden ? open() : close(false)));
  btn.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      open();
    }
  });
  menu.addEventListener('click', (e) => {
    const li = e.target.closest('[role="option"]');
    if (li) select(li);
  });
  menu.addEventListener('keydown', (e) => {
    const idx = opts.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      opts[Math.min(idx + 1, opts.length - 1)].focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      opts[Math.max(idx - 1, 0)].focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      opts[0].focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      opts[opts.length - 1].focus();
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (idx > -1) select(opts[idx]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      close(true);
    } else if (e.key === 'Tab') {
      close(false);
    }
  });
  wrap.addEventListener('focusout', (e) => {
    if (!wrap.contains(e.relatedTarget)) close(false);
  });
  return wrap;
}

export default function decorate(block) {
  instance += 1;
  const uid = `dl${instance}`;
  const { brands: authoredBrands, dealers } = parseRows(block);
  const brands = authoredBrands.length ? authoredBrands : ['Massey Ferguson'];
  const params = new URLSearchParams(window.location.search);
  const initialQ = (params.get('q') || '').trim();

  /* ---------- title: from the section's default content, else built-in ---------- */
  const title = el('div', { class: 'dl-title' });
  const section = block.closest('.section');
  const wrapper = block.closest('.dealer-locator-wrapper') || block;
  const siblings = section ? [...section.children] : [];
  const defaultContent = siblings
    .filter((c) => c.classList.contains('default-content-wrapper'))
    .filter((dc) => siblings.indexOf(dc) < siblings.indexOf(wrapper))
    .pop();
  if (defaultContent && defaultContent.querySelector('h1, h2')) {
    title.append(...defaultContent.childNodes);
    defaultContent.remove();
  } else {
    title.append(el('p', { class: 'dl-eyebrow' }, 'Dealer locator'), el('h1', {}, 'Find a Dealer'));
  }
  const firstP = title.querySelector(':scope > p:first-child');
  if (firstP && firstP.nextElementSibling && /^H[1-3]$/.test(firstP.nextElementSibling.tagName)) {
    firstP.classList.add('dl-eyebrow');
  }

  /* ---------- search form ---------- */
  const brandSel = el('select', { id: `${uid}-brand`, name: 'brand', required: true });
  brands.forEach((b) => brandSel.append(el('option', {}, b)));
  const cityInput = el('input', {
    id: `${uid}-city`, name: 'q', type: 'text', required: true, value: initialQ || undefined, placeholder: 'Town, city or ZIP code', autocomplete: 'address-level2',
  });
  const clearBtn = el('button', { type: 'button', class: 'dl-clear', 'aria-label': 'Clear town or city' });
  const nameInput = el('input', {
    id: `${uid}-name`, name: 'dealership', type: 'text', placeholder: 'Search by dealership name',
  });
  const req = () => el('span', { class: 'dl-req', 'aria-hidden': 'true' }, '*');
  const searchBtn = el('button', { type: 'submit', class: 'button primary dl-search-btn' }, 'Search', icon('search'));
  const geoBtn = el('button', { type: 'button', class: 'button secondary dl-geo' }, icon('pin'), 'Location');

  const form = el(
    'form',
    { class: 'dl-search', autocomplete: 'off', role: 'search' },
    title,
    el('div', { class: 'dl-field' }, el('label', { for: brandSel.id }, 'Brands ', req()), el('div', { class: 'dl-select' }, brandSel)),
    el('div', { class: 'dl-field' }, el('label', { for: cityInput.id }, 'Town / City ', req()), el('div', { class: 'dl-input' }, cityInput, clearBtn)),
    el('div', { class: 'dl-field' }, el('label', { for: nameInput.id }, 'Dealership'), el('div', { class: 'dl-input' }, nameInput)),
    el('div', { class: 'dl-actions' }, searchBtn, geoBtn),
  );

  /* ---------- filters / results ---------- */
  let fType = 'all';
  let fDist = 'all';
  let fName = '';
  const count = el('p', { class: 'dl-count', role: 'status', 'aria-live': 'polite' });
  const list = el('ol', { class: 'dl-results', 'aria-label': 'Dealer results' });
  const empty = el('p', { class: 'dl-empty', hidden: true }, 'No dealers match these filters. Try a wider distance or a different type.');

  /* ---------- map ---------- */
  const iframe = el('iframe', {
    title: 'Dealer map',
    loading: 'lazy',
    referrerpolicy: 'no-referrer-when-downgrade',
    allowfullscreen: true,
  });
  const map = el('div', { class: 'dl-map' }, el('span', { class: 'dl-map-fallback' }, 'Map loads here when opened in a browser'), iframe);
  const setMap = (q, z = 10) => {
    if (!q) return;
    iframe.src = `https://maps.google.com/maps?q=${encodeURIComponent(q)}&z=${z}&output=embed`;
  };

  const items = [];
  let letter = 0;
  const preferred = readPreferred();

  const updatePrefButtons = (activeName) => {
    list.querySelectorAll('.dl-pref').forEach((b) => {
      const on = b.dataset.name === activeName;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.textContent = on ? '\u2713 Preferred Dealer' : 'Select as Preferred Dealer';
    });
  };

  dealers.forEach((d) => {
    const isTruck = d.type === 'Service Vehicle';
    const q = d.lines.join(', ') || d.name;
    const li = el('li', { class: `dl-res${isTruck ? ' is-truck' : ''}`, 'data-type': d.type });
    li.dataset.q = q;
    if (d.distance !== null) li.dataset.dist = String(d.distance);

    const pin = el('div', { class: 'dl-res-pin' });
    if (isTruck) {
      pin.append(el('span', { class: 'dl-tpin', 'aria-hidden': 'true' }, icon('truck')));
    } else {
      const ch = String.fromCharCode(65 + (letter % 26));
      letter += 1;
      pin.append(el('span', { class: 'dl-pin', 'aria-hidden': 'true' }, ch));
    }
    if (d.distance !== null) pin.append(el('span', { class: 'dl-mi' }, `${d.distance} mi`));

    const bodyEl = el('div', { class: 'dl-res-body' });
    const selectBtn = el('button', { type: 'button', class: 'dl-res-name', 'aria-pressed': 'false' }, d.name);
    bodyEl.append(
      el('h3', {}, selectBtn),
      el('p', { class: 'dl-res-type' }, d.type),
    );
    if (d.lines.length) {
      const addr = el('p', { class: 'dl-res-addr' });
      d.lines.forEach((line, i) => {
        if (i) addr.append(el('br'));
        addr.append(line);
      });
      bodyEl.append(addr);
    }
    if (isTruck) bodyEl.append(el('p', { class: 'dl-res-note' }, TRUCK_NOTE));
    if (d.phone) {
      bodyEl.append(d.tel ? el('a', { class: 'dl-res-tel', href: d.tel }, d.phone) : el('p', { class: 'dl-res-tel' }, d.phone));
    }
    if (!isTruck) {
      const pref = el('button', { type: 'button', class: 'button primary dl-pref', 'aria-pressed': 'false' }, 'Select as Preferred Dealer');
      pref.dataset.name = d.name;
      pref.addEventListener('click', () => {
        const on = !pref.classList.contains('is-on');
        writePreferred(on ? d.name : '');
        updatePrefButtons(on ? d.name : '');
      });
      bodyEl.append(pref);
    }
    const dirs = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(q)}`;
    bodyEl.append(el(
      'div',
      { class: 'dl-res-links' },
      el('a', {
        class: 'dl-link-arrow', href: dirs, target: '_blank', rel: 'noopener',
      }, 'Get Directions', el('span', { class: 'dl-sr-only' }, ` to ${d.name} (opens in a new tab)`)),
    ));

    li.append(pin, bodyEl);
    list.append(li);
    items.push({ li, d, selectBtn });
  });

  const selectItem = (item, moveMap = true) => {
    items.forEach((it) => {
      const on = it === item;
      it.li.classList.toggle('on', on);
      it.selectBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    if (item && moveMap) setMap(item.li.dataset.q, 10);
  };

  items.forEach((item) => {
    item.selectBtn.addEventListener('click', () => selectItem(item));
    item.li.addEventListener('click', (e) => {
      if (e.target.closest('a, button')) return;
      selectItem(item);
    });
  });

  const apply = () => {
    let n = 0;
    items.forEach(({ li, d }) => {
      const okType = fType === 'all' || d.type === fType;
      const okDist = fDist === 'all' || d.distance === null || d.distance <= parseFloat(fDist);
      const okName = !fName || d.name.toLowerCase().includes(fName.toLowerCase());
      const ok = okType && okDist && okName;
      li.hidden = !ok;
      if (ok) n += 1;
    });
    count.textContent = `${n} result${n === 1 ? '' : 's'} found`;
    empty.hidden = n > 0;
    list.hidden = n === 0;
  };

  const filters = el(
    'div',
    { class: 'dl-filters', role: 'group', 'aria-label': 'Filter results' },
    dropdown(`${uid}-type`, 'All Types', [['all', 'All Types'], ...TYPES.map((t) => [t, t])], (v) => { fType = v; apply(); }),
    dropdown(`${uid}-dist`, 'Distance', DISTANCES, (v) => { fDist = v; apply(); }),
  );

  /* ---------- behaviour ---------- */
  clearBtn.addEventListener('click', () => {
    cityInput.value = '';
    cityInput.focus();
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = cityInput.value.trim();
    fName = nameInput.value.trim();
    apply();
    if (!q) {
      cityInput.focus();
      cityInput.reportValidity();
      return;
    }
    setMap(`${fName ? `${fName} ` : ''}${q}`, 8);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('q', q);
      window.history.replaceState(null, '', url);
    } catch (err) { /* ignore */ }
  });

  geoBtn.addEventListener('click', () => {
    if (!navigator.geolocation) return;
    geoBtn.disabled = true;
    navigator.geolocation.getCurrentPosition((p) => {
      const c = `${p.coords.latitude.toFixed(4)},${p.coords.longitude.toFixed(4)}`;
      cityInput.value = 'My location';
      setMap(c, 9);
      geoBtn.disabled = false;
    }, () => { geoBtn.disabled = false; }, { timeout: 10000 });
  });

  /* ---------- render ---------- */
  const panel = el('div', { class: 'dl-panel' }, form, filters, count, list, empty);
  block.replaceChildren(panel, map);
  decorateIcons(block);

  if (preferred) updatePrefButtons(preferred);
  apply();

  const firstDealer = items.find((it) => it.d.type !== 'Service Vehicle') || items[0];
  if (firstDealer) selectItem(firstDealer, false);
  if (initialQ) setMap(initialQ, 8);
  else if (firstDealer) setMap(firstDealer.li.dataset.q, 8);
  else setMap('Massey Ferguson dealer', 4);
}
