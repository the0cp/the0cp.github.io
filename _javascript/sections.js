import { basic, initSidebar, initTopbar } from './modules/layouts';
import { loadTooptip } from './modules/components/tooltip-loader';
import { categoryCollapse, imgPopup, initClipboard, initLocaleDatetime, initToc, loadImg } from './modules/plugins';

const sidebar = document.querySelector('#sidebar nav');
const links = [...sidebar.querySelectorAll('a.nav-link')];
const regionSelectors = ['main', '#panel-wrapper', '#breadcrumb', '#topbar-title', '#tail-wrapper'];
const regions = regionSelectors.map((selector) => document.querySelector(selector));
const loading = document.getElementById('section-loading');
const loadingLabel = loading.querySelector('.section-loading-label').textContent;
const loadingStatus = document.getElementById('section-loading-status');
const loadedAssets = new Map();
const scrollPositions = new Map();
let currentUrl = location.href;
let pending;
let disposeContent;
let activeTransition;

function pageUrl(href) {
  const url = new URL(href);
  url.hash = '';
  return url.href;
}

function showLoading() {
  const zoom = Number(getComputedStyle(document.documentElement).zoom) || 1;
  const mobile = document.getElementById('sidebar-trigger').getClientRects().length > 0;
  const mainLeft = mobile ? 0 : regions[0].getBoundingClientRect().left;
  const topbarBottom = document.getElementById('topbar-wrapper').getBoundingClientRect().bottom;
  loading.style.left = `${Math.max(0, mainLeft) / zoom + 12}px`;
  loading.style.top = `${Math.max(0, topbarBottom) / zoom + 10}px`;
  loading.classList.add('visible');
  loadingStatus.textContent = loadingLabel;
}

async function prepareSectionCovers(main, url) {
  const covers = [...main.querySelectorAll('.preview-img img[src], img.preview-img[src], img[fetchpriority="high"][src]')].slice(0, 3);
  if (!covers.length) {
    return;
  }
  // Decode the elements that will be rendered, including in browsers that do not reuse preloads.
  document.adoptNode(main);
  const decodes = covers.map((cover) => {
    cover.loading = 'eager';
    cover.src = new URL(cover.getAttribute('src'), url).href;
    return cover.decode();
  });

  // Keep the current view during a short preload, then let slow covers fade in on arrival.
  let timeout;
  await Promise.race([
    Promise.allSettled(decodes),
    new Promise((resolve) => { timeout = setTimeout(resolve, 350); }),
  ]);
  clearTimeout(timeout);
  for (const cover of covers) {
    if (!cover.complete) {
      cover.addEventListener('load', () => {
        if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
          cover.animate?.([{ opacity: 0 }, { opacity: 1 }], {
            duration: 180,
            easing: 'ease-out',
          });
        }
      }, { once: true });
    }
  }
}

function assetUrl(element, base = location.href) {
  const attribute = element.tagName === 'LINK' ? 'href' : 'src';
  return new URL(element.getAttribute(attribute), base).href;
}

function loadAsset(element, base) {
  const url = assetUrl(element, base);
  if (!loadedAssets.has(url)) {
    const asset = document.createElement(element.localName);
    for (const attribute of element.attributes) {
      asset.setAttribute(attribute.name, attribute.value);
    }
    asset.setAttribute(element.tagName === 'LINK' ? 'href' : 'src', url);
    const loaded = new Promise((resolve, reject) => {
      asset.addEventListener('load', resolve, { once: true });
      asset.addEventListener('error', reject, { once: true });
      document.head.append(asset);
    });
    loadedAssets.set(url, loaded);
  }
  return loadedAssets.get(url);
}

function initContent({ loaded = false } = {}) {
  loadImg();
  if (window.dayjs && document.querySelector('[data-ts]')) {
    initLocaleDatetime();
  }
  if (document.querySelector('main .card.categories')) {
    categoryCollapse();
  }
  const main = regions[0];
  const lightbox = window.GLightbox && main.querySelector('.popup') ? imgPopup() : undefined;
  const clipboard = initClipboard();
  const toc = initToc();
  const tooltips = [main, regions[4]].map(loadTooptip);
  const math = main.querySelector('[data-post-math]') && window.MathJax;
  if (loaded && math?.startup) {
    math.startup.promise.then(() => {
      if (disposeContent === dispose) {
        return math.typesetPromise([main]);
      }
    }).catch((error) => console.warn('Could not typeset article math', error));
  }
  renderDiagrams();

  function dispose() {
    lightbox?.destroy();
    clipboard();
    toc?.();
    tooltips.forEach((cleanup) => cleanup());
    math?.typesetClear?.([main]);
  }
  return dispose;
}

function renderDiagrams() {
  const article = regions[0].querySelector('[data-post-mermaid]');
  if (!article || !window.mermaid) {
    return;
  }
  const diagrams = [...article.querySelectorAll('.language-mermaid')].map((source) => {
    const code = source.closest('pre');
    let diagram = code.nextElementSibling;
    if (!diagram?.classList.contains('mermaid')) {
      diagram = document.createElement('pre');
      diagram.className = 'mermaid';
      code.classList.add('d-none');
      code.after(diagram);
    }
    diagram.textContent = source.textContent;
    diagram.removeAttribute('data-processed');
    return diagram;
  });
  const mode = document.documentElement.dataset.mode;
  const dark = mode ? mode === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  mermaid.initialize({ theme: dark ? 'dark' : 'default', startOnLoad: false });
  mermaid.run({ nodes: diagrams }).catch((error) => console.warn('Could not render article diagrams', error));
}

async function showSection(url, push, focusContent = false) {
  pending?.abort();
  const request = new AbortController();
  pending = request;
  if (document.body.hasAttribute('sidebar-display')) {
    document.querySelector('#mask').click();
  }
  const drawerSlide = document.querySelector('#main-wrapper').getAnimations();
  const loadingTimer = setTimeout(() => {
    if (pending === request) showLoading();
  }, 135);
  let next;
  let content;
  let destination = url;

  try {
    const response = await fetch(pageUrl(url), {
      mode: 'same-origin',
      headers: { Accept: 'text/html' },
      signal: request.signal,
    });
    if (!response.ok || !response.headers.get('content-type')?.includes('text/html')) {
      throw new Error('Could not load the requested section');
    }
    if (response.redirected) {
      destination = response.url + new URL(url).hash;
    }
    next = new DOMParser().parseFromString(await response.text(), 'text/html');
    content = regionSelectors.map((selector) => next.querySelector(selector));
    if (content.some((element) => !element) || !next.querySelector('script[data-section-navigation]')) {
      throw new Error('The requested page cannot be loaded as a section');
    }
    for (const asset of next.querySelectorAll('[data-section-asset]')) {
      try {
        await loadAsset(asset, destination);
      } catch (error) {
        loadedAssets.delete(assetUrl(asset, destination));
        console.warn('Could not load a page enhancement', assetUrl(asset, destination), error);
      }
    }
    if (!request.signal.aborted) {
      await prepareSectionCovers(content[0], destination);
      // The drawer must be stationary before the browser captures the outgoing page.
      await Promise.allSettled(drawerSlide.map((animation) => animation.finished));
    }
  } catch (error) {
    if (!request.signal.aborted) {
      if (push) {
        location.assign(url);
      } else {
        location.replace(url);
      }
    }
    return;
  } finally {
    clearTimeout(loadingTimer);
    if (pending === request) {
      loading.classList.remove('visible');
      loadingStatus.textContent = '';
    }
  }

  if (request.signal.aborted) return;

  const render = () => {
    if (!request.signal.aborted) {
      renderSection(destination, push, focusContent, next.title, content);
    }
  };
  if (document.startViewTransition && CSS.supports('selector(:active-view-transition)')) {
    const root = document.documentElement;
    activeTransition?.skipTransition();
    root.removeAttribute('data-section-replaced');
    const transition = document.startViewTransition(() => {
      root.setAttribute('data-section-replaced', '');
      render();
    });
    activeTransition = transition;
    const finish = () => {
      if (activeTransition === transition) {
        root.removeAttribute('data-section-replaced');
        activeTransition = undefined;
      }
    };
    transition.finished.then(finish, finish);
    return;
  }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !regions[0].animate) {
    render();
    return;
  }
  const fadeOut = regions[0].animate([{ opacity: 1 }, { opacity: 0.65 }], {
    duration: 95, easing: 'ease-out', fill: 'forwards',
  });
  await fadeOut.finished;
  fadeOut.cancel();
  if (request.signal.aborted) return;
  render();
  regions[0].animate([{ opacity: 0.65 }, { opacity: 1 }], { duration: 230, easing: 'ease-out' });
}

function renderSection(url, push, focusContent, title, content) {
  scrollPositions.set(currentUrl, window.scrollY);
  if (push) {
    history.pushState({ sectionNavigation: true }, '', url);
  } else if (location.href !== url) {
    history.replaceState({ sectionNavigation: true }, '', url);
  }
  currentUrl = url;
  disposeContent();
  document.querySelector('#search-input').value = '';
  document.querySelector('#search-cancel').click();
  if (document.body.hasAttribute('sidebar-display')) {
    document.querySelector('#mask').click();
  }
  regions.forEach((region, index) => {
    region.replaceChildren(...content[index].childNodes);
  });
  document.title = title;
  for (const link of links) {
    const active = link.pathname === location.pathname;
    link.parentElement.classList.toggle('active', active);
    if (active) {
      link.setAttribute('aria-current', 'page');
    } else {
      link.removeAttribute('aria-current');
    }
  }
  disposeContent = initContent({ loaded: true });
  if (focusContent) {
    regions[0].tabIndex = -1;
    regions[0].focus({ preventScroll: true });
  }
  const savedScroll = push ? undefined : scrollPositions.get(url);
  let id = new URL(url).hash.slice(1);
  try {
    id = decodeURIComponent(id);
  } catch {
    // Match malformed fragments literally, as a regular document navigation would.
  }
  const anchor = id && document.getElementById(id);
  if (savedScroll === undefined && anchor) {
    anchor.scrollIntoView({ behavior: 'instant' });
  } else {
    window.scrollTo({ top: savedScroll ?? 0, behavior: 'instant' });
  }
}

initSidebar();
initTopbar();
basic({ tooltips: false });
loadTooptip(document.querySelector('#sidebar'));
disposeContent = initContent();

for (const asset of document.querySelectorAll('[data-section-asset]')) {
  loadedAssets.set(assetUrl(asset), Promise.resolve());
}

history.replaceState({ ...history.state, sectionNavigation: true }, '');
history.scrollRestoration = 'manual';

document.addEventListener('click', (event) => {
  const link = event.target.closest('a[href]');
  if (!link || link.origin !== location.origin || link.protocol !== location.protocol ||
      link.target || link.hasAttribute('download') ||
      link.matches('.img-link, [rel~="external"]') ||
      event.defaultPrevented || event.button !== 0 || event.metaKey ||
      event.ctrlKey || event.shiftKey || event.altKey) {
    return;
  }
  const file = link.pathname.split('/').at(-1);
  if (file.includes('.') && !/\.html?$/i.test(file)) return;
  if (pageUrl(link.href) === pageUrl(currentUrl) && link.hash) {
    pending?.abort();
    return;
  }
  event.preventDefault();
  if (link.href !== currentUrl) {
    showSection(link.href, true, event.detail === 0);
  } else {
    pending?.abort();
    if (document.body.hasAttribute('sidebar-display')) {
      document.querySelector('#mask').click();
    }
  }
});

window.addEventListener('message', (event) => {
  if (event.source === window && event.data?.direction === 'mode-toggle') {
    renderDiagrams();
  }
});

window.addEventListener('popstate', () => {
  if (pageUrl(location.href) !== pageUrl(currentUrl)) {
    showSection(location.href, false);
  } else {
    currentUrl = location.href;
  }
});

window.addEventListener('hashchange', () => {
  if (pageUrl(location.href) === pageUrl(currentUrl)) currentUrl = location.href;
});
