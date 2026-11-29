import GridList from './grid-list.class.js';
import customElement from './library/custom-element.js';
import './grid-list.item.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-grid-list': GridList;
  }
}

customElement('slab-grid-list')(GridList);

export { default } from './grid-list.class.js';
