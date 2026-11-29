import { html, nothing } from 'lit';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import { withActions } from 'storybook/actions/decorator';
import type { Meta, StoryObj } from '@storybook/web-components';
import './date-time-field.js';

const meta: Meta = {
  title: 'Date Time Field',
  decorators: [
    withActions,
    (story) =>
      html`<form action="/">
        <script type="ignore">
          import 'slab-elements/date-time-field.js';
        </script>

        ${story()}
      </form>`,
  ],
  parameters: {
    actions: {
      handles: ['change', 'input', 'invalid'],
    },
    docs: {
      story: {
        autoplay: true,
      },
    },
  },
  args: {
    label: 'Label',
    'addEventListener(event, handler)': '',
    autocomplete: '',
    'checkValidity()': '',
    disabled: false,
    'hide-label': false,
    max: '',
    min: '',
    name: '',
    readonly: false,
    'reportValidity()': '',
    required: false,
    'resetValidityFeedback()': '',
    'setCustomValidity(message)': '',
    'setValidity(flags, message)': '',
    'slot="description"': '',
    step: '',
    'time-zone': '',
    'time-zone-label': '',
    'time-zone-name': '',
    'time-zones': '',
    value: '',
    version: '',
  },
  argTypes: {
    label: {
      table: { type: { summary: 'string' } },
      type: { name: 'string', required: true },
    },
    'addEventListener(event, handler)': {
      control: false,
      table: {
        type: {
          summary: 'method',
          detail:
            '(event: "change" | "input" | "invalid", handler: (event: Event) => void): void',
        },
      },
    },
    autocomplete: {
      table: { type: { summary: 'string' } },
    },
    'checkValidity()': {
      control: false,
      table: { type: { summary: 'method', detail: '(): boolean' } },
    },
    disabled: {
      table: {
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    'hide-label': {
      table: {
        defaultValue: { summary: 'false' },
        type: {
          summary: 'boolean',
          detail:
            '// Hides the label visually. It still names the input for screenreaders.',
        },
      },
    },
    max: {
      table: {
        type: {
          summary: 'string',
          detail: '// The latest date and time allowed, as "yyyy-mm-ddThh:mm".',
        },
      },
    },
    min: {
      table: {
        type: {
          summary: 'string',
          detail:
            '// The earliest date and time allowed, as "yyyy-mm-ddThh:mm". Also where `step` counts from.',
        },
      },
    },
    name: {
      table: {
        defaultValue: { summary: '""' },
        type: { summary: 'string' },
      },
    },
    readonly: {
      table: {
        defaultValue: { summary: 'false' },
        type: {
          summary: 'boolean',
          detail:
            '// Unlike `disabled`, a readonly field is still focusable and still submitted.',
        },
      },
    },
    'reportValidity()': {
      control: false,
      table: { type: { summary: 'method', detail: '(): boolean' } },
    },
    required: {
      table: {
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    'resetValidityFeedback()': {
      control: false,
      table: {
        type: {
          summary: 'method',
          detail: `
(): void

// Clears the validity feedback without changing \`validity\`.
          `,
        },
      },
    },
    'setCustomValidity(message)': {
      control: false,
      table: {
        type: { summary: 'method', detail: '(message: string): void' },
      },
    },
    'setValidity(flags, message)': {
      control: false,
      table: {
        type: {
          summary: 'method',
          detail: '(flags?: ValidityStateFlags, message?: string): void',
        },
      },
    },
    'slot="description"': {
      table: { type: { summary: 'Element | string' } },
    },
    step: {
      table: {
        type: {
          summary: 'string',
          detail:
            '// In seconds, or "any". 60 when unset, so there\'s no seconds to fill in. Counted from `min` when there is one.',
        },
      },
    },
    'time-zone': {
      table: {
        type: {
          summary: 'string',
          detail:
            '// An IANA name, such as "America/New_York". The browser\'s own when unset. The attribute is the default. The property is the current one.',
        },
      },
    },
    'time-zone-label': {
      table: {
        type: {
          summary: 'string',
          detail: '// The select\'s label. "Time zone" in English when unset.',
        },
      },
    },
    'time-zone-name': {
      table: {
        type: {
          summary: 'string',
          detail:
            '// The name the time zone is submitted under. Not submitted when unset.',
        },
      },
    },
    'time-zones': {
      table: {
        type: {
          summary: 'string',
          detail:
            '// Space-separated IANA names to choose from. Every time zone the browser knows when unset.',
        },
      },
    },
    value: {
      table: {
        defaultValue: { summary: '""' },
        type: {
          summary: 'string',
          detail:
            '// "yyyy-mm-ddThh:mm", with ":ss" and ".sss" when it has them. The attribute is the default value. The property is the current one.',
        },
      },
    },
    version: {
      control: false,
      table: {
        defaultValue: { summary: import.meta.env.VITE_SLAB_VERSION },
        type: { summary: 'string', detail: '// For debugging' },
      },
    },
  },
  render(arguments_) {
    /* eslint-disable @typescript-eslint/no-unsafe-argument, @typescript-eslint/prefer-nullish-coalescing */
    return html`<slab-date-time-field
      autocomplete=${arguments_.autocomplete || nothing}
      label=${arguments_.label || nothing}
      max=${arguments_.max || nothing}
      min=${arguments_.min || nothing}
      name=${arguments_.name || nothing}
      step=${arguments_.step || nothing}
      time-zone=${arguments_['time-zone'] || nothing}
      time-zone-label=${arguments_['time-zone-label'] || nothing}
      time-zone-name=${arguments_['time-zone-name'] || nothing}
      time-zones=${arguments_['time-zones'] || nothing}
      value=${arguments_.value || nothing}
      ?disabled=${arguments_.disabled}
      ?hide-label=${arguments_['hide-label']}
      ?readonly=${arguments_.readonly}
      ?required=${arguments_.required}
    >
      ${
        arguments_['slot="description"']
          ? html`<div slot="description">
              ${unsafeHTML(arguments_['slot="description"'])}
            </div>`
          : nothing
      }
    </slab-date-time-field>`;
  },
};

export default meta;

export const DateTimeField: StoryObj = {};

export const WithError: StoryObj = {
  args: {
    required: true,
  },
};
