function unwrapSingleParagraph(cell, target) {
  const kids = [...cell.children];
  if (kids.length === 1 && kids[0].tagName === 'P') target.append(...kids[0].childNodes);
  else target.append(...cell.childNodes);
}

export default function decorate(block) {
  const items = [];
  [...block.children].forEach((row) => {
    const cells = [...row.children];
    const question = cells[0];
    const answer = cells[1];
    if (!question || !question.textContent.trim()) {
      row.remove();
      return;
    }

    const details = document.createElement('details');
    details.className = 'accordion-item';

    const summary = document.createElement('summary');
    summary.className = 'accordion-item-label';
    const label = document.createElement('span');
    unwrapSingleParagraph(question, label);
    summary.append(label);

    const body = document.createElement('div');
    body.className = 'accordion-item-body';
    if (answer) body.append(...answer.childNodes);
    // further cells (authors sometimes split long answers) are appended too
    cells.slice(2).forEach((extra) => body.append(...extra.childNodes));

    details.append(summary, body);
    items.push(details);
  });

  block.textContent = '';
  block.append(...items);
}
