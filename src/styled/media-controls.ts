import { customElement } from 'lit/decorators.js';
import MediaControls from '../media-controls.js';
import styles from './media-controls.styles.js';
import tokens from './tokens.styles.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-styled-media-controls': StyledMediaControls;
  }
}

/**
 * Media Controls, styled: a card with the video on top and a row of controls
 * under it, a round ember play button, a seek bar filled with ember up to where
 * it's playing and lighter up to where it's loaded, and round icon buttons.
 * Audio has nothing to show, so it's the row alone.
 */
@customElement('slab-styled-media-controls')
export default class StyledMediaControls extends MediaControls {
  static override styles = [tokens, styles];
}
