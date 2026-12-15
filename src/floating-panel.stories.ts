import './floating-panel.js';
import { html } from 'lit';
import { withActions } from 'storybook/actions/decorator';
import type { Meta, StoryObj } from '@storybook/web-components';

const meta: Meta = {
  title: 'Floating Panel',
  decorators: [
    withActions,
    (story) =>
      html`<script type="ignore">
          import 'slab-elements/floating-panel.js';
        </script>

        ${story()}`,
  ],
  parameters: {
    actions: {
      handles: ['close', 'positionchange', 'sizechange', 'toggle'],
    },
  },
  args: {
    label: 'Notes',
    open: true,
    version: '',
  },
  argTypes: {
    label: {
      table: {
        type: { summary: 'string' },
      },
    },
    open: {
      table: {
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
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
    return html`<slab-floating-panel
      label=${arguments_.label}
      ?open=${arguments_.open}
    >
      Content

      <form method="dialog">
        <button>Close</button>
      </form>
    </slab-floating-panel>`;
  },
};

export default meta;

export const FloatingPanel: StoryObj = {};
