export default function decorate(block) {
  const links = [...block.querySelectorAll('a[href]')];
  const nav = document.createElement('nav');
  nav.setAttribute('aria-label', 'Quick actions');

  links.forEach((a) => {
    const label = a.textContent.replace(/\s+/g, ' ').trim();
    if (!label) return;
    a.className = 'button primary';
    if (!a.title) a.title = label;
    if (a.getAttribute('href').includes('/modals/')) a.setAttribute('aria-haspopup', 'dialog');
    nav.append(a);
  });

  if (!nav.children.length) {
    block.closest('.cta-dock-wrapper')?.remove();
    block.remove();
    return;
  }

  if (nav.children.length % 2 === 1) nav.classList.add('cta-dock-odd');
  block.replaceChildren(nav);
  document.body.classList.add('has-cta-dock');
}
