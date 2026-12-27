import { html, svg, type PropertyValues } from 'lit';
import { property } from 'lit/decorators.js';
import LitElement from './library/lit-element.js';
import encode from './library/qr-code.js';
import required from './library/required.js';
import StringsController, { qrCodeStrings } from './library/strings.js';
import slab from './library/version.js';

/**
 * A QR code, drawn as an SVG image with no visual styles, for a phone's
 * camera to scan: a URL, most often, or any other text.
 *
 * It's encoded per the QR Code standard, at the smallest size that holds its
 * value at its `error-correction`, so it grows as the value does. It draws
 * the quiet zone of light modules scanners need around it too, four modules
 * wide unless `quiet-zone` says otherwise.
 *
 * It's an image named "QR code: " and its value, so a screenreader reads
 * what it holds to anyone who can't scan it. Set `label` to name it
 * something else, such as what it opens.
 *
 * The SVG has no size of its own, so it's as wide as what it's in. Size it,
 * and color it, through its parts. Keep it dark on light: many scanners
 * can't read a code whose colors are the other way around.
 *
 * @attr {string} value - The text it encodes, such as a URL. It's encoded as digits, as letters and symbols, or as UTF-8 bytes, whichever is smallest for the whole of it. It throws a `RangeError` when the value is too long for a QR code, which holds at most 2,953 bytes, at "low".
 * @attr {'high'|'low'|'medium'|'quartile'} [error-correction='medium'] - How much of it can be damaged, or covered by a logo, and still scan: about 7% at "low", 15% at "medium", 25% at "quartile" and 30% at "high". The higher it is, the more modules the same value takes.
 * @attr {string} [label] - Its accessible name, for anyone who can't scan it. "QR code: " and its value in English when unset, so a screenreader reads what it holds.
 * @attr {number} [quiet-zone=4] - How many modules of light border it draws around itself, which scanners need to find it. 4, as the standard says, when unset. Set it to 0 when your design draws that border itself, such as with padding.
 *
 * @csspart image - The whole code, its quiet zone included
 * @csspart modules - The dark modules, as one path
 */
export default class QrCode extends LitElement {
  /**
   * How much of it can be damaged, or covered by a logo, and still scan:
   * about 7% at "low", 15% at "medium", 25% at "quartile" and 30% at "high".
   * The higher it is, the more modules the same value takes.
   */
  @property({ attribute: 'error-correction', reflect: true, useDefault: true })
  errorCorrection: 'high' | 'low' | 'medium' | 'quartile' = 'medium';

  /**
   * Its accessible name, for anyone who can't scan it. "QR code: " and its
   * value in English when unset, so a screenreader reads what it holds.
   */
  @property({ reflect: true })
  label?: string;

  /**
   * How many modules of light border it draws around itself, which scanners
   * need to find it. 4, as the standard says, when unset. Set it to 0 when
   * your design draws that border itself, such as with padding.
   */
  @property({
    attribute: 'quiet-zone',
    reflect: true,
    type: Number,
    useDefault: true,
  })
  quietZone = 4;

  /**
   * The text it encodes, such as a URL. It's encoded as digits, as letters
   * and symbols, or as UTF-8 bytes, whichever is smallest for the whole of
   * it. It throws a `RangeError` when the value is too long for a QR code,
   * which holds at most 2,953 bytes, at "low".
   */
  @property({ reflect: true })
  @required
  value?: string;

  /** @internal Which version of Slab this is, for debugging. Not public API. */
  @property({ reflect: true })
  readonly version: string = slab.version;

  override render() {
    const label = this.label ?? this.#strings.value.qrCode(this.#value);
    const quietZone = Math.max(0, this.quietZone);
    const length = this.#modules.length + quietZone * 2;

    return html`<svg
      aria-label=${label}
      part="image"
      role="img"
      viewBox="0 0 ${length} ${length}"
      xmlns="http://www.w3.org/2000/svg"
    >
      <!--
        The whole code, its quiet zone included
        @part modules - The dark modules, as one path
      -->
      ${this.#renderModules(quietZone)}
    </svg>`;
  }

  protected override willUpdate(changedProperties: PropertyValues<this>) {
    super.willUpdate(changedProperties);

    if (
      changedProperties.has('value') ||
      changedProperties.has('errorCorrection')
    ) {
      // Unknown levels fall back to the default, as an unknown `type` on a
      // native `<input>` does.
      const errorCorrection = (
        ['low', 'medium', 'quartile', 'high'] as const
      ).includes(this.errorCorrection)
        ? this.errorCorrection
        : 'medium';

      this.#value = this.value ?? '';
      this.#modules = encode(this.#value, errorCorrection);
    }
  }

  #modules: boolean[][] = [];

  #strings = new StringsController(this, qrCodeStrings);

  // The value last encoded.
  #value = '';

  #renderModules(quietZone: number) {
    // One path, with each row's runs of dark modules as rectangles, rather
    // than an element for each module, of which there can be thousands.
    const runs: string[] = [];

    for (const [y, row] of this.#modules.entries()) {
      let start = -1;

      for (let x = 0; x <= row.length; x++) {
        if (row[x] && start === -1) {
          start = x;
        } else if (!row[x] && start !== -1) {
          runs.push(
            `M${String(start + quietZone)} ${String(y + quietZone)}h${String(x - start)}v1h-${String(x - start)}z`,
          );

          start = -1;
        }
      }
    }

    return svg`<path d=${runs.join('')} part="modules" shape-rendering="crispEdges"></path>`;
  }
}
