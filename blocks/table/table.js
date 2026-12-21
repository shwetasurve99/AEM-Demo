const ICONS = {
  yes: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true" focusable="false"><path d="M5 12.5l4.5 4.5L19 7"/></svg>',
  no: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6 6 18"/></svg>',
};

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** Moves cell content; a single wrapping <p> is unwrapped for tighter cells. */
function moveContent(from, to) {
  if (!from) return;
  const kids = [...from.childNodes]
    .filter((n) => n.nodeType !== Node.TEXT_NODE || n.textContent.trim());
  if (kids.length === 1 && kids[0].nodeName === 'P') {
    to.append(...kids[0].childNodes);
  } else {
    to.append(...from.childNodes);
  }
}

/** Replaces whole-cell "yes"/"no" with icons. Returns true if replaced. */
function decorateYesNo(cell) {
  const value = cell.textContent.trim().toLowerCase();
  if ((value !== 'yes' && value !== 'no') || cell.querySelector('picture, img, a')) return false;
  cell.textContent = '';
  const badge = el('span', `table-icon table-${value}`);
  badge.innerHTML = ICONS[value];
  badge.append(el('span', 'table-sr', value === 'yes' ? 'Yes' : 'No'));
  cell.append(badge);
  cell.classList.add('table-icon-cell');
  return true;
}

function findLabel(block) {
  const wrapper = block.parentElement;
  let prev = wrapper && wrapper.previousElementSibling;
  if (prev && prev.classList.contains('default-content-wrapper')) {
    const headings = prev.querySelectorAll('h1, h2, h3, h4, h5, h6');
    prev = headings[headings.length - 1];
    if (prev) {
      if (!prev.id) prev.id = `table-heading-${Math.random().toString(36).slice(2, 8)}`;
      return prev.id;
    }
  }
  return null;
}

function buildPlanCards(headCells, bodyRows) {
  const cards = el('div', 'table-cards');
  for (let col = 1; col < headCells.length; col += 1) {
    const card = el('article', 'table-card');
    const title = el('h3', 'table-card-title', headCells[col].textContent.trim());
    card.append(title);
    bodyRows.forEach((cells) => {
      const cell = cells[col];
      if (!cell || (!cell.textContent.trim() && !cell.querySelector('picture, img, .table-icon'))) return;
      const row = el('div', 'table-card-row');
      const label = cells[0] ? cells[0].textContent.trim() : '';
      if (label) row.append(el('h4', 'table-card-label', label));
      const value = el('div', 'table-card-value');
      [...cell.childNodes].forEach((n) => value.append(n.cloneNode(true)));
      row.append(value);
      card.append(row);
    });
    cards.append(card);
  }
  return cards;
}

export default function decorate(block) {
  const rows = [...block.children].filter((row) => row.children.length);
  if (!rows.length) return;

  const plans = block.classList.contains('plans');
  const highlightLast = block.classList.contains('highlight-last');
  const colCount = Math.max(...rows.map((r) => r.children.length));

  const table = el('table');
  const thead = el('thead');
  const tbody = el('tbody');
  table.append(thead, tbody);

  // header row
  const headRow = el('tr');
  const headCells = [];
  for (let i = 0; i < colCount; i += 1) {
    const source = rows[0].children[i];
    const th = el('th');
    if (source && source.textContent.trim()) {
      th.scope = 'col';
      if (plans) {
        const span = el('span');
        moveContent(source, span);
        th.append(span);
      } else {
        moveContent(source, th);
      }
    } else {
      th.classList.add('table-corner');
    }
    headRow.append(th);
    headCells.push(th);
  }
  thead.append(headRow);

  // body rows
  const bodyRows = [];
  rows.slice(1).forEach((row) => {
    const tr = el('tr');
    const cells = [];
    for (let i = 0; i < colCount; i += 1) {
      const source = row.children[i];
      const cell = el(i === 0 ? 'th' : 'td');
      if (i === 0) cell.scope = 'row';
      moveContent(source, cell);
      if (i > 0) decorateYesNo(cell);
      tr.append(cell);
      cells.push(cell);
    }
    tbody.append(tr);
    bodyRows.push(cells);
  });

  // centre short / icon-only data columns (comparison tables)
  if (!plans) {
    for (let col = 1; col < colCount; col += 1) {
      const short = bodyRows.every((cells) => cells[col].classList.contains('table-icon-cell')
        || cells[col].textContent.trim().length <= 32);
      if (short && bodyRows.length) {
        headCells[col].classList.add('table-center');
        bodyRows.forEach((cells) => cells[col].classList.add('table-center'));
      }
    }
  }

  if (highlightLast && colCount > 1) {
    headCells[colCount - 1].classList.add('table-highlight');
    bodyRows.forEach((cells) => cells[colCount - 1].classList.add('table-highlight'));
  }

  const wrap = el('div', 'table-wrap');
  wrap.tabIndex = 0;
  wrap.setAttribute('role', 'region');
  const labelId = findLabel(block);
  if (labelId) wrap.setAttribute('aria-labelledby', labelId);
  else wrap.setAttribute('aria-label', 'Table');
  wrap.append(table);

  block.textContent = '';
  block.append(wrap);
  if (plans && colCount > 1) block.append(buildPlanCards(headCells, bodyRows));
}
