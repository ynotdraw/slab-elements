import { html, nothing } from 'lit';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import { withActions } from 'storybook/actions/decorator';
import type { Meta, StoryObj } from '@storybook/web-components';
import './signature-pad.js';

const meta: Meta = {
  title: 'Signature Pad',
  decorators: [
    withActions,
    (story) =>
      html`<form action="/">
        <script type="ignore">
          import 'slab-elements/signature-pad.js';
        </script>

        <style>
          slab-signature-pad::part(pad) {
            block-size: 10rem;
            border: 1px solid;
            max-inline-size: 30rem;
          }
        </style>

        ${story()}
      </form>`,
  ],
  parameters: {
    actions: {
      handles: ['change', 'input'],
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
    'checkValidity()': '',
    'clear()': '',
    'clear-label': '',
    disabled: false,
    'empty-label': '',
    'hide-label': false,
    name: '',
    readonly: false,
    'reportValidity()': '',
    required: false,
    'signed-label': '',
    'slot="description"': '',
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
            '(event: "change" | "input", handler: (event: Event) => void): void',
        },
      },
    },
    'checkValidity()': {
      control: false,
      table: { type: { summary: 'method', detail: '(): boolean' } },
    },
    'clear()': {
      control: false,
      table: { type: { summary: 'method', detail: '(): void' } },
    },
    'clear-label': {
      table: {
        type: {
          summary: 'string',
          detail: '// The Clear button\'s name. "Clear signature" when unset.',
        },
      },
    },
    disabled: {
      table: {
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    'empty-label': {
      table: {
        type: {
          summary: 'string',
          detail: '// Read while nothing\'s drawn. "Empty" when unset.',
        },
      },
    },
    'hide-label': {
      table: {
        defaultValue: { summary: 'false' },
        type: {
          summary: 'boolean',
          detail:
            '// Hides the label visually. It still names it for screenreaders.',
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
        type: { summary: 'boolean' },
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
    'signed-label': {
      table: {
        type: {
          summary: 'string',
          detail: '// Read once something\'s drawn. "Signed" when unset.',
        },
      },
    },
    'slot="description"': {
      table: { type: { summary: 'Element | string' } },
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
    return html`<slab-signature-pad
      label=${arguments_.label || nothing}
      clear-label=${arguments_['clear-label'] || nothing}
      empty-label=${arguments_['empty-label'] || nothing}
      name=${arguments_.name || nothing}
      signed-label=${arguments_['signed-label'] || nothing}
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
    </slab-signature-pad>`;
  },
};

export default meta;

export const SignaturePad: StoryObj = {};
