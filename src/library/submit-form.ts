/**
 * Submits `form` as Enter in a native input does. The first submit button is
 * clicked, so the form knows what it was submitted with, and nothing happens
 * while that button is disabled. A form without one is submitted anyway.
 */
export default function (form: HTMLFormElement | null) {
  const button = [...(form?.elements ?? [])].find(
    (element): element is HTMLButtonElement | HTMLInputElement =>
      (element instanceof HTMLButtonElement ||
        element instanceof HTMLInputElement) &&
      element.type === 'submit',
  );

  if (!button) {
    form?.requestSubmit();

    return;
  }

  // Clicking a disabled one does nothing.
  button.click();
}
