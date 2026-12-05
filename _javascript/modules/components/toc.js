import { TocMobile as mobile } from './toc/toc-mobile';
import { TocDesktop as desktop } from './toc/toc-desktop';

function init() {
  const panel = document.getElementById('panel-wrapper');
  if (!panel || !document.querySelector('main>article[data-toc="true"]')) {
    return;
  }

  // The panel's visibility already reflects the active layout breakpoints.
  let isDesktop = panel.getClientRects().length > 0;
  (isDesktop ? desktop : mobile).init();

  new ResizeObserver(() => {
    const panelVisible = panel.getClientRects().length > 0;
    if (panelVisible === isDesktop) {
      return;
    }

    isDesktop = panelVisible;
    if (isDesktop && mobile.popupOpened) {
      mobile.hidePopup();
    }
    (isDesktop ? desktop : mobile).refresh();
  }).observe(panel);
}

export { init as initToc };
