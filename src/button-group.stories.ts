import './button-group.js';
import './menu.js';
import './menu.item.js';
import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components';

const meta: Meta = {
  title: 'Button Group',
  decorators: [
    (story) =>
      html`<script type="ignore">
          import 'slab-elements/button-group.js';
        </script>

        ${story()}`,
  ],
  parameters: {
    docs: {
      story: {
        autoplay: true,
      },
    },
  },
  args: {
    label: 'Label',
    'slot="default"': '',
    orientation: 'horizontal',
    version: '',
  },
  argTypes: {
    label: {
      table: {
        type: {
          summary: 'string',
          detail: '// Names the group, saying what its buttons are for.',
        },
      },
      type: { name: 'string', required: true },
    },
    'slot="default"': {
      control: false,
      table: {
        type: {
          summary: 'Element',
          detail: '// The buttons, and any Menus they open.',
        },
      },
      type: { name: 'function', required: true },
    },
    orientation: {
      control: { type: 'radio' },
      options: ['horizontal', 'vertical'],
      table: {
        defaultValue: { summary: '"horizontal"' },
        type: {
          summary: '"horizontal" | "vertical"',
          detail:
            '// Which way the buttons run, for your styles to read. A group has no orientation in ARIA, so it changes nothing else.',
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
    return html`<slab-button-group
      label=${arguments_.label}
      orientation=${arguments_.orientation}
    >
      <button>One</button>
      <button>Two</button>
      <button>Three</button>
    </slab-button-group>`;
  },
};

export default meta;

export const ButtonGroup: StoryObj = {};

export const SplitButton: StoryObj = {
  render() {
    return html`<slab-button-group label="Save">
      <button>Save</button>

      <slab-menu align="end" label="More ways to save">
        <button aria-label="More ways to save" slot="anchor">▾</button>
        <slab-menu-item>Save as draft</slab-menu-item>
        <slab-menu-item>Save and close</slab-menu-item>
      </slab-menu>
    </slab-button-group>`;
  },
};
