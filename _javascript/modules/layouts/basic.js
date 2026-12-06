import { back2top } from '../components/back-to-top';
import { loadTooptip } from '../components/tooltip-loader';

export function basic({ tooltips = true } = {}) {
  back2top();
  if (tooltips) {
    loadTooptip();
  }
}
