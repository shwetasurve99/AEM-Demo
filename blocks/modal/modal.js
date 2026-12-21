/*
 * Modal
 * Opens a fragment (e.g. /modals/request-a-quote) or arbitrary nodes in a native <dialog>.
 * Pattern: https://www.aem.live/developer/block-collection/modal
 * Usage: links whose path contains /modals/ are routed here from scripts.js.
 */
import { loadCSS } from '../../scripts/aem.js';
// eslint-disable-next-line import/no-cycle
import { loadFragment } from '../fragment/fragment.js';

let modalCount = 0;

function closeButton(dialog) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'modal-close';
  button.setAttribute('aria-label', 'Close');
  button.addEventListener('click', () => dialog.close());
  return button;
}

/**
 * Builds a modal around the given nodes. Call showModal() on the result to open it.
 * @param {NodeList|Node[]} contentNodes content for the modal body
 * @param {object} [options]
 * @param {string} [options.title] heading text shown in the modal head
 * @param {boolean} [options.dark] use the dark form theme
 * @returns {Promise<{block: HTMLElement, dialog: HTMLDialogElement, showModal: Function}>}
 */
export async function createModal(contentNodes, options = {}) {
  try {
    await loadCSS(`${window.hlx?.codeBasePath || ''}/blocks/modal/modal.css`);
  } catch (e) {
    // styles are optional; continue
  }
  modalCount += 1;
  const id = `modal-${modalCount}`;
  const nodes = [...(contentNodes || [])];

  const body = document.createElement('div');
  body.className = 'modal-body';
  body.append(...nodes);

  // dark theme when requested or when the first section is a form-dark section
  const firstSection = body.querySelector(':scope > .section');
  const dark = options.dark ?? !!(firstSection && firstSection.classList.contains('form-dark'));

  // title: explicit, else first heading of the content (moved into the head)
  let titleText = options.title || '';
  if (!titleText) {
    const heading = body.querySelector('h1, h2, h3');
    if (heading) {
      titleText = heading.textContent.trim();
      const parent = heading.parentElement;
      heading.remove();
      if (parent && parent.classList.contains('default-content-wrapper') && !parent.children.length) {
        parent.remove();
      }
    }
  }

  const dialog = document.createElement('dialog');
  dialog.className = dark ? 'modal-dialog modal-dark form-dark' : 'modal-dialog';

  const head = document.createElement('div');
  head.className = 'modal-head';
  if (titleText) {
    const h2 = document.createElement('h2');
    h2.id = `${id}-title`;
    h2.textContent = titleText;
    head.append(h2);
    dialog.setAttribute('aria-labelledby', h2.id);
  } else {
    dialog.setAttribute('aria-label', 'Dialog');
  }
  head.append(closeButton(dialog));
  dialog.append(head, body);

  // close when clicking the backdrop (outside the dialog box)
  dialog.addEventListener('click', (e) => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    const inside = e.clientX >= r.left && e.clientX <= r.right
      && e.clientY >= r.top && e.clientY <= r.bottom;
    if (!inside) dialog.close();
  });

  const block = document.createElement('div');
  block.className = 'modal';
  block.id = id;
  block.append(dialog);
  (document.querySelector('main') || document.body).append(block);

  let opener = null;
  dialog.addEventListener('close', () => {
    if (!document.querySelector('.modal dialog[open]')) {
      document.body.classList.remove('modal-open');
    }
    block.remove();
    if (opener && typeof opener.focus === 'function' && opener.isConnected) opener.focus();
  });

  return {
    block,
    dialog,
    showModal: () => {
      opener = document.activeElement;
      dialog.showModal();
      document.body.classList.add('modal-open');
      // reset scroll and move focus to the close button
      setTimeout(() => {
        dialog.scrollTop = 0;
        body.scrollTop = 0;
      }, 0);
    },
  };
}

/**
 * Loads a fragment and opens it in a modal.
 * @param {string} fragmentUrl absolute URL or path, e.g. https://host/modals/request-a-quote
 */
export async function openModal(fragmentUrl) {
  if (!fragmentUrl) return null;
  let path = fragmentUrl;
  try {
    path = new URL(fragmentUrl, window.location.href).pathname;
  } catch (e) {
    // keep as given
  }
  path = path.replace(/\.(plain\.)?html$/, '').replace(/\/$/, '');
  const fragment = await loadFragment(path);
  if (!fragment) {
    // eslint-disable-next-line no-console
    console.warn(`modal: could not load ${path}`);
    return null;
  }
  const modal = await createModal(fragment.childNodes);
  modal.showModal();
  return modal;
}
