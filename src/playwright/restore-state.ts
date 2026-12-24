import type { Locator } from '@playwright/test';

/**
 * Changes a control's properties, then replaces it with a copy of what it was
 * and has the copy restore the changed one's state, as the browser does after
 * navigating back to a page. Going back for real isn't practical in a test.
 */
export default async function restoreState(
  locator: Locator,
  properties: Record<string, unknown>,
) {
  await locator.evaluate(async (element, properties) => {
    type State = File | FormData | string | null;

    interface Control extends HTMLElement {
      formStateRestoreCallback(state: State): void;
      updateComplete: Promise<boolean>;
    }

    const control = element as Control;
    const copy = control.cloneNode(true) as Control;
    const setFormValue = ElementInternals.prototype.setFormValue;

    let state: State = null;

    ElementInternals.prototype.setFormValue = function (
      value,
      ownState = value,
    ) {
      // Not a control's inside it, such as a Transfer List's Listbox.
      if (this.shadowRoot === control.shadowRoot) {
        state = ownState;
      }

      setFormValue.call(this, value, ownState);
    };

    Object.assign(control, properties);
    await control.updateComplete;

    ElementInternals.prototype.setFormValue = setFormValue;

    control.replaceWith(copy);

    // Before its first update, which is when the browser calls it. It doesn't
    // when there's no state.
    if (state !== null) {
      copy.formStateRestoreCallback(state);
    }

    await copy.updateComplete;
  }, properties);
}
