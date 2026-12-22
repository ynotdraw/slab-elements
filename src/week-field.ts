import WeekField from './week-field.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-week-field': WeekField;
  }
}

customElement('slab-week-field')(WeekField);

export { default } from './week-field.class.js';
