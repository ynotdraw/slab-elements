import './qr-code.js';
import { html, nothing } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components';

const meta: Meta = {
  title: 'QR Code',
  decorators: [
    (story) =>
      html`<script type="ignore">
          import 'slab-elements/qr-code.js';
        </script>

        ${story()}`,
  ],
  args: {
    'error-correction': 'medium',
    label: '',
    'quiet-zone': 4,
    value: 'https://slab-elements.dev',
    version: '',
  },
  argTypes: {
    'error-correction': {
      control: 'select',
      options: ['low', 'medium', 'quartile', 'high'],
      table: {
        defaultValue: { summary: '"medium"' },
        type: { summary: '"low" | "medium" | "quartile" | "high"' },
      },
    },
    label: {
      table: {
        type: {
          summary: 'string',
          detail: '// "QR code: " and its value when unset.',
        },
      },
    },
    'quiet-zone': {
      table: {
        defaultValue: { summary: '4' },
        type: { summary: 'number' },
      },
    },
    value: {
      table: {
        type: { summary: 'string' },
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
    return html`<slab-qr-code
      error-correction=${arguments_['error-correction'] || nothing}
      label=${arguments_.label || nothing}
      quiet-zone=${arguments_['quiet-zone'] ?? nothing}
      style="display: block; inline-size: 12rem"
      value=${arguments_.value}
    ></slab-qr-code>`;
  },
};

export default meta;

export const QrCode: StoryObj = {};
