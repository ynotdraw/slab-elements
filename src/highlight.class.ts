import { html, isServer, type TemplateResult } from 'lit';
import { property, state } from 'lit/decorators.js';
import LitElement from './library/lit-element.js';
import { MutationObserver } from './library/browser-classes.js';
import { localeOf } from './library/format.js';
import slab from './library/version.js';

// A letter, a number, a combining mark or an underscore: what a whole word is
// made of, as `whole-words` reads it.
const wordCharacter = /[\p{L}\p{M}\p{N}_]/u;

// Combining marks, which `NFD` splits accents into.
const combiningMarks = /\p{M}/gu;

/**
 * Its text, with each match of `query` in a native `<mark>`, such as the
 * letters typed into a search in each of its results.
 *
 * The text is its own text content, so it's there before Slab loads and stays
 * the text an Option, a link or a cell is named by. It's matched the way a
 * browser's find bar matches it: ignoring case and accents, in the language of
 * the nearest `lang`, everywhere it appears. Set `match-case`,
 * `match-diacritics` or `whole-words` to be stricter. Any elements in it are
 * read as their text.
 *
 * Style the matches through their part. A `<mark>` is yellow until your
 * styles say otherwise.
 *
 * @attr {boolean} [match-case=false] - Matches only where the case is the query's too, so "Pour" doesn't match "pour".
 * @attr {boolean} [match-diacritics=false] - Matches only where the accents are the query's too, so "creme" doesn't match "crème".
 * @attr {string} [query=''] - The text to mark, everywhere it appears. Nothing is marked when it's empty.
 * @attr {boolean} [whole-words=false] - Matches only whole words, so "slab" doesn't match "slabs".
 *
 * @slot {Text} - The text. It's read for its text content and isn't shown itself: what's shown is that text with its matches marked.
 *
 * @csspart mark - Each match
 *
 * @readonly
 * @prop {number} matchCount - How many matches are marked.
 */
export default class Highlight extends LitElement {
  /**
   * Matches only where the case is the query's too, so "Pour" doesn't match
   * "pour".
   */
  @property({ attribute: 'match-case', reflect: true, type: Boolean })
  matchCase = false;

  /**
   * Matches only where the accents are the query's too, so "creme" doesn't
   * match "crème".
   */
  @property({ attribute: 'match-diacritics', reflect: true, type: Boolean })
  matchDiacritics = false;

  /**
   * The text to mark, everywhere it appears. Nothing is marked when it's
   * empty.
   */
  @property({ reflect: true, useDefault: true })
  query = '';

  /** @internal Which version of Slab this is, for debugging. Not public API. */
  @property({ reflect: true })
  readonly version: string = slab.version;

  /**
   * Matches only whole words, so "slab" doesn't match "slabs".
   */
  @property({ attribute: 'whole-words', reflect: true, type: Boolean })
  wholeWords = false;

  /**
   * How many matches are marked.
   */
  get matchCount(): number {
    return this.#ranges().length;
  }

  override connectedCallback() {
    super.connectedCallback();
    this.text = this.textContent;
  }

  override render() {
    const text = this.text;
    const segments: (TemplateResult | string)[] = [];
    let index = 0;

    for (const [start, end] of this.#ranges()) {
      segments.push(
        text.slice(index, start),
        this.#renderMark(text.slice(start, end)),
      );

      index = end;
    }

    segments.push(text.slice(index));

    // The text is slotted, out of sight, so it's left out of the accessibility
    // tree. Text that isn't slotted anywhere would be too, but some tools,
    // like Playwright's `getByRole()`, would still read it into a name.
    //
    // A server doesn't know the text, so there it's the slot that shows it.
    return html`<slot ?hidden=${!isServer}>
        <!--
          The text. It's read for its text content and isn't shown itself:
          what's shown is that text with its matches marked.
          @type {Text}
        --></slot
      >${segments}`;
  }

  constructor() {
    super();

    // Text that changes, however a framework changes it, is marked again.
    this.#observer.observe(this, {
      characterData: true,
      childList: true,
      subtree: true,
    });
  }

  // The text content, kept as state so a change renders.
  @state()
  private text = '';

  #observer = new MutationObserver(() => {
    this.text = this.textContent;
  });

  // The text without what `match-case` and `match-diacritics` leave out, and
  // where in the text each of its code units came from. A character can fold
  // to more than one code unit, as "İ" lowercases to "i̇", or to none, as an
  // accent split off its letter does. One that folds to none is taken into the
  // character before it, so a match takes its accents along.
  #fold(text: string) {
    const locale = localeOf(this);
    let folded = '';
    const starts: number[] = [];
    const ends: number[] = [];
    let index = 0;

    for (const character of text) {
      const end = index + character.length;
      const units = this.#foldCharacter(character, locale);

      if (units.length === 0 && ends.length > 0) {
        ends[ends.length - 1] = end;
      }

      for (const unit of units) {
        folded += unit;
        starts.push(index);
        ends.push(end);
      }

      index = end;
    }

    return { ends, folded, starts };
  }

  #foldCharacter(character: string, locale?: string) {
    const cased = this.matchCase
      ? character
      : character.toLocaleLowerCase(locale);

    // Decomposed either way, so "é" as one code point or as "e" and an accent
    // are the same.
    const decomposed = cased.normalize('NFD');

    return this.matchDiacritics
      ? decomposed
      : decomposed.replaceAll(combiningMarks, '');
  }

  #isWholeWord(text: string, start: number, end: number) {
    const before = [...text.slice(0, start)].at(-1) ?? '';
    const after = [...text.slice(end)][0] ?? '';

    return !wordCharacter.test(before) && !wordCharacter.test(after);
  }

  // without overlapping.
  #ranges(): [number, number][] {
    const query = this.#fold(this.query).folded;

    if (query === '') {
      return [];
    }

    const text = this.text;
    const { ends, folded, starts } = this.#fold(text);
    const ranges: [number, number][] = [];
    let from = 0;
    let index = folded.indexOf(query, from);

    while (index !== -1) {
      // Starts and ends only grow, so these are the first and the last.
      const start = Math.min(...starts.slice(index, index + query.length));
      const end = Math.max(...ends.slice(index, index + query.length));
      const previous = ranges.at(-1);

      if (
        (!previous || start >= previous[1]) &&
        (!this.wholeWords || this.#isWholeWord(text, start, end))
      ) {
        ranges.push([start, end]);
        from = index + query.length;
      } else {
        from = index + 1;
      }

      index = folded.indexOf(query, from);
    }

    return ranges;
  }

  // Where each match is in the text, as start and end indexes, in order and
  #renderMark(match: string) {
    return html`<mark part="mark"><!-- Each match -->${match}</mark>`;
  }
}
