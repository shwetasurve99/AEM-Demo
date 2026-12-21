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
 * A picture-only paragraph followed by small headings (h4–h6) in a text column
 * is a person byline: render it as a compact avatar card.
 * @param {Element} col
 */
function decoratePerson(col) {
  [...col.querySelectorAll(':scope > p')].forEach((p) => {
    if (!p.querySelector(':scope > picture') || p.textContent.trim()) return;
    const heads = [];
    let next = p.nextElementSibling;
    while (next && /^H[4-6]$/.test(next.tagName)) {
      heads.push(next);
      next = next.nextElementSibling;
    }
    if (!heads.length) return;
    const card = document.createElement('div');
    card.className = 'columns-person';
    const text = document.createElement('div');
    p.replaceWith(card);
    text.append(...heads);
    card.append(p, text);
  });
}

/**
 * Columns block: each row lays its cells out side by side (stacked on mobile).
 * Variants: split, intro, panel, stretch, event, bordered.
 * @param {Element} block
 */
export default function decorate(block) {
  const rows = [...block.children];
  if (!rows.length) return;

  const cols = Math.max(...rows.map((row) => row.children.length), 1);
  block.classList.add(`columns-${cols}-cols`);

  rows.forEach((row) => {
    [...row.children].forEach((col) => {
      const pic = col.querySelector('picture');
      if (pic) {
        const picWrapper = pic.closest('div');
        // picture is the only content in the column
        if (picWrapper && picWrapper.children.length === 1 && !picWrapper.textContent.trim()) {
          picWrapper.classList.add('columns-img-col');
        }
      }
      if (!col.classList.contains('columns-img-col')) {
        col.classList.add('columns-text-col');
        decorateEyebrow(col);
        decoratePerson(col);
      }
    });
  });
}
