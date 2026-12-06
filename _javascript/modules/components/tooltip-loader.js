import Tooltip from 'bootstrap/js/src/tooltip';

export function loadTooptip(root = document) {
  const tooltipTriggerList = root.querySelectorAll(
    '[data-bs-toggle="tooltip"]'
  );

  const tooltips = [...tooltipTriggerList].map(
    (tooltipTriggerEl) => Tooltip.getOrCreateInstance(tooltipTriggerEl)
  );
  return () => tooltips.forEach((tooltip) => tooltip.dispose());
}
