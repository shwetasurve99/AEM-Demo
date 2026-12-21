/**
 * Stats block: rows of value | label (optional icon picture in any cell).
 * Renders a 4-up bordered strip; variant `dark` renders dark key-fact tiles.
 * @param {Element} block
 */
export default function decorate(block) {
  const list = document.createElement('ul');
  list.className = 'stats-list';

  [...block.children].forEach((row) => {
    const cells = [...row.children];
    if (!cells.length || !row.textContent.trim()) return;

    const item = document.createElement('li');
    item.className = 'stats-item';

    const picture = row.querySelector('picture');
    if (picture) {
      const parent = picture.parentElement;
      const icon = document.createElement('span');
      icon.className = 'stats-icon';
      icon.append(picture);
      if (parent && parent.tagName === 'P' && !parent.textContent.trim() && !parent.children.length) {
        parent.remove();
      }
      const img = picture.querySelector('img');
      if (img && img.getAttribute('alt') === null) img.setAttribute('alt', '');
      item.append(icon);
    }

    const value = document.createElement('p');
    value.className = 'stats-value';
    const label = document.createElement('div');
    label.className = 'stats-label';

    const textCells = cells.filter((cell) => cell.textContent.trim());
    if (textCells.length >= 2) {
      value.textContent = textCells[0].textContent.trim();
      textCells.slice(1).forEach((cell) => {
        while (cell.firstChild) label.append(cell.firstChild);
      });
    } else if (textCells.length === 1) {
      // single cell: first strong / first paragraph is the value, rest is the label
      const cell = textCells[0];
      const strong = cell.querySelector('strong, b');
      const valueEl = strong || cell.firstElementChild;
      value.textContent = (valueEl || cell).textContent.trim();
      if (valueEl) {
        const host = valueEl.closest('p') || valueEl;
        const hostIsValue = host.parentElement === cell
          && host.textContent.trim() === value.textContent;
        if (hostIsValue) host.remove();
        else valueEl.remove();
        while (cell.firstChild) label.append(cell.firstChild);
      }
    }

    // drop empty paragraphs left behind in the label
    label.querySelectorAll('p').forEach((p) => {
      if (!p.textContent.trim() && !p.querySelector('img, a')) p.remove();
    });

    if (value.textContent) item.append(value);
    if (label.textContent.trim()) item.append(label);
    if (item.children.length) list.append(item);
  });

  block.textContent = '';
  block.style.setProperty('--stats-cols', Math.min(Math.max(list.children.length, 1), 4));
  block.append(list);
}
