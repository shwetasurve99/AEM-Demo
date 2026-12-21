import { createOptimizedPicture } from '../../scripts/aem.js';

const PLAY_ICON = '<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true" focusable="false"><path d="M8 5.5v13l11-6.5z"/></svg>';

function isSameOrigin(src) {
  try {
    return new URL(src, window.location.href).origin === window.location.origin;
  } catch {
    return false;
  }
}

/**
 * Works out how to play a link.
 * @returns {{type: 'file'|'youtube'|'vimeo', src: string}|null}
 */
function getVideoSource(href) {
  let url;
  try {
    url = new URL(href, window.location.href);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^www\./, '').replace(/^m\./, '');

  if (/\.(mp4|webm|m4v|mov|ogv)$/i.test(url.pathname)) return { type: 'file', src: url.href };

  if (host === 'youtu.be' || host.endsWith('youtube.com') || host.endsWith('youtube-nocookie.com')) {
    let id = '';
    if (host === 'youtu.be') [, id] = url.pathname.split('/');
    else if (url.searchParams.get('v')) id = url.searchParams.get('v');
    else {
      const match = url.pathname.match(/\/(?:embed|shorts|live|v)\/([^/?#]+)/);
      if (match) [, id] = match;
    }
    if (!id) return null;
    const params = new URLSearchParams({ autoplay: '1', rel: '0', playsinline: '1' });
    const start = url.searchParams.get('t') || url.searchParams.get('start');
    if (start) params.set('start', parseInt(start, 10) || 0);
    return { type: 'youtube', src: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?${params}` };
  }

  if (host.endsWith('vimeo.com')) {
    const match = url.pathname.match(/(?:\/video)?\/(\d+)(?:\/([\da-f]+))?/);
    if (!match) return null;
    const params = new URLSearchParams({ autoplay: '1', dnt: '1' });
    if (match[2]) params.set('h', match[2]);
    return { type: 'vimeo', src: `https://player.vimeo.com/video/${match[1]}?${params}` };
  }

  return null;
}

function buildPlayer(source, title) {
  if (source.type === 'file') {
    const video = document.createElement('video');
    video.src = source.src;
    video.controls = true;
    video.autoplay = true;
    video.playsInline = true;
    video.setAttribute('playsinline', '');
    video.preload = 'auto';
    if (title) video.setAttribute('aria-label', title);
    return video;
  }
  const iframe = document.createElement('iframe');
  iframe.src = source.src;
  iframe.title = title || 'Video player';
  iframe.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media';
  iframe.allowFullscreen = true;
  iframe.referrerPolicy = 'strict-origin-when-cross-origin';
  return iframe;
}

export default function decorate(block) {
  // link may be in row 1 cell 1; picture in row 1 cell 2 or row 2 (either order tolerated)
  const link = [...block.querySelectorAll('a[href]')].find((a) => getVideoSource(a.href));
  const img = block.querySelector('picture img, img');
  const leftover = [...block.querySelectorAll(':scope > div > div > p, :scope > div > div > h2, :scope > div > div > h3')]
    .filter((node) => !node.querySelector('a, picture, img') && node.textContent.trim());

  if (!link) {
    // nothing playable: keep authored content visible rather than an empty tile
    block.classList.add('video-invalid');
    return;
  }

  const source = getVideoSource(link.href);
  const linkText = link.textContent.trim();
  const isUrlText = /^https?:\/\//i.test(linkText) || linkText === link.href;
  const title = (img && img.alt) || (!isUrlText && linkText) || 'video';

  const tile = document.createElement('div');
  tile.className = 'video-tile';

  if (img) {
    const picture = isSameOrigin(img.src)
      ? createOptimizedPicture(img.src, img.alt, false, [{ media: '(min-width: 600px)', width: '1200' }, { width: '750' }])
      : (img.closest('picture') || img);
    picture.classList.add('video-poster');
    if (!isSameOrigin(img.src)) img.loading = 'lazy';
    tile.append(picture);
  } else {
    tile.classList.add('video-tile-no-poster');
  }

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'video-play';
  button.setAttribute('aria-label', `Play ${title.replace(/^play\s+/i, '')}`);
  const icon = document.createElement('span');
  icon.className = 'play';
  icon.innerHTML = PLAY_ICON;
  button.append(icon);
  tile.append(button);

  button.addEventListener('click', () => {
    const player = buildPlayer(source, title);
    tile.textContent = '';
    tile.classList.add('video-tile-playing');
    tile.append(player);
    if (player.tagName === 'VIDEO') {
      const playing = player.play();
      if (playing && typeof playing.catch === 'function') playing.catch(() => {});
      player.focus();
    } else {
      player.focus();
    }
  }, { once: true });

  block.textContent = '';
  block.append(tile);
  if (leftover.length) {
    const caption = document.createElement('div');
    caption.className = 'video-caption';
    caption.append(...leftover);
    block.append(caption);
  }
}
