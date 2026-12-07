import FormatDate from './format-date.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-format-date': FormatDate;
  }
}

customElement('slab-format-date')(FormatDate);

export { default } from './format-date.class.js';
