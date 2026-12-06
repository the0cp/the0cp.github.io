import { basic, initSidebar, initTopbar } from './modules/layouts';
import { categoryCollapse, imgPopup, initLocaleDatetime, loadImg } from './modules/plugins';

const sidebar = document.querySelector('#sidebar nav');
const links = [...sidebar.querySelectorAll('a.nav-link')];
const regionSelectors = ['main', '#panel-wrapper', '#breadcrumb', '#topbar-title'];
const regions = regionSelectors.map((selector) => document.querySelector(selector));
const loadedAssets = new Map();
const scrollPositions = new Map();
let currentUrl = location.href;
let pending;
let lightbox;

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

function initContent() {
  loadImg();
  if (window.dayjs && document.querySelector('[data-ts]')) {
    initLocaleDatetime();
  }
  if (document.querySelector('main .card.categories')) {
    categoryCollapse();
  }
  if (document.querySelector('main .popup')) {
    lightbox = imgPopup();
  }
}

async function showSection(url, push, focusContent = false) {
  pending?.abort();
  const request = new AbortController();
  pending = request;
  let next;
  let content;

  try {
    const response = await fetch(url, {
      mode: 'same-origin',
      headers: { Accept: 'text/html' },
      signal: request.signal,
    });
    if (!response.ok || response.redirected) {
      throw new Error('Could not load the requested section');
    }
    next = new DOMParser().parseFromString(await response.text(), 'text/html');
    content = regionSelectors.map((selector) => next.querySelector(selector));
    if (content.some((element) => !element) || !next.querySelector('script[data-section-navigation]')) {
      throw new Error('The requested page cannot be loaded as a section');
    }
    for (const asset of next.querySelectorAll('[data-section-asset]')) {
      await loadAsset(asset, url);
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
  }

  if (request.signal.aborted) {
    return;
  }

  const render = () => {
    if (!request.signal.aborted) {
      renderSection(url, push, focusContent, next.title, content);
    }
  };
  if (document.startViewTransition && CSS.supports('selector(:active-view-transition)')) {
    document.startViewTransition(render);
    return;
  }
  render();
  regions[0].animate?.(
    [{ opacity: 0.6 }, { opacity: 1 }],
    { duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 100 : 160, easing: 'ease-out' }
  );
}

function renderSection(url, push, focusContent, title, content) {
  scrollPositions.set(currentUrl, window.scrollY);
  if (push) {
    history.pushState({ sectionNavigation: true }, '', url);
  }
  currentUrl = url;
  lightbox?.destroy();
  lightbox = undefined;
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
  initContent();
  if (focusContent) {
    regions[0].tabIndex = -1;
    regions[0].focus({ preventScroll: true });
  }
  window.scrollTo({ top: push ? 0 : (scrollPositions.get(url) ?? 0), behavior: 'instant' });
}

initSidebar();
initTopbar();
basic();
initContent();

for (const asset of document.querySelectorAll('[data-section-asset]')) {
  loadedAssets.set(assetUrl(asset), Promise.resolve());
}

history.replaceState({ ...history.state, sectionNavigation: true }, '');
history.scrollRestoration = 'manual';

sidebar.addEventListener('click', (event) => {
  const link = event.target.closest('a.nav-link');
  if (!link || link.origin !== location.origin || link.target || link.hash ||
      event.defaultPrevented || event.button !== 0 || event.metaKey ||
      event.ctrlKey || event.shiftKey || event.altKey) {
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

window.addEventListener('popstate', (event) => {
  if (event.state?.sectionNavigation && location.href !== currentUrl) {
    showSection(location.href, false);
  }
});
