import { css } from 'lit';
import visuallyHidden from './library/visually-hidden.js';

export default [
  css`
    /*
      Functional, not visual. A custom element is inline by default, and the
      comparison lays its two slots over each other, in one grid cell, so it's
      as big as the bigger of them.
    */
    :host {
      display: block;
    }

    [part~='container'] {
      block-size: 100%;
      display: grid;
      position: relative;

      /*
        So a swipe across it drags the divider, while a swipe along it still
        scrolls the page.
      */
      touch-action: pan-y;
    }

    :host([orientation='horizontal']) [part~='container'] {
      touch-action: pan-x;
    }

    [part~='before'],
    [part~='after'] {
      grid-area: 1 / 1;
      min-block-size: 0;
      min-inline-size: 0;
    }

    /*
      Slotted elements fill the comparison, so two images of the same size
      line up, and the divider is over the same spot in each.
    */
    ::slotted(*) {
      block-size: 100%;
      display: block;
      inline-size: 100%;
      object-fit: cover;
    }
  `,
  css`
    /*
      Functional, not visual. "before" is laid over "after" and clipped at the
      divider, from the inline start or from the top.
    */
    [part~='before'] {
      clip-path: inset(0 calc(100% - var(--image-compare-value)) 0 0);
      z-index: 1;
    }

    :host(:dir(rtl)) [part~='before'] {
      clip-path: inset(0 0 0 calc(100% - var(--image-compare-value)));
    }

    :host([orientation='horizontal']) [part~='before'] {
      clip-path: inset(0 0 calc(100% - var(--image-compare-value)) 0);
    }
  `,
  css`
    /*
      Functional, not visual. The divider is centered on its value, over both
      slots, with its handle in its middle. It's only as big as what's in it
      until it's styled.
    */
    [part~='divider'] {
      /*
        Flex rather than grid, which would push a handle wider than the
        divider off to one side, rather than centering it.
      */
      align-items: center;
      display: flex;
      inset-block: 0;
      inset-inline-start: var(--image-compare-value);
      justify-content: center;
      position: absolute;

      /*
        So a touch on the divider drags it rather than scrolling the page.
        Safari on iOS needs "touchstart" canceled as well, which Image Compare
        does.
      */
      touch-action: none;
      translate: -50% 0;
      z-index: 2;
    }

    /* Its own size, however narrow the divider. */
    [part~='handle'] {
      flex: none;
    }

    :host(:dir(rtl)) [part~='divider'] {
      translate: 50% 0;
    }

    :host([orientation='horizontal']) [part~='divider'] {
      inset-block: var(--image-compare-value) auto;
      inset-inline: 0;
      translate: 0 -50%;
    }
  `,
  css`
    /*
      Functional, not visual. The divider's range input is what's focused and
      what screenreaders read, while the divider is what's seen and dragged.
    */
    ${visuallyHidden('input')}
  `,
];
