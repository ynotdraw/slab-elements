import type { StyleInfo } from 'lit/directives/style-map.js';

export type PopupAlign = 'center' | 'end' | 'start';

export type PopupPlacement = 'bottom' | 'left' | 'right' | 'top';

// The edge of the anchor's area that `offset` moves a popup away from, which
// is the one facing its anchor.
const facing = {
  bottom: 'top',
  left: 'right',
  right: 'left',
  top: 'bottom',
} as const;

// The span that lines a popup's start edge up with its anchor's, and the one
// that lines up their end edges. Physical, because `x-start` and the like
// follow the direction of the popup's containing block, which in the top
// layer is the viewport's rather than the page's around the popup.
const spans = {
  ltr: { end: 'span-left', start: 'span-right' },
  rtl: { end: 'span-right', start: 'span-left' },
  beside: { end: 'span-top', start: 'span-bottom' },
} as const;

/**
 * Where a popup sits beside its anchor, as inline styles for the element in
 * the top layer. It's put on `placement`'s side by `position-area`, lined up
 * with the anchor's start, center or end by `align`, and moved `offset` pixels
 * farther away by the inset facing the anchor, so a margin from a design adds
 * to it rather than being replaced. `position-try-fallbacks` flips the area
 * and the insets together, so the offset follows the popup to the other side.
 *
 * "start" is the start of a line above or below the anchor, which is the
 * right in a right-to-left page, and the top beside it.
 *
 * Inline rather than in a stylesheet because there's a rule for each side,
 * alignment and direction, and because a declaration on a `::part()` from
 * outside still wins over an inline one, so a design can position the popup
 * itself.
 */
export default function popupPosition(host: {
  align: PopupAlign;
  matches(selectors: string): boolean;
  offset: number;
  placement: PopupPlacement;
}): StyleInfo {
  const { align, offset, placement } = host;

  const axis =
    placement === 'left' || placement === 'right'
      ? 'beside'
      : host.matches(':dir(rtl)')
        ? 'rtl'
        : 'ltr';

  return {
    'position-area':
      align === 'center' ? placement : `${placement} ${spans[axis][align]}`,
    [facing[placement]]: offset ? `${String(offset)}px` : undefined,

    // The side of the area it hugs, which is the anchor's, by an inset of
    // zero there. Browsers should work that out from the area alone, but
    // Firefox aligns the popup by its own direction, so in a right-to-left
    // page it went to the far side of the screen. Physical, as the area is,
    // and flipped with it. It's never the side `offset` sets, which faces the
    // anchor.
    ...(!(align === 'center' || axis === 'beside') && {
      [spans[axis][align] === 'span-left' ? 'right' : 'left']: '0',
    }),
  };
}
