---
'slab-elements': minor
---

Adds Wizard, `<slab-wizard>` and `<slab-wizard-panel>`: a task of several steps, such as a checkout or a sign-up, one panel at a time, with Back and Next buttons. Next checks every field in the current panel first, Slab's and native ones alike, and stays put while one is invalid, showing each one's message and focusing the first. Moving dispatches "change" and moves focus to the new panel, a group named by its `label`. `step` is the current panel, from 1, and `next()`, `previous()`, `checkValidity()` and `reportValidity()` are there for buttons of your own.

Put a Steps in its `steps` slot to show where the user is, and the Wizard keeps it on its step. In a `navigable` Steps, a Step's button moves the Wizard too, forward only once every panel along the way is valid.

In a `<form>`, Next reads "Submit" on the last step and submits the form, after checking every field in it, and Enter in a field moves to the next step until then. The Wizard sets `noValidate` on its form while it's in it, so a hidden panel's required field doesn't stop an earlier step, and checks the fields itself. Name the buttons with `back-label`, `next-label` and `submit-label`, or slot icons into `back-icon`, `next-icon` and `submit-icon`.
