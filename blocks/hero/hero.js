/**
 * Marks a short, link-less paragraph directly followed by a heading as eyebrow.
 * @param {Element} container element whose first child may be an eyebrow
 */
function decorateEyebrow(container) {
  const first = container.firstElementChild;
  if (!first || first.tagName !== 'P') return;
  const next = first.nextElementSibling;
  if (!next || !/^H[1-3]$/.test(next.tagName)) return;
  const text = first.textContent.trim();
  if (!text || text.length >= 60 || first.querySelector('a, picture, img')) return;
  first.classList.add('eyebrow');
}

/**
 * Removes a picture from its wrapper, dropping the wrapper if it becomes empty.
 * @param {Element} picture
 * @returns {Element} the detached picture
 */
function detachPicture(picture) {
  const parent = picture.parentElement;
  picture.remove();
  if (parent && parent.tagName === 'P' && !parent.textContent.trim() && !parent.children.length) {
    parent.remove();
  }
  return picture;
}

/**
 * Hero block: image hero, page hero (no image), banner and home variants.
 * Accepts picture/content as two rows, two cells or a single cell.
 * @param {Element} block
 */
export default function decorate(block) {
  const cells = [...block.querySelectorAll(':scope > div > div')];
  const picture = block.querySelector('picture');

  if (picture) {
    detachPicture(picture);
    const img = picture.querySelector('img');
    if (img) {
      // the hero image is the LCP candidate
      img.loading = 'eager';
      img.setAttribute('fetchpriority', 'high');
      img.fetchPriority = 'high';
      if (img.getAttribute('alt') === null) img.setAttribute('alt', '');
    }
  }

  const content = document.createElement('div');
  content.className = 'hero-content';
  const inner = document.createElement('div');
  inner.className = 'hero-inner';
  content.append(inner);

  cells.forEach((cell) => {
    // move every remaining authored node of every cell into the content area
    while (cell.firstChild) inner.append(cell.firstChild);
  });
  // drop whitespace-only text nodes / empty paragraphs
  [...inner.childNodes].forEach((node) => {
    if (node.nodeType === Node.TEXT_NODE && !node.textContent.trim()) node.remove();
    else if (node.nodeType === Node.ELEMENT_NODE && node.tagName === 'P'
      && !node.textContent.trim() && !node.querySelector('img, picture, span.icon')) node.remove();
  });

  decorateEyebrow(inner);

  block.textContent = '';

  if (picture) {
    const media = document.createElement('div');
    media.className = 'hero-media';
    media.append(picture);
    block.append(media);
  } else {
    block.classList.add('hero-no-image');
  }

  if (inner.children.length) {
    block.append(content);
  } else {
    block.classList.add('hero-no-content');
  }
}
