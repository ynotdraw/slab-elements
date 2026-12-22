import './steps.js';
import './steps.step.js';
import './text-field.js';
import './wizard.js';
import './wizard.panel.js';
import { html } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { withActions } from 'storybook/actions/decorator';
import type { Meta, StoryObj } from '@storybook/web-components';

const meta: Meta = {
  title: 'Wizard',
  decorators: [
    withActions,
    (story) =>
      html`<script type="ignore">
          import 'slab-elements/steps.js';
          import 'slab-elements/text-field.js';
          import 'slab-elements/wizard.js';
        </script>

        ${story()}`,
  ],
  parameters: {
    actions: {
      handles: ['change', 'submit'],
    },
    docs: {
      story: {
        autoplay: true,
      },
    },
  },
  args: {
    'slot="default"': '',
    'slot="steps"': '',
    'addEventListener(event, handler)': '',
    'checkValidity()': '',
    'next()': '',
    'previous()': '',
    'reportValidity()': '',
    step: 1,
    version: '',
  },
  argTypes: {
    'back-label': {
      table: {
        type: {
          summary: 'string',
          detail:
            '// The Back button\'s text and accessible name. "Back" when unset.',
        },
      },
    },
    'next-label': {
      table: {
        type: {
          summary: 'string',
          detail:
            '// The Next button\'s text and accessible name. "Next" when unset.',
        },
      },
    },
    'submit-label': {
      table: {
        type: {
          summary: 'string',
          detail:
            '// The Next button\'s text on the last step, where it submits the form. "Submit" when unset.',
        },
      },
    },
    'slot="default"': {
      control: false,
      table: {
        type: {
          summary: 'WizardPanel',
          detail: '// The Wizard Panels, in order.',
        },
      },
      type: { name: 'function', required: true },
    },
    'slot="steps"': {
      control: false,
      table: {
        type: {
          summary: 'Steps',
          detail:
            "// A Steps that shows where the user is, kept on the Wizard's step.",
        },
      },
    },
    'addEventListener(event, handler)': {
      control: false,
      table: {
        type: {
          summary: 'method',
          detail:
            '(event: "change", handler: (event: Event) => void): void\n\n// When the user moves to another panel.',
        },
      },
      type: { name: 'function' },
    },
    'checkValidity()': {
      control: false,
      table: {
        type: {
          summary: 'method',
          detail:
            "() => boolean\n\n// Whether the current panel's fields are valid, showing nothing.",
        },
      },
    },
    'next()': {
      control: false,
      table: {
        type: {
          summary: 'method',
          detail:
            '() => void\n\n// Goes to the next panel without checking the current one.',
        },
      },
    },
    'previous()': {
      control: false,
      table: {
        type: {
          summary: 'method',
          detail: '() => void\n\n// Goes to the previous panel.',
        },
      },
    },
    'reportValidity()': {
      control: false,
      table: {
        type: {
          summary: 'method',
          detail:
            "() => boolean\n\n// Whether the current panel's fields are valid, showing each invalid one's message.",
        },
      },
    },
    step: {
      control: { type: 'number', min: 1 },
      table: {
        defaultValue: { summary: '1' },
        type: {
          summary: 'number',
          detail: '// The current panel, from 1.',
        },
      },
    },
    version: {
      control: false,
      table: {
        defaultValue: {
          summary: import.meta.env.VITE_SLAB_VERSION,
        },
        type: { summary: 'string', detail: '// For debugging' },
      },
    },
  },
  render(arguments_) {
    return html`<form @submit=${(event: Event) => event.preventDefault()}>
      <slab-wizard
        back-label=${ifDefined(arguments_['back-label'])}
        next-label=${ifDefined(arguments_['next-label'])}
        step=${arguments_.step}
        submit-label=${ifDefined(arguments_['submit-label'])}
      >
        <slab-steps slot="steps" label="Sign up" navigable>
          <slab-steps-step>Account</slab-steps-step>
          <slab-steps-step>Profile</slab-steps-step>
          <slab-steps-step>Review</slab-steps-step>
        </slab-steps>

        <slab-wizard-panel label="Account">
          <slab-text-field
            label="Email"
            name="email"
            type="email"
            required
          ></slab-text-field>
        </slab-wizard-panel>

        <slab-wizard-panel label="Profile">
          <slab-text-field label="Name" name="name"></slab-text-field>
        </slab-wizard-panel>

        <slab-wizard-panel label="Review">Ready to sign up?</slab-wizard-panel>
      </slab-wizard>
    </form>`;
  },
};

export default meta;

export const Wizard: StoryObj = {};
