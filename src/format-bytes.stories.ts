import './format-bytes.js';
import { html, nothing } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components';

const meta: Meta = {
  title: 'Format Bytes',
  decorators: [
    (story) =>
      html`<script type="ignore">
          import 'slab-elements/format-bytes.js';
        </script>

        ${story()}`,
  ],
  args: {
    'format-options': '',
    unit: 'byte',
    'unit-display': 'short',
    value: '1482300',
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
    unit: {
      control: 'select',
      options: ['byte', 'bit'],
      table: {
        defaultValue: { summary: 'byte' },
        type: { summary: "'bit' | 'byte'" },
      },
    },
    'unit-display': {
      control: 'select',
      options: ['short', 'long', 'narrow'],
      table: {
        defaultValue: { summary: 'short' },
        type: { summary: "'long' | 'narrow' | 'short'" },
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
    return html`<slab-format-bytes
      format-options=${arguments_['format-options'] || nothing}
      unit=${arguments_.unit || nothing}
      unit-display=${arguments_['unit-display'] || nothing}
      value=${arguments_.value || nothing}
    ></slab-format-bytes>`;
  },
};

export default meta;

export const FormatBytes: StoryObj = {};
