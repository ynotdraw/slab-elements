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
   * How many items there are, to tell whether any were added since it asked.
   */
  count: () => number;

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
 * `canLoad()` turns true while the end is in view, as when loading finishes
 * and what loaded didn't fill the view. A host that's asked and loads nothing,
 * because there's nothing more, isn't asked again until the end leaves the
 * view and comes back, or it loads something of its own accord, such as the
 * results of a search.
 *
 * A list that closes is asked afresh each time it opens. The end leaves the
 * view as it closes, but the browser only says so on its next frame, and never
 * does when it's open again by then. So it's only watched while it's open.
 */
export default class LoadMoreController implements ReactiveController {
  hostUpdated() {
    const isShown = this.#config.isShown?.() ?? true;

    if (isShown !== this.#isShown) {
      this.#isShown = isShown;
      this.#watch();
    }

    this.#check();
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

  constructor(host: ReactiveControllerHost, config: LoadMoreConfig) {
    this.#config = config;
    host.addController(this);
  }

  // How many items there were when it last asked, until it's known whether that
  // loaded any.
  #askedCount?: number;

  #config: LoadMoreConfig;

  #isInView = false;

  #isShown = true;

  #observer?: IntersectionObserver;

  #wasReady = false;

  #watcher?: Element;

  #onIntersection = (entries: IntersectionObserverEntry[]) => {
    // The latest is what's true now, when more than one queued up.
    for (const entry of entries) {
      this.#isInView = entry.isIntersecting;

      if (!this.#isInView) {
        this.#askedCount = undefined;
      }
    }

    this.#check();
  };

  // Called with the watcher when it's rendered or its host is connected again,
  // and with nothing when its host is disconnected, when what was in view no
  // longer is.
  #onWatcher = (watcher?: Element) => {
    this.#watcher = watcher;
    this.#watch();
  };

  // Asks once it's ready, where it wasn't before: the end is in view and more
  // can be asked for. Unless it's ready again because what it last asked for has
  // loaded, and that was nothing. Asking then would never end, since a host sets
  // and unsets `busy` each time it's asked.
  #check() {
    const isReady = this.#isInView && this.#config.canLoad();

    if (isReady && !this.#wasReady) {
      const count = this.#config.count();

      if (count === this.#askedCount) {
        this.#askedCount = undefined;
      } else {
        this.#askedCount = count;

        // After the update rather than during it, so a "loadmore" listener that
        // sets `busy` doesn't update the host while it's updating.
        queueMicrotask(this.#config.onLoadMore);
      }
    }

    this.#wasReady = isReady;
  }

  // Starts over: whatever was in view or asked for before no longer counts. A
  // new observer always reports once, on the next frame, whether the end is in
  // view.
  #watch() {
    // Any it has queued are from before.
    this.#observer?.takeRecords();
    this.#observer?.disconnect();
    this.#askedCount = undefined;
    this.#isInView = false;
    this.#wasReady = false;

    if (this.#watcher && this.#isShown) {
      this.#observer = new IntersectionObserver(this.#onIntersection, {
        root: this.#config.root?.() ?? null,
      });

      this.#observer.observe(this.#watcher);
    }
  }
}
