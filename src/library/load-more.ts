import {
  html,
  type ReactiveController,
  type ReactiveControllerHost,
} from 'lit';
import { ref } from 'lit/directives/ref.js';
import { styleMap, type StyleInfo } from 'lit/directives/style-map.js';

export interface LoadMoreConfig {
  /**
   * Whether more can be asked for now: not while it's busy loading, and not
   * while the user can't use it.
   */
  canLoad: () => boolean;

  /**
   * The text of each item, to tell whether what it asked for loaded anything.
   * Text rather than how many there are, since a search can replace them with
   * as many others, and rather than the elements themselves, since a framework
   * can reuse those for other items, and a listener can recreate them all to
   * add nothing.
   */
  itemTexts: () => string[];

  /**
   * Styles for what's at the end of the list, such as a Table's, which lays it
   * out as a caption so it's below the rows.
   */
  endStyles?: StyleInfo;

  /**
   * Whether the list is showing, when it's in something that opens and closes,
   * such as a popover. Without it, it always is.
   */
  isShown?: () => boolean;

  /**
   * The element that scrolls the list, when it's always the one, such as a
   * Combobox's popover. Without it, whatever clips the list or scrolls it, up
   * to the viewport, is what the end has to come into view of.
   */
  root?: () => Element | undefined;

  /**
   * Asks for more. The host dispatches "loadmore" from here, so the analyzer
   * finds it in the host's own module.
   */
  onLoadMore: () => void;
}

/**
 * Asks for more items when the end of a list nears the user's view, for a
 * Listbox, Combobox or Table that loads its items as they're scrolled to.
 *
 * It watches an element at the end of the list, which `render()` renders,
 * with an `IntersectionObserver` that has no root, so it sees the end come
 * into view whatever scrolls: the list's own scroller, a container around it,
 * or the page. That element reaches back over the last stretch of the list,
 * so more is asked for a little before the user gets to the end.
 *
 * It asks each time the end comes into view while `canLoad()`, and each time
 * `canLoad()` turns true and the end is still in view on the next frame, as
 * when loading finishes and what loaded didn't fill the view. A host that's
 * asked and loads nothing, because there's nothing more, isn't asked again
 * until the end leaves the view and comes back, or it loads something of its
 * own accord, such as the results of a search.
 *
 * A list that closes is asked afresh each time it opens. The end leaves the
 * view as it closes, but the browser only says so on its next frame, and never
 * does when it's open again by then. So it's only watched while it's open. A
 * host that can close and open again before it updates calls `reset()` as it
 * closes.
 */
export default class LoadMoreController implements ReactiveController {
  hostUpdated() {
    const isShown = this.#config.isShown?.() ?? true;
    const canLoad = this.#config.canLoad();

    if (isShown !== this.#isShown) {
      this.#isShown = isShown;
      this.reset();
    } else if (canLoad && !this.#couldLoad) {
      // What loaded hasn't been laid out yet, so whether the end was in view
      // before says nothing about whether it is now.
      this.#observe();
    }

    this.#couldLoad = canLoad;
  }

  /**
   * The end of the list: the watcher, then `content`, such as the "loading"
   * slot. Hidden from the accessibility tree, since a listbox or a table may
   * hold only its own roles, and the host's `aria-busy` says it's loading.
   *
   * Its functional styles are inline, set through the CSSOM so a Content
   * Security Policy allows them, rather than in a stylesheet whose selectors
   * consumers couldn't write. The watcher reaches back over the last stretch
   * of the list, so more is asked for a little before the user gets to the
   * end, and it takes no room and can't be clicked. It ends where `content`
   * starts, so `content` showing and hiding doesn't move it out of view and
   * back, which would ask again.
   */
  render(content: unknown) {
    return html`<div
      aria-hidden="true"
      style=${styleMap({ position: 'relative', ...this.#config.endStyles })}
    >
      <div
        data-test="load-more"
        style=${styleMap({
          'block-size': '8rem',
          'inset-block-end': '100%',
          'inset-inline': '0',
          'pointer-events': 'none',
          position: 'absolute',
          visibility: 'hidden',
        })}
        ${ref(this.#onWatcher)}
      ></div>
      ${content}
    </div>`;
  }

  /**
   * Starts over: whatever was in view or asked for before no longer counts.
   */
  reset() {
    this.#askedTexts = undefined;
    this.#observe();
  }

  constructor(host: ReactiveControllerHost, config: LoadMoreConfig) {
    this.#config = config;
    host.addController(this);
  }

  // The items' text when it last asked, until it's known whether that loaded
  // any.
  #askedTexts?: string;

  #config: LoadMoreConfig;

  #couldLoad = false;

  #isShown = true;

  #observer?: IntersectionObserver;

  #watcher?: Element;

  #onIntersection = (entries: IntersectionObserverEntry[]) => {
    // The latest is what's true now, when more than one queued up.
    for (const entry of entries) {
      if (!entry.isIntersecting) {
        this.#askedTexts = undefined;
      }
    }

    if (entries.at(-1)?.isIntersecting && this.#config.canLoad()) {
      this.#ask();
    }
  };

  // Called with the watcher when it's rendered or its host is connected again,
  // and with nothing when its host is disconnected, when what was in view no
  // longer is.
  #onWatcher = (watcher?: Element) => {
    this.#watcher = watcher;
    this.reset();
  };

  // Unless what it last asked for has loaded, and that was nothing. Asking then
  // would never end, since a host sets and unsets `busy` each time it's asked.
  #ask() {
    const texts = JSON.stringify(this.#config.itemTexts());

    if (texts === this.#askedTexts) {
      this.#askedTexts = undefined;

      return;
    }

    this.#askedTexts = texts;
    this.#config.onLoadMore();
  }

  // A new observer always reports once, on the next frame, whether the end is
  // in view.
  #observe() {
    // Any it has queued are from before.
    this.#observer?.takeRecords();
    this.#observer?.disconnect();

    if (this.#watcher && this.#isShown) {
      this.#observer = new IntersectionObserver(this.#onIntersection, {
        root: this.#config.root?.() ?? null,
      });

      this.#observer.observe(this.#watcher);
    }
  }
}
