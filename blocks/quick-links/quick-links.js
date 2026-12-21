/**
 * Quick-links block: rows of icon | <p><a>Title</a></p><p>Subtitle</p>.
 * Renders a bordered strip where the whole tile is the link.
 * @param {Element} block
 */
export default function decorate(block) {
  const list = document.createElement('ul');
  list.className = 'quick-links-list';

  [...block.children].forEach((row) => {
    if (!row.textContent.trim() && !row.querySelector('img, .icon')) return;

    const link = row.querySelector('a[href]');
    const iconSource = row.querySelector('span.icon, picture, img');

    const tile = document.createElement(link ? 'a' : 'div');
    tile.className = 'quick-links-tile';
    if (link) {
      tile.href = link.getAttribute('href');
      if (link.target) tile.target = link.target;
      if (link.rel) tile.rel = link.rel;
    }

    if (iconSource) {
      const icon = document.createElement('span');
      icon.className = 'quick-links-icon';
      icon.setAttribute('aria-hidden', 'true');
      icon.append(iconSource.tagName === 'IMG' && iconSource.closest('picture')
        ? iconSource.closest('picture') : iconSource);
      icon.querySelectorAll('img').forEach((img) => img.setAttribute('alt', ''));
      tile.append(icon);
    }

    // title = link text (or first text paragraph); subtitle = remaining text
    const texts = [...row.querySelectorAll('p, h2, h3, h4')]
      .filter((el) => el.textContent.trim() && !el.querySelector('p, h2, h3, h4'));
    let titleText = link ? link.textContent.trim() : '';
    const subtitleParts = [];
    texts.forEach((el) => {
      const text = el.textContent.trim();
      if (link && el.contains(link)) return;
      if (!titleText) titleText = text;
      else subtitleParts.push(text);
    });
    if (!titleText) {
      // bare text cells (wrapTextNodes normally wraps these in <p>)
      const cellText = [...row.children].map((c) => c.textContent.trim()).filter((t) => t);
      [titleText] = cellText;
      subtitleParts.push(...cellText.slice(1));
    }

    const text = document.createElement('span');
    text.className = 'quick-links-text';
    const title = document.createElement('strong');
    title.textContent = titleText || '';
    text.append(title);
    if (subtitleParts.length) {
      const small = document.createElement('small');
      small.textContent = subtitleParts.join(' ');
      text.append(small);
    }
    tile.append(text);

    const li = document.createElement('li');
    li.append(tile);
    list.append(li);
  });

  block.textContent = '';
  block.append(list);
}
