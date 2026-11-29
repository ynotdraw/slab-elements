import TagsInput from './tags-input.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-tags-input': TagsInput;
  }
}

customElement('slab-tags-input')(TagsInput);

export { default } from './tags-input.class.js';
