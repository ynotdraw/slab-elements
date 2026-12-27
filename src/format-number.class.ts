import { html } from 'lit';
import { property } from 'lit/decorators.js';
import LitElement from './library/lit-element.js';
import { formatOptionsConverter, localeOf } from './library/format.js';
import slab from './library/version.js';

/**
 * A number formatted for the user's language with `Intl.NumberFormat`, such
 * as "1,234.5", "$1,234.50", "12%" or "3.2 km", in a native `<data>` whose
 * `value` is the number itself, so it stays machine-readable.
 *
 * It's formatted in the language of the nearest `lang`, or the browser's when
 * there's none, with `format-options`, such as `{ "style": "currency",
 * "currency": "USD" }`, `{ "style": "percent" }` or `{ "notation": "compact"
 * }`. A percent's value is a fraction, as `Intl` formats one, so 0.12 is
 * "12%". A value that isn't a number renders nothing.
 *
 * Style it through its part.
 *
 * @attr {Intl.NumberFormatOptions} [format-options] - Formats the value with `Intl.NumberFormat`, in the language of the nearest `lang`, using these options, such as `{ style: 'currency', currency: 'USD' }`. The attribute is the options as JSON. A percent's value is a fraction, so 0.12 is "12%".
 * @attr {number} [value=0] - The number.
 *
 * @csspart data - The data, its text the formatted number
 */
export default class FormatNumber extends LitElement {
  /**
   * Formats the value with `Intl.NumberFormat`, in the language of the
   * nearest `lang`, using these options, such as `{ style: 'currency',
   * currency: 'USD' }`. The attribute is the options as JSON. A percent's
   * value is a fraction, so 0.12 is "12%".
   */
  @property({ attribute: 'format-options', converter: formatOptionsConverter })
  formatOptions?: Intl.NumberFormatOptions;

  /**
   * The number.
   */
  @property({ reflect: true, type: Number, useDefault: true })
  value = 0;

  /** @internal Which version of Slab this is, for debugging. Not public API. */
  @property({ reflect: true })
  readonly version: string = slab.version;

  override render() {
    // `type: Number` makes "" 0 and text NaN, which isn't a number to show.
    if (Number.isNaN(this.value)) {
      return html`<data part="data"
        ><!-- The data, its text the formatted number --></data
      >`;
    }

    return html`<data part="data" value=${this.value}
      ><!-- The data, its text the formatted number -->${new Intl.NumberFormat(
        localeOf(this),
        this.formatOptions,
      ).format(this.value)}</data
    >`;
  }
}
