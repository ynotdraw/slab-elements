import TableOfContents from './table-of-contents.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-table-of-contents': TableOfContents;
  }
}

customElement('slab-table-of-contents')(TableOfContents);

export { default } from './table-of-contents.class.js';
