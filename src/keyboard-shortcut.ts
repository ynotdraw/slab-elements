import KeyboardShortcut from './keyboard-shortcut.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-keyboard-shortcut': KeyboardShortcut;
  }
}

customElement('slab-keyboard-shortcut')(KeyboardShortcut);

export { default } from './keyboard-shortcut.class.js';
