import './format-number.js';
import { html, nothing } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components';

const meta: Meta = {
  title: 'Format Number',
  decorators: [
    (story) =>
      html`<script type="ignore">
          import 'slab-elements/format-number.js';
        </script>

        ${story()}`,
  ],
  args: {
    'format-options': '{ "style": "currency", "currency": "USD" }',
    value: '1234.5',
    version: '',
  },
  argTypes: {
    'format-options': {
      table: {
        type: {
          summary: 'Intl.NumberFormatOptions',
          detail: '// As JSON',
        },
      },
    },
    value: {
      table: {
        defaultValue: { summary: '0' },
        type: { summary: 'number' },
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
    /* eslint-disable @typescript-eslint/prefer-nullish-coalescing */
    return html`<slab-format-number
      format-options=${arguments_['format-options'] || nothing}
      value=${arguments_.value || nothing}
    ></slab-format-number>`;
  },
};

export default meta;

export const FormatNumber: StoryObj = {};
