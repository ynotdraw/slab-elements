import { css } from 'lit';
import visuallyHidden from './library/visually-hidden.js';

export default [
  css`
    /*
      Functional, not visual. The area and its handles are placed in
      percentages of the image, so the container is as big as the image and
      no bigger, and the image no wider than the host.
    */
    :host {
      display: block;
    }

    /*
      The image isn't mirrored right-to-left, so neither are the area and its
      handles: their sides are the image's. Left to right inside, the
      logical properties below are those sides.
    */
    [part~='container'] {
      direction: ltr;
      inline-size: fit-content;
      max-inline-size: 100%;
      position: relative;
    }

    [part~='image'] {
      block-size: auto;
      display: block;
      max-inline-size: 100%;

      /*
        So a long press on the image doesn't open Safari's menu for saving it
        on iOS while the area around it is dragged.
      */
      -webkit-touch-callout: none;
      user-select: none;
    }
  `,
  css`
    /*
      Functional, not visual. The inputs are what's focused and what
      screenreaders read, while the selection and the handles are what's seen
      and dragged.
    */
    ${visuallyHidden("input[type='range']")}
  `,
  css`
    /*
      Functional, not visual. The selection is placed over the image, and each
      handle on its edge or corner, centered on it, so dragging anywhere near
      the edge grabs it.
    */
    [part~='selection'] {
      box-sizing: border-box;
      position: absolute;

      /*
        So a drag moves the area rather than scrolling the page. Its handles
        are inside it, so it's theirs too. A touch on the image around it
        scrolls as usual.
      */
      touch-action: none;
    }

    [part~='handle'] {
      position: absolute;
      translate: -50% -50%;
    }

    [part~='top'],
    [part~='bottom'] {
      inline-size: 100%;
      inset-inline-start: 50%;
    }

    [part~='left'],
    [part~='right'] {
      block-size: 100%;
      inset-block-start: 50%;
    }

    [part~='top'],
    [part~='top-left'],
    [part~='top-right'] {
      inset-block-start: 0;
    }

    [part~='bottom'],
    [part~='bottom-left'],
    [part~='bottom-right'] {
      inset-block-start: 100%;
    }

    [part~='left'],
    [part~='top-left'],
    [part~='bottom-left'] {
      inset-inline-start: 0;
    }

    [part~='right'],
    [part~='top-right'],
    [part~='bottom-right'] {
      inset-inline-start: 100%;
    }
  `,
];
