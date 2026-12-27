import { html } from 'lit';
import { property } from 'lit/decorators.js';
import LitElement from './library/lit-element.js';
import { formatOptionsConverter, localeOf } from './library/format.js';
import slab from './library/version.js';

// The units `Intl.NumberFormat` has, a thousand apart. It has no petabit.
const units = {
  bit: ['bit', 'kilobit', 'megabit', 'gigabit', 'terabit'],
  byte: ['byte', 'kilobyte', 'megabyte', 'gigabyte', 'terabyte', 'petabyte'],
} as const;

/**
 * A number of bytes or bits formatted for the user's language with
 * `Intl.NumberFormat`, in the largest unit it's at least one of, such as
 * "1.5 MB" or "320 kb", in a native `<data>` whose `value` is the number of
 * bytes or bits, so it stays machine-readable.
 *
 * Units are a thousand apart, as macOS, iOS and most file sizes on the web
 * count them, so a kilobyte is 1,000 bytes. `Intl` has no kibibyte.
 *
 * It's formatted in the language of the nearest `lang`, or the browser's when
 * there's none, to one decimal place. Set `format-options`, such as `{
 * "maximumFractionDigits": 2 }`, for others. A value that isn't a number
 * renders nothing.
 *
 * Style it through its part.
 *
 * @attr {Intl.NumberFormatOptions} [format-options] - More `Intl.NumberFormat` options, such as `{ maximumFractionDigits: 2 }`. The attribute is the options as JSON. Its `style`, `unit` and `unitDisplay` are Format Bytes' own. One decimal place, at most, when unset.
 * @attr {'bit'|'byte'} [unit='byte'] - Whether `value` is bytes or bits.
 * @attr {'long'|'narrow'|'short'} [unit-display='short'] - How the unit is written: "MB" when short, "megabytes" when long, and "MB" or "M", depending on the language, when narrow.
 * @attr {number} [value=0] - The number of bytes or bits.
 *
 * @csspart data - The data, its text the formatted size
 */
export default class FormatBytes extends LitElement {
  /**
   * More `Intl.NumberFormat` options, such as `{ maximumFractionDigits: 2 }`.
   * The attribute is the options as JSON. Its `style`, `unit` and
   * `unitDisplay` are Format Bytes' own. One decimal place, at most, when
   * unset.
   */
  @property({ attribute: 'format-options', converter: formatOptionsConverter })
  formatOptions?: Intl.NumberFormatOptions;

  /**
   * Whether `value` is bytes or bits.
   */
  @property({ reflect: true, useDefault: true })
  unit: 'bit' | 'byte' = 'byte';

  /**
   * How the unit is written: "MB" when short, "megabytes" when long, and "MB"
   * or "M", depending on the language, when narrow.
   */
  @property({ attribute: 'unit-display', reflect: true, useDefault: true })
  unitDisplay: 'long' | 'narrow' | 'short' = 'short';

  /**
   * The number of bytes or bits.
   */
  @property({ reflect: true, type: Number, useDefault: true })
  value = 0;

  /** @internal Which version of Slab this is, for debugging. Not public API. */
  @property({ reflect: true })
  readonly version: string = slab.version;

  override render() {
    if (Number.isNaN(this.value)) {
      return html`<data part="data"
        ><!-- The data, its text the formatted size --></data
      >`;
    }

    return html`<data part="data" value=${this.value}
      ><!-- The data, its text the formatted size -->${this.#format()}</data
    >`;
  }

  #format() {
    const names = this.unit === 'bit' ? units.bit : units.byte;
    const locale = localeOf(this);

    const formatterFor = (unit: string | undefined) => {
      return new Intl.NumberFormat(locale, {
        // A minimum above the maximum is an error.
        maximumFractionDigits: Math.max(
          1,
          this.formatOptions?.minimumFractionDigits ?? 0,
        ),
        ...this.formatOptions,
        style: 'unit',
        unit,
        unitDisplay: this.unitDisplay,
      });
    };

    let index = Math.min(
      Math.max(Math.floor(Math.log10(Math.abs(this.value)) / 3), 0),
      names.length - 1,
    );

    let scaled = this.value / 1000 ** index;
    let formatter = formatterFor(names[index]);

    // 999,960 bytes is 999.96 kB, which rounds to "1,000 kB". It's "1 MB".
    const rounded = Number(
      scaled.toFixed(formatter.resolvedOptions().maximumFractionDigits),
    );

    if (index < names.length - 1 && Math.abs(rounded) >= 1000) {
      index += 1;
      scaled = this.value / 1000 ** index;
      formatter = formatterFor(names[index]);
    }

    return formatter.format(scaled);
  }
}
