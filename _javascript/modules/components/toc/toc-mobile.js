/**
 * TOC button, topbar and popup for mobile devices
 */

const SCROLL_LOCK = 'overflow-hidden';
const CLOSING = 'closing';
const BAR_HEIGHT = 16 * 3; // 3rem

export class TocMobile {
  #observer;
  #bar = document.getElementById('toc-bar');
  #soloTrigger = document.getElementById('toc-solo-trigger');
  #popup = document.getElementById('toc-popup');

  options = {
    tocSelector: '#toc-popup-content',
    contentSelector: '.content',
    ignoreSelector: '[data-toc-skip]',
    headingSelector: 'h2, h3, h4',
    orderedList: false,
    scrollSmooth: false,
    collapseDepth: 4,
    headingsOffset: BAR_HEIGHT
  };

  initBar() {
    this.#observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          this.#bar.classList.toggle('invisible', entry.isIntersecting);
        });
      },
      { rootMargin: `-${BAR_HEIGHT}px 0px 0px 0px` }
    );

    this.#observer.observe(this.#soloTrigger);
  }

  listenAnchors() {
    this.#popup.querySelectorAll('.toc-link').forEach((anchor) => {
      anchor.onclick = () => this.hidePopup();
    });
  }

  refresh() {
    if (!this.#observer) {
      this.initComponents();
    }
    tocbot.refresh(this.options);
    this.listenAnchors();
  }

  get popupOpened() {
    return this.#popup.open;
  }

  showPopup() {
    this.lockScroll(true);
    this.#popup.showModal();
    const activeItem = this.#popup.querySelector('li.is-active-li');
    activeItem?.scrollIntoView({ block: 'center' });
  }

  hidePopup() {
    this.#popup.toggleAttribute(CLOSING);

    this.#popup.addEventListener(
      'animationend',
      () => {
        this.#popup.toggleAttribute(CLOSING);
        this.#popup.close();
      },
      { once: true }
    );

    this.lockScroll(false);
  }

  lockScroll(enable) {
    document.documentElement.classList.toggle(SCROLL_LOCK, enable);
    document.body.classList.toggle(SCROLL_LOCK, enable);
  }

  clickBackdrop(event) {
    if (this.#popup.hasAttribute(CLOSING)) {
      return;
    }

    const rect = event.target.getBoundingClientRect();
    if (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    ) {
      this.hidePopup();
    }
  }

  initComponents() {
    this.initBar();

    document.querySelectorAll('.toc-trigger').forEach((trigger) => {
      trigger.onclick = () => this.showPopup();
    });

    this.#popup.onclick = (e) => this.clickBackdrop(e);
    document.getElementById('toc-popup-close').onclick = () => this.hidePopup();
    this.#popup.oncancel = (e) => {
      e.preventDefault();
      this.hidePopup();
    };
  }

  init() {
    tocbot.init(this.options);
    this.listenAnchors();
    this.initComponents();
  }

  destroy() {
    this.#observer?.disconnect();
    if (this.#popup.open) {
      this.#popup.close();
      this.lockScroll(false);
    }
  }
}
