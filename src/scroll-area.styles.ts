import { css } from 'lit';

export default [
  css`
    /*
      Functional, not visual. The host is a column whose viewport takes up
      what the host's size leaves it, and can shrink below what's in it, so
      what's in it scrolls once the host has a size, such as a "block-size"
      or a "max-block-size". Positioned, for the scrollbars.
    */
    :host {
      display: flex;
      flex-direction: column;
      position: relative;
    }

    /*
      The browser's own scrollbars are hidden, since the scrollbar parts take
      their place. "scrollbar-width" hides them in Chrome, Firefox and Safari
      18.2 or newer, and "::-webkit-scrollbar" in older Safari.
    */
    [part~='viewport'] {
      flex: 1 1 auto;
      min-block-size: 0;
      overflow: auto;
      scrollbar-width: none;

      &::-webkit-scrollbar {
        display: none;
      }
    }

    /*
      Laid over the viewport's edges, as overlay scrollbars are, so they never
      take room from what's in it. Not touch-scrolled, so a drag of a thumb
      moves it rather than scrolling the page.
    */
    [part~='scrollbar'] {
      position: absolute;
      touch-action: none;
      user-select: none;

      &[part~='vertical'] {
        inset-block: 0;
        inset-inline-end: 0;
      }

      &[part~='horizontal'] {
        inset-block-end: 0;
        inset-inline: 0;
      }
    }

    /*
      Sized and moved along the track by Scroll Area, from its start, with
      "translate".
    */
    [part~='thumb'] {
      inset-block-start: 0;
      inset-inline-start: 0;
      position: absolute;

      &[part~='vertical'] {
        inline-size: 100%;
      }

      &[part~='horizontal'] {
        block-size: 100%;
      }
    }

    [part~='corner'] {
      inset-block-end: 0;
      inset-inline-end: 0;
      position: absolute;
    }

    /*
      A scrollbar is hidden while there's nothing to scroll that way, and the
      corner unless both are shown, whatever "display" your styles give them.
    */
    :host(:not(:state(overflow-x))) [part~='scrollbar'][part~='horizontal'],
    :host(:not(:state(overflow-y))) [part~='scrollbar'][part~='vertical'],
    :host(:not(:state(overflow-x))) [part~='corner'],
    :host(:not(:state(overflow-y))) [part~='corner'] {
      display: none !important;
    }
  `,
];
