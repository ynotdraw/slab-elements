// What the docs' examples do beyond their markup, as the page around them
// would. It's in a module of its own, with nothing from the docs site in it,
// so that "Open in StackBlitz" can copy it into each example's project as is.

/**
 * `indeterminate` is a property only, as on a native checkbox, so markup
 * can't set it. The examples' Checkboxes ask for it with
 * `data-indeterminate`.
 */
export function setIndeterminate(): void {
  for (const checkbox of document.querySelectorAll<
    HTMLElement & { indeterminate: boolean }
  >('[data-indeterminate]')) {
    checkbox.indeterminate = true;
  }
}

/**
 * The examples' buttons, and their Tables' sorting. Listened for on the
 * document, so they work for whatever examples are on the page.
 */
export function listen(): void {
  // Each button names the element it acts on by `id`, so the markup shown
  // under an example reads like the markup that runs it.
  document.addEventListener('click', (event) => {
    const button =
      event.target instanceof Element
        ? event.target.closest<HTMLElement>(
            '[data-open], [data-show], [data-show-modal], [data-announce], [data-play], [data-pause], [data-reset]',
          )
        : null;

    if (!button) {
      return;
    }

    const { announce, message, open, pause, play, reset, show, showModal } =
      button.dataset;

    if (open) {
      document.getElementById(open)?.setAttribute('open', '');
    }

    if (showModal) {
      const dialog = document.getElementById(showModal) as
        (HTMLElement & { index?: number; showModal(): void }) | null;

      // A Lightbox opens on the image whose thumbnail was pressed.
      if (dialog && button.dataset.index) {
        dialog.index = Number(button.dataset.index);
      }

      dialog?.showModal();
    }

    if (show) {
      const toast = document.getElementById(show) as
        (HTMLElement & { show(): Promise<void> }) | null;

      void toast?.show();
    }

    // Timers are played and paused as a `<video>` is, and reset by setting
    // their `currentTime` back to 0.
    const timerId = play ?? pause ?? reset;

    if (timerId) {
      const timer = document.getElementById(timerId) as
        | (HTMLElement & {
            currentTime: number;
            pause(): void;
            play(): void;
          })
        | null;

      if (play) {
        timer?.play();
      } else {
        timer?.pause();
      }

      if (reset && timer) {
        timer.currentTime = 0;
      }
    }

    if (announce) {
      const alert = document.getElementById(announce);

      if (alert) {
        alert.hidden = false;
        alert.textContent = message ?? '';
      }
    }
  });

  // Drop Zones with `data-move` take the Draggable dropped on them, as a
  // board moves a card from one column to another. Slab leaves what a drop
  // means to the page.
  let dragged: Element | undefined;

  document.addEventListener('dragstart', (event) => {
    dragged =
      event.target instanceof Element &&
      event.target.matches('slab-styled-draggable, slab-draggable')
        ? event.target
        : undefined;
  });

  document.addEventListener('dragend', () => {
    dragged = undefined;
  });

  document.addEventListener('drop', (event) => {
    const zone =
      event.target instanceof Element
        ? event.target.closest('[data-move]')
        : null;

    if (zone && dragged && dragged.parentElement !== zone) {
      zone.append(dragged);
    }
  });

  // A field with `data-highlight` marks what's typed in it in each Highlight
  // inside the element it names by `id`, as a page marks the query in its
  // search results.
  document.addEventListener('input', (event) => {
    const field =
      event.target instanceof HTMLElement &&
      event.target.matches('[data-highlight]')
        ? (event.target as HTMLElement & { value: string })
        : null;

    const results = field?.dataset.highlight
      ? document.getElementById(field.dataset.highlight)
      : null;

    for (const highlight of results?.querySelectorAll<
      HTMLElement & { query: string }
    >('slab-styled-highlight, slab-highlight') ?? []) {
      highlight.query = field?.value ?? '';
    }
  });

  // Tables sort their rows by the column the user sorts. Slab leaves sorting
  // the rows to the page, as a page that renders them from data would. Each
  // row's Cells are in the same order as the Column Headers.
  document.addEventListener('sort', (event) => {
    const header = event.target as HTMLElement & { sort: string };
    const row = header.parentElement;
    const table = row?.closest(
      'slab-styled-data-grid, slab-styled-table, slab-data-grid, slab-table',
    );
    const body = table?.querySelector(
      'slab-styled-table-body, slab-table-body',
    );

    if (!row || !body) {
      return;
    }

    const column = [...row.children].indexOf(header);
    const direction = header.sort === 'descending' ? -1 : 1;

    // A Cell's `data-sort`, when it has one, is what it sorts by, such as
    // "-0.38" for "−0.38%". Numbers sort as numbers, and the rest as text.
    const value = (row: Element) => {
      const cell = row.children[column] as HTMLElement | undefined;

      return cell?.dataset.sort ?? cell?.textContent?.trim() ?? '';
    };

    const compare = (a: string, b: string) =>
      a !== '' &&
      b !== '' &&
      !Number.isNaN(Number(a)) &&
      !Number.isNaN(Number(b))
        ? Number(a) - Number(b)
        : a.localeCompare(b, undefined, { numeric: true });

    const rows = [...body.children].toSorted(
      (a, b) => direction * compare(value(a), value(b)),
    );

    body.append(...rows);
  });

  // An Image Crop with `data-preview` shows what it crops in the `<img>` it
  // names by `id`, as a page shows what it's about to upload. "load" doesn't
  // bubble, so it's heard on the way down instead.
  const preview = (event: Event) => {
    const crop =
      event.target instanceof HTMLElement && event.target.dataset.preview
        ? (event.target as HTMLElement & {
            toCanvas(): HTMLCanvasElement;
          })
        : null;

    const image = crop?.dataset.preview
      ? document.getElementById(crop.dataset.preview)
      : null;

    if (crop && image instanceof HTMLImageElement) {
      image.src = crop.toCanvas().toDataURL();
    }
  };

  document.addEventListener('change', preview);
  document.addEventListener('load', preview, { capture: true });

  // A form with `data-send` adds what's typed in it to the Message Log it
  // names by `id`, as the user's own message, then streams in a reply a word
  // at a time, as a chat with an assistant would. The log is `busy` while
  // the reply arrives, so a screenreader reads it once it's whole. Heard on
  // the way down, before the docs site's router takes the submission for a
  // navigation.
  const replies = [
    'Noted. I will let the pump operator know.',
    'Thanks. Send a photo of the forms when you can.',
    'Sounds good. Call me if the truck is late.',
  ];

  let replyIndex = 0;

  document.addEventListener(
    'submit',
    (event) => {
      const form =
        event.target instanceof HTMLFormElement && event.target.dataset.send
          ? event.target
          : null;

      const log = form?.dataset.send
        ? (document.getElementById(form.dataset.send) as
            (HTMLElement & { busy: boolean; scrollToEnd(): void }) | null)
        : null;

      if (!form || !log) {
        return;
      }

      event.preventDefault();

      const text = String(new FormData(form).get('message') ?? '').trim();

      if (text === '') {
        return;
      }

      const message = document.createElement('p');
      message.dataset.from = 'me';
      message.textContent = text;
      log.append(message);
      log.scrollToEnd();
      form.reset();

      const words = (replies[replyIndex++ % replies.length] ?? '').split(' ');

      setTimeout(() => {
        const reply = document.createElement('p');

        log.busy = true;
        log.append(reply);

        const timer = setInterval(() => {
          reply.textContent =
            `${reply.textContent ?? ''} ${words.shift() ?? ''}`.trim();

          if (words.length === 0) {
            clearInterval(timer);
            log.busy = false;
          }
        }, 120);
      }, 600);
    },
    { capture: true },
  );

  // A form with `data-done` shows the element it names by `id` in place of
  // itself once it's submitted, rather than sending anything. Cancelled on
  // the way down, before the docs site's router takes the submission for a
  // navigation, but only acted on once the submission reaches the document,
  // since a Wizard in the form stops one that's really a move to its next
  // step, or that it found an invalid field in.
  const doneForm = (event: Event) => {
    return event.target instanceof HTMLFormElement && event.target.dataset.done
      ? event.target
      : null;
  };

  document.addEventListener(
    'submit',
    (event) => {
      if (doneForm(event)) {
        event.preventDefault();
      }
    },
    { capture: true },
  );

  document.addEventListener('submit', (event) => {
    const form = doneForm(event);
    const done = form?.dataset.done
      ? document.getElementById(form.dataset.done)
      : null;

    if (form && done) {
      form.hidden = true;
      done.hidden = false;
      done.focus();
    }
  });

  // Color parts that share a `data-color` hand their color along as it
  // changes, as a color picker of your own made of them would. `hue` goes
  // too, since a gray's `value` can't say it.
  document.addEventListener('input', (event) => {
    const source = event.target;

    if (!(source instanceof HTMLElement) || !source.dataset.color) {
      return;
    }

    type Part = HTMLElement & { hue?: number; value: string };

    for (const part of document.querySelectorAll<Part>(
      `[data-color="${source.dataset.color}"]`,
    )) {
      if (part !== source) {
        part.value = (source as Part).value;

        if ('hue' in source && 'hue' in part) {
          part.hue = (source as Part).hue;
        }
      }
    }
  });
}
