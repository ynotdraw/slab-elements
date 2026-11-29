import Tooltip from './tooltip.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-tooltip': Tooltip;
  }
}

customElement('slab-tooltip')(Tooltip);

export { default } from './tooltip.class.js';
