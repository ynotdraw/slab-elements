import Breadcrumb from './breadcrumb.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-breadcrumb': Breadcrumb;
  }
}

customElement('slab-breadcrumb')(Breadcrumb);

export { default } from './breadcrumb.class.js';
