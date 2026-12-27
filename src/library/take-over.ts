// What a person can have used before a component's module loaded.
const controls =
  'a[href], button, details, input, select, summary, textarea, [tabindex]';

type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

const isField = (element: Element): element is Field =>
  element.matches('input:not([type="file"]), select, textarea');

const isCheckable = (field: Field): field is HTMLInputElement =>
  field.matches('[type="checkbox"], [type="radio"]');

// Whether a person may have changed a field, going by its attributes. One they
// haven't can differ too: a slider with no `value` is at its middle, and a
// `<select>` always has one selected.
const mayHaveChanged = (field: Field) =>
  field instanceof HTMLSelectElement ||
  (isCheckable(field)
    ? field.checked !== field.defaultChecked
    : field.value !== field.defaultValue);

// Each control by its tag, its parts, and how many like it come before it, so
// one can be found again after a render that may have added others, such as a
// clear button once there's something to clear.
function controlsIn(root: ShadowRoot) {
  const counts = new Map<string, number>();
  const found = new Map<string, HTMLElement>();

  for (const control of root.querySelectorAll<HTMLElement>(controls)) {
    // A filled input has a part an empty one doesn't, so only the first.
    const key = `${control.localName} ${control.part.item(0)}`;
    const count = counts.get(key) ?? 0;

    counts.set(key, count + 1);
    found.set(`${key} ${count}`, control);
  }

  return found;
}

/**
 * Empties a shadow root that a server rendered, so the component can render
 * into it, and once it has, puts back what a person did in the meantime.
 *
 * Lit's own hydration keeps the server's elements instead. But it needs the
 * first render in the browser to match the server's exactly, and an attribute
 * that doesn't stays wrong without a word. Slab's components render from what
 * a server can't know, such as their children, the page's language and
 * direction, and the time zone. Rendering again always gives the right result,
 * and it's done before the browser next paints.
 *
 * It costs little more than rendering in the browser alone. From the script
 * starting to the page painting, on a CPU slowed 4x, 300 elements took 411 ms
 * without a server, 428 ms this way and 258 ms with Lit's hydration.
 *
 * What was typed, checked or opened is done again to the new control, with
 * "input" and "change", so the component and whatever listens to it hear of
 * it. Focus and the selection are put back too. If they'd moved on to another
 * component, it hears that as well, so it isn't left as if they were still in
 * it, such as a Combobox with its listbox open.
 */
export default function takeOver(
  host: HTMLElement & { updateComplete: Promise<boolean> },
  root: ShadowRoot,
) {
  const { activeElement } = root;
  const before = controlsIn(root);

  // The selection is lost once its field is removed, so it's read first.
  const { selectionDirection, selectionEnd, selectionStart } = (activeElement ??
    {}) as HTMLInputElement;

  const entered = [...before.values()]
    .filter((control) => isField(control))
    .filter((field) => mayHaveChanged(field))
    .map((field) => ({
      checked: isCheckable(field) && field.checked,
      field,
      value: field.value,
    }));

  root.replaceChildren();

  // Resetting a field gives back what the server rendered it with, as the
  // browser understood it. Only a field that differs was changed by a person.
  // It's slow on a page of many elements, so it's only for one that may be.
  if (entered.length > 0) {
    const form = document.createElement('form');
    form.append(...entered.map(({ field }) => field));
    form.reset();
  }

  const changed = new Map(
    entered
      .filter(({ checked, field, value }) =>
        isCheckable(field) ? field.checked !== checked : field.value !== value,
      )
      .map(({ checked, field, value }) => [field, { checked, value }]),
  );

  // The component sets its fields' values once it's rendered, so this waits
  // until it's done.
  void host.updateComplete.then(() => {
    const after = controlsIn(root);
    let lastChanged: Field | undefined;

    for (const [key, control] of before) {
      const match = after.get(key);

      if (!match) {
        continue;
      }

      if (
        control instanceof HTMLDetailsElement &&
        control.open !== host.hasAttribute('open')
      ) {
        (match as HTMLDetailsElement).open = control.open;
      }

      const change = isField(control) && changed.get(control);

      if (change && isField(match)) {
        if (isCheckable(match)) {
          // A radio is unchecked by the one that's checked in its place.
          if (match.type === 'radio' && !change.checked) {
            continue;
          }

          match.checked = change.checked;
        } else {
          match.value = change.value;
        }

        match.dispatchEvent(
          new Event('input', { bubbles: true, composed: true }),
        );

        match.dispatchEvent(new Event('change', { bubbles: true }));
        lastChanged = match;
      }

      if (control === activeElement) {
        match.focus({ preventScroll: true });

        // `null` for a field with no selection, such as a checkbox.
        if (selectionDirection) {
          (match as HTMLInputElement).setSelectionRange(
            selectionStart,
            selectionEnd,
            selectionDirection,
          );
        }
      }
    }

    if (lastChanged && !activeElement) {
      lastChanged.dispatchEvent(new FocusEvent('blur', { composed: true }));

      lastChanged.dispatchEvent(
        new FocusEvent('focusout', { bubbles: true, composed: true }),
      );
    }
  });
}
