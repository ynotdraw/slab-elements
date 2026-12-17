import { css } from 'lit';

/*
  What's outside the area is shaded by the selection's shadow, which the
  container clips to the image. The handles sit just inside the area's edges
  and corners, rather than centered on them, so the clipping leaves them
  whole.
*/
export default css`
  :host {
    color: var(--ink);
    font-family: var(--font-body);
    max-inline-size: 36rem;
  }

  [part~='container'] {
    border: var(--border);
    border-radius: var(--radius);
    overflow: hidden;
  }

  [part~='selection'] {
    border: 2px solid var(--paper);
    box-shadow: 0 0 0 100vmax rgb(20 18 16 / 55%);
    outline: 1px solid rgb(20 18 16 / 40%);
  }

  :host(:not(:state(disabled))) [part~='selection'] {
    cursor: move;
  }

  /* Thirds, while it's dragged, to line things up by. */
  :host(:state(dragging)) [part~='selection'] {
    background:
      linear-gradient(
        to right,
        transparent calc(100% / 3 - 0.5px),
        rgb(255 255 255 / 60%) 0 calc(100% / 3 + 0.5px),
        transparent 0 calc(200% / 3 - 0.5px),
        rgb(255 255 255 / 60%) 0 calc(200% / 3 + 0.5px),
        transparent 0
      ),
      linear-gradient(
        to bottom,
        transparent calc(100% / 3 - 0.5px),
        rgb(255 255 255 / 60%) 0 calc(100% / 3 + 0.5px),
        transparent 0 calc(200% / 3 - 0.5px),
        rgb(255 255 255 / 60%) 0 calc(200% / 3 + 0.5px),
        transparent 0
      );
  }

  [part~='handle'] {
    box-sizing: border-box;
  }

  [part~='top'],
  [part~='bottom'] {
    block-size: 0.75rem;
    inline-size: calc(100% - 2.5rem);
  }

  [part~='left'],
  [part~='right'] {
    block-size: calc(100% - 2.5rem);
    inline-size: 0.75rem;
  }

  [part~='top'] {
    translate: -50% 0;
  }

  [part~='bottom'] {
    translate: -50% -100%;
  }

  [part~='left'] {
    translate: 0 -50%;
  }

  [part~='right'] {
    translate: -100% -50%;
  }

  [part~='top-left'],
  [part~='top-right'],
  [part~='bottom-right'],
  [part~='bottom-left'] {
    block-size: 1.25rem;
    border: 0 solid var(--paper);
    inline-size: 1.25rem;
  }

  [part~='top-left'] {
    border-block-start-width: 4px;
    border-inline-start-width: 4px;
    translate: 0 0;
  }

  [part~='top-right'] {
    border-block-start-width: 4px;
    border-inline-end-width: 4px;
    translate: -100% 0;
  }

  [part~='bottom-right'] {
    border-block-end-width: 4px;
    border-inline-end-width: 4px;
    translate: -100% -100%;
  }

  [part~='bottom-left'] {
    border-block-end-width: 4px;
    border-inline-start-width: 4px;
    translate: 0 -100%;
  }

  :host(:not(:state(disabled))) {
    [part~='top'],
    [part~='bottom'] {
      cursor: ns-resize;
    }

    [part~='left'],
    [part~='right'] {
      cursor: ew-resize;
    }

    [part~='top-left'],
    [part~='bottom-right'] {
      cursor: nwse-resize;
    }

    [part~='top-right'],
    [part~='bottom-left'] {
      cursor: nesw-resize;
    }
  }

  [part~='focus-visible'] {
    outline: 3px solid var(--ember);
    outline-offset: -3px;
  }

  :host(:state(disabled)) {
    opacity: 0.6;
  }

  @media (forced-colors: active) {
    [part~='selection'] {
      border-color: CanvasText;
    }

    [part~='top-left'],
    [part~='top-right'],
    [part~='bottom-right'],
    [part~='bottom-left'] {
      border-color: CanvasText;
    }
  }
`;
