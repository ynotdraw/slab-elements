import TransferList from './transfer-list.class.js';
import customElement from './library/custom-element.js';
import './listbox.js';
import './option.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-transfer-list': TransferList;
  }
}

customElement('slab-transfer-list')(TransferList);

export { default } from './transfer-list.class.js';
