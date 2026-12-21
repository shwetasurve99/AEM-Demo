function decorateEyebrow(container) {
  const first = container.firstElementChild;
  if (!first || first.tagName !== 'P') return;
  const next = first.nextElementSibling;
  if (!next || !/^H[1-3]$/.test(next.tagName)) return;
  const text = first.textContent.trim();
  if (!text || text.length >= 60 || first.querySelector('a, picture, img')) return;
  first.classList.add('eyebrow');
}

let zipCount = 0;

/**
 * Builds the ZIP search form from the actions cell
 * (`<p>placeholder</p><p><a href="/find-a-dealer">Search</a></p>`).
 * @param {Element} actions
 * @returns {HTMLFormElement}
 */
function buildZipForm(actions) {
  const link = actions.querySelector('a[href]');
  const placeholderEl = [...actions.querySelectorAll('p, div, span')]
    .find((el) => el.textContent.trim() && !el.querySelector('a') && !el.closest('a'));
  const placeholder = placeholderEl ? placeholderEl.textContent.trim() : 'Enter ZIP or postal code';
  const target = link ? link.getAttribute('href') : '/find-a-dealer';
  const label = link ? link.textContent.trim() : 'Search';

  zipCount += 1;
  const id = `cta-zip-${zipCount}`;

  const form = document.createElement('form');
  form.className = 'cta-zip';
  form.setAttribute('role', 'search');
  form.noValidate = true;

  const inputLabel = document.createElement('label');
  inputLabel.className = 'cta-zip-label';
  inputLabel.htmlFor = id;
  inputLabel.textContent = placeholder;

  const input = document.createElement('input');
  input.type = 'text';
  input.id = id;
  input.name = 'q';
  input.placeholder = placeholder;
  input.autocomplete = 'postal-code';
  input.setAttribute('maxlength', '10');

  const button = document.createElement('button');
  button.type = 'submit';
  button.className = 'cta-zip-submit';
  button.textContent = label || 'Search';

  form.append(inputLabel, input, button);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const url = new URL(target, window.location.href);
    const value = input.value.trim();
    if (value) url.searchParams.set('q', value);
    else url.searchParams.delete('q');
    window.location.href = url.origin === window.location.origin
      ? `${url.pathname}${url.search}${url.hash}` : url.href;
  });
  return form;
}

/**
 * CTA block: heading + copy | buttons.
 * Variants: `dark`, `zip` (ZIP search form), `box` (rounded newsletter box).
 * @param {Element} block
 */
export default function decorate(block) {
  const cells = [...block.querySelectorAll(':scope > div > div')];

  const inner = document.createElement('div');
  inner.className = 'cta-inner';
  const content = document.createElement('div');
  content.className = 'cta-content';
  const actions = document.createElement('div');
  actions.className = 'cta-actions';

  if (cells.length >= 2) {
    // first cell = copy, the rest = actions
    while (cells[0].firstChild) content.append(cells[0].firstChild);
    cells.slice(1).forEach((cell) => {
      while (cell.firstChild) actions.append(cell.firstChild);
    });
  } else if (cells.length === 1) {
    // single cell: button paragraphs / trailing links become the actions
    [...cells[0].children].forEach((el) => {
      const onlyLink = el.tagName === 'P' && el.querySelector('a')
        && el.textContent.trim() === el.querySelector('a').textContent.trim();
      if (el.classList.contains('button-wrapper') || onlyLink) actions.append(el);
      else content.append(el);
    });
  }

  [content, actions].forEach((el) => {
    [...el.childNodes].forEach((node) => {
      if (node.nodeType === Node.TEXT_NODE && !node.textContent.trim()) node.remove();
      else if (node.nodeType === Node.ELEMENT_NODE && !node.textContent.trim()
        && !node.querySelector('img, picture, span.icon')) node.remove();
    });
  });

  decorateEyebrow(content);

  block.textContent = '';
  if (content.children.length) inner.append(content);

  if (block.classList.contains('zip')) {
    const form = buildZipForm(actions);
    actions.textContent = '';
    actions.append(form);
    inner.append(actions);
  } else if (actions.children.length) {
    inner.append(actions);
  }

  block.append(inner);
}
