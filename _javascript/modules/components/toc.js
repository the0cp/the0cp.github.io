import { TocMobile } from './toc/toc-mobile';
import { TocDesktop as desktop } from './toc/toc-desktop';

function init() {
  const panel = document.getElementById('panel-wrapper');
  if (!panel || !window.tocbot || !document.querySelector('main>article[data-toc="true"]')) {
    return;
  }

  const mobile = new TocMobile();
  // The panel's visibility already reflects the active layout breakpoints.
  let isDesktop = panel.getClientRects().length > 0;
  (isDesktop ? desktop : mobile).init();

  const observer = new ResizeObserver(() => {
    const panelVisible = panel.getClientRects().length > 0;
    if (panelVisible === isDesktop) {
      return;
    }

    isDesktop = panelVisible;
    if (isDesktop && mobile.popupOpened) {
      mobile.hidePopup();
    }
    (isDesktop ? desktop : mobile).refresh();
  });
  observer.observe(panel);
  return () => {
    observer.disconnect();
    mobile.destroy();
    tocbot.destroy();
  };
}

export { init as initToc };
