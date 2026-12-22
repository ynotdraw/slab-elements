---
title: Wizard
group: Form
element: '<form> + [role=group]'
tags: [slab-wizard, slab-wizard-panel]
summary: 'A form split into steps, one panel at a time, with Back and Next. Next checks the fields in the current step before moving on, and the last step submits the form.'
example: |
  <form data-done="wizard-done">
    <slab-styled-wizard>
      <slab-styled-steps slot="steps" label="Book a pour" navigable>
        <slab-styled-steps-step>Job</slab-styled-steps-step>
        <slab-styled-steps-step>Pour</slab-styled-steps-step>
        <slab-styled-steps-step>Review</slab-styled-steps-step>
      </slab-styled-steps>

      <slab-styled-wizard-panel label="Job">
        <slab-styled-text-field label="Job name" name="job" required></slab-styled-text-field>
        <slab-styled-text-field label="Site address" name="address" required></slab-styled-text-field>
      </slab-styled-wizard-panel>

      <slab-styled-wizard-panel label="Pour">
        <slab-styled-date-field label="Pour date" name="date" required></slab-styled-date-field>
        <slab-styled-number label="Cubic yards" name="yards" min="1" value="12" required></slab-styled-number>
      </slab-styled-wizard-panel>

      <slab-styled-wizard-panel label="Review">
        <p>The batch plant confirms by phone the day before. Submit to book the truck.</p>
      </slab-styled-wizard-panel>
    </slab-styled-wizard>
  </form>

  <p id="wizard-done" hidden tabindex="-1">Booked. The plant will call to confirm.</p>
usage: |
  <form action="/sign-up" method="post">
    <slab-wizard>
      <slab-steps slot="steps" label="Sign up">
        <slab-steps-step>Account</slab-steps-step>
        <slab-steps-step>Profile</slab-steps-step>
      </slab-steps>

      <slab-wizard-panel label="Account">
        <slab-text-field label="Email" name="email" type="email" required></slab-text-field>
      </slab-wizard-panel>

      <slab-wizard-panel label="Profile">
        <slab-text-field label="Name" name="name"></slab-text-field>
      </slab-wizard-panel>
    </slab-wizard>
  </form>
---

A Wizard shows one Wizard Panel at a time, with Back and Next buttons below it. Next checks every field in the current panel first, Slab's and native ones alike, and stays put while one is invalid: each invalid field shows its message and the first takes focus, as a form's submit button does. Back always goes back. `step` is the current panel, from 1.

Moving with Back or Next dispatches "change" and moves focus to the new panel, which is a group named by its `label`, so a screenreader says where the user is. `next()` and `previous()` move it from code without checking or dispatching anything, and `checkValidity()` and `reportValidity()` check the current panel's fields, for buttons of your own.

## Steps

A Wizard draws no step indicator of its own, and a Steps holds no content: Steps shows where the user is, and the Wizard shows each step's panel and moves between them. Put a [Steps](../steps/) in the `steps` slot to show where the user is. The Wizard keeps the Steps' `step` on its own, so give each Step the same label as its panel. With `navigable`, a Step's button moves the Wizard too, back freely, and forward only once every panel along the way is valid. It stops at the first that isn't and shows its errors.

## In a form

Put the Wizard in a `<form>` (or a [Form](../form/)) so each panel's fields are submitted together. On the last step, Next reads "Submit" and submits the form, after checking every field in it and going back to the panel of the first invalid one. Enter in a field moves to the next step rather than submitting, until the last.

So that a step's Next isn't stopped by a required field in a later panel, which the browser would refuse to check while it's hidden, the Wizard checks the fields itself and sets `noValidate` on its form while it's in it. It puts it back when it leaves. A form that was `novalidate` already, or a submit button with `formnovalidate`, submits without checks, as it would without a Wizard.

Without a form, there's nothing to submit, so the last step has no Next. Finish with a button of your own in the last panel.

## Labels and icons

`back-label`, `next-label` and `submit-label` set the buttons' text, which is "Back", "Next" and "Submit" in English. Slot an icon into `back-icon`, `next-icon` or `submit-icon` to show it in place of the text, and the text stays the button's accessible name.

## Keyboard

| Key          | What it does                                                                            |
| ------------ | --------------------------------------------------------------------------------------- |
| Tab          | Moves through the current panel's fields, then Back and Next.                           |
| Enter, Space | On Back or Next, moves to the previous or next panel.                                   |
| Enter        | In a field of a Wizard in a form, moves to the next panel, or submits on the last step. |
