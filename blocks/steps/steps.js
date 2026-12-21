/**
 * Steps block: each row is one step (h3 + p, optional picture).
 * Auto-numbered 01, 02… Variants: `vertical`, `cols-4`.
 * @param {Element} block
 */
export default function decorate(block) {
  const vertical = block.classList.contains('vertical');
  const list = document.createElement('ol');
  list.className = 'steps-list';

  [...block.children].forEach((row) => {
    if (!row.textContent.trim() && !row.querySelector('picture')) return;

    const item = document.createElement('li');
    item.className = 'steps-item';

    const number = document.createElement('span');
    number.className = 'steps-number';
    number.setAttribute('aria-hidden', 'true');
    item.append(number);

    const picture = row.querySelector('picture');
    if (picture) {
      const parent = picture.parentElement;
      const media = document.createElement('div');
      media.className = 'steps-media';
      media.append(picture);
      if (parent && parent.tagName === 'P' && !parent.textContent.trim() && !parent.children.length) {
        parent.remove();
      }
      item.append(media);
      item.classList.add('steps-item-has-media');
    }

    const body = document.createElement('div');
    body.className = 'steps-body';
    [...row.children].forEach((cell) => {
      while (cell.firstChild) body.append(cell.firstChild);
    });
    [...body.childNodes].forEach((node) => {
      if (node.nodeType === Node.TEXT_NODE && !node.textContent.trim()) node.remove();
      else if (node.nodeType === Node.ELEMENT_NODE && !node.textContent.trim()
        && !node.querySelector('img, picture, span.icon')) node.remove();
    });
    if (body.children.length) item.append(body);

    list.append(item);
  });

  [...list.children].forEach((item, i) => {
    const n = i + 1;
    item.querySelector('.steps-number').textContent = vertical ? `${n}` : String(n).padStart(2, '0');
  });

  const cols = block.classList.contains('cols-4') ? 4 : Math.min(Math.max(list.children.length, 1), 4);
  block.style.setProperty('--steps-cols', cols);
  block.textContent = '';
  block.append(list);
}
