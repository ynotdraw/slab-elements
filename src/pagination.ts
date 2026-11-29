import Pagination from './pagination.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-pagination': Pagination;
  }
}

customElement('slab-pagination')(Pagination);

export { default } from './pagination.class.js';
