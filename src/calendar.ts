import Calendar from './calendar.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-calendar': Calendar;
  }
}

customElement('slab-calendar')(Calendar);

export { default } from './calendar.class.js';
