import {
  loadHeader,
  loadFooter,
  decorateIcons,
  decorateSections,
  decorateBlock,
  decorateBlocks,
  decorateTemplateAndTheme,
  waitForFirstImage,
  loadSection,
  loadSections,
  loadCSS,
  buildBlock,
  readBlockConfig,
  toClassName,
} from './aem.js';

if (window.trustedTypes && window.trustedTypes.createPolicy) {
  const innerTT = window.trustedTypes.createPolicy('tt-inner', {
    createHTML: (s) => s, // avoid stack overflow
  });

  window.trustedTypes.createPolicy('default', {
    createHTML: (input, type, sink) => {
      let processedInput = input;
      if (/srcdoc\s*=/i.test(processedInput)) {
        const doc = new DOMParser().parseFromString(innerTT.createHTML(processedInput), 'text/html');
        doc.querySelectorAll('iframe[srcdoc]').forEach((el) => el.removeAttribute('srcdoc'));
        processedInput = doc.body.innerHTML;
      }
      if (sink.includes('createContextualFragment') || sink.includes('Document write')) {
        const doc = new DOMParser().parseFromString(innerTT.createHTML(processedInput), 'text/html');
        doc.querySelectorAll('script').forEach((el) => el.remove());
        processedInput = doc.body.innerHTML;
      }
      return processedInput;
    },
    createScriptURL: (input) => input,
    createScript: (input) => input,
  });
}

/**
 * load fonts.css and set a session storage flag
 */
async function loadFonts() {
  await loadCSS(`${window.hlx.codeBasePath}/styles/fonts.css`);
  try {
    if (!window.location.hostname.includes('localhost')) sessionStorage.setItem('fonts-loaded', 'true');
  } catch (e) {
    // do nothing
  }
}

/**
 * Turns `/widgets/...` links into widget blocks.
 * @param {Element} main The container element
 */
function buildWidgetAutoBlocks(main) {
  const widgetLinks = [...main.querySelectorAll('a[href*="/widgets/"]')];
  widgetLinks.forEach((link) => {
    if (link.closest('.widget')) return;
    const newLink = link.cloneNode(true);
    const widgetBlock = buildBlock('widget', { elems: [newLink] });
    const p = link.closest('p');
    if (
      p
      && p.querySelectorAll('a').length === 1
      && p.querySelector('a') === link
      && p.textContent.trim() === link.textContent.trim()
    ) {
      p.replaceWith(widgetBlock);
    } else {
      link.replaceWith(widgetBlock);
    }
  });
}

/**
 * Turns a paragraph holding only a link to an .mp4 file into a video block.
 * A picture in the paragraph immediately before it becomes the poster.
 * @param {Element} main The container element
 */
function buildVideoAutoBlocks(main) {
  main.querySelectorAll('a[href$=".mp4"]').forEach((link) => {
    if (link.closest('.video')) return;
    const p = link.closest('p');
    if (!p || p.textContent.trim() !== link.textContent.trim()) return;
    const prev = p.previousElementSibling;
    const picture = prev && prev.querySelector(':scope > picture') && prev.textContent.trim() === ''
      ? prev.querySelector('picture') : null;
    const block = buildBlock('video', [[link.cloneNode(true)], [picture || '']]);
    if (picture) prev.remove();
    p.replaceWith(block);
  });
}

/**
 * Builds all synthetic blocks in a container element.
 * @param {Element} main The container element
 */
function buildAutoBlocks(main) {
  try {
    // auto load `*/fragments/*` references
    const fragments = [...main.querySelectorAll('a[href*="/fragments/"]')].filter((f) => !f.closest('.fragment'));
    if (fragments.length > 0) {
      // eslint-disable-next-line import/no-cycle
      import('../blocks/fragment/fragment.js').then(({ loadFragment }) => {
        fragments.forEach(async (fragment) => {
          try {
            const { pathname } = new URL(fragment.href);
            const frag = await loadFragment(pathname);
            fragment.parentElement.replaceWith(...frag.children);
          } catch (error) {
            // eslint-disable-next-line no-console
            console.error('Fragment loading failed', error);
          }
        });
      });
    }
    buildWidgetAutoBlocks(main);
    buildVideoAutoBlocks(main);
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Auto Blocking failed', error);
  }
}

/**
 * Decorates formatted links to style them as buttons.
 * @param {HTMLElement} main The main container element
 */
function decorateButtons(main) {
  main.querySelectorAll('p a[href]').forEach((a) => {
    a.title = a.title || a.textContent;
    const p = a.closest('p');
    const text = a.textContent.trim();

    // quick structural checks
    if (a.querySelector('img') || p.textContent.trim() !== text) return;

    // skip URL display links
    try {
      if (new URL(a.href).href === new URL(text, window.location).href) return;
    } catch { /* continue */ }

    // require authored formatting for buttonization
    const strong = a.closest('strong');
    const em = a.closest('em');
    if (!strong && !em) return;

    p.className = 'button-wrapper';
    a.className = 'button';
    if (strong && em) { // high-impact call-to-action
      a.classList.add('accent');
      const outer = strong.contains(em) ? strong : em;
      outer.replaceWith(a);
    } else if (strong) {
      a.classList.add('primary');
      strong.replaceWith(a);
    } else {
      a.classList.add('secondary');
      em.replaceWith(a);
    }
  });
}

/**
 * Decorates the main element.
 * @param {Element} main The main element
 */
// eslint-disable-next-line import/prefer-default-export
export function decorateMain(main) {
  // normalise bare images (some renderers omit <picture>) so blocks see one shape
  main.querySelectorAll('img').forEach((img) => {
    if (img.closest('picture')) return;
    const picture = document.createElement('picture');
    img.replaceWith(picture);
    picture.append(img);
  });
  decorateIcons(main);
  buildAutoBlocks(main);
  decorateSections(main);
  // eslint-disable-next-line no-use-before-define
  decorateSectionMetadata(main);
  // eslint-disable-next-line no-use-before-define
  decorateEyebrows(main);
  decorateBlocks(main);
  // auto-blocks built inside an authored block's cell (e.g. video in columns)
  main.querySelectorAll('.block div.video:not(.block)').forEach(decorateBlock);
  decorateButtons(main);
}

/**
 * Applies section-metadata blocks: `style` → section classes, `id` → section id,
 * anything else → data attributes. Removes the metadata block afterwards.
 * @param {Element} main The main element
 */
function decorateSectionMetadata(main) {
  main.querySelectorAll(':scope > .section > div > .section-metadata, :scope > .section > .section-metadata').forEach((meta) => {
    const section = meta.closest('.section');
    const config = readBlockConfig(meta);
    Object.entries(config).forEach(([key, value]) => {
      const val = Array.isArray(value) ? value.join(',') : String(value);
      if (key === 'style') {
        val.split(',').map((s) => toClassName(s.trim())).filter(Boolean)
          .forEach((cls) => section.classList.add(cls));
      } else if (key === 'id') {
        section.id = toClassName(val);
      } else {
        section.dataset[key.replace(/-([a-z])/g, (g) => g[1].toUpperCase())] = val;
      }
    });
    const wrapper = meta.parentElement;
    meta.remove();
    if (wrapper !== section && !wrapper.children.length) wrapper.remove();
  });
}

/**
 * Marks short lead-in paragraphs placed directly before a heading as eyebrows.
 * @param {Element} main The main element
 */
function decorateEyebrows(main) {
  main.querySelectorAll('p:first-child').forEach((p) => {
    const next = p.nextElementSibling;
    const text = p.textContent.trim();
    if (!next || !/^H[1-3]$/.test(next.tagName)) return;
    if (!text || text.length >= 60 || p.querySelector('a, picture, img')) return;
    p.classList.add('eyebrow');
  });
}

/**
 * Opens links to /modals/... in a dialog.
 */
function setupModalLinks() {
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href*="/modals/"]');
    if (!link) return;
    try {
      const url = new URL(link.href, window.location);
      if (url.origin !== window.location.origin || !url.pathname.startsWith('/modals/')) return;
    } catch {
      return;
    }
    e.preventDefault();
    import('../blocks/modal/modal.js').then((m) => m.openModal(link.href));
  });
}

/**
 * Loads everything needed to get to LCP.
 * @param {Element} doc The container element
 */
async function loadEager(doc) {
  document.documentElement.lang = 'en';
  decorateTemplateAndTheme();
  const main = doc.querySelector('main');
  if (main) {
    decorateMain(main);
    document.body.classList.add('appear');
    await loadSection(main.querySelector('.section'), waitForFirstImage);
  }

  try {
    /* if desktop (proxy for fast connection) or fonts already loaded, load fonts.css */
    if (window.innerWidth >= 900 || sessionStorage.getItem('fonts-loaded')) {
      loadFonts();
    }
  } catch (e) {
    // do nothing
  }
}

/**
 * Loads everything that doesn't need to be delayed.
 * @param {Element} doc The container element
 */
async function loadLazy(doc) {
  setupModalLinks();
  loadHeader(doc.querySelector('body > header'));

  const main = doc.querySelector('main');
  await loadSections(main);

  const { hash } = window.location;
  const element = hash ? doc.getElementById(hash.substring(1)) : false;
  if (hash && element) element.scrollIntoView();

  loadFooter(doc.querySelector('body > footer'));

  loadCSS(`${window.hlx.codeBasePath}/styles/lazy-styles.css`);
  loadFonts();
}

/**
 * Loads everything that happens a lot later,
 * without impacting the user experience.
 */
function loadDelayed() {
  import('./consent-check.js');
  // load anything that can be postponed to the latest here
}

async function loadPage() {
  await loadEager(document);
  await loadLazy(document);
  loadDelayed();
}

loadPage();
