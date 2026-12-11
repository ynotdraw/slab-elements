import './image-compare.js';
import { html } from 'lit';
import { withActions } from 'storybook/actions/decorator';
import type { Meta, StoryObj } from '@storybook/web-components';

const meta: Meta = {
  title: 'Image Compare',
  decorators: [
    withActions,
    (story) =>
      html`<script type="ignore">
          import 'slab-elements/image-compare.js';
        </script>

        ${story()}`,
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
    label: 'Divider',
    'slot="before"': '',
    'slot="after"': '',
    'slot="handle"': '',
    'addEventListener(event, handler)': '',
    disabled: false,
    orientation: 'vertical',
    step: 5,
    value: 50,
    version: '',
  },
  argTypes: {
    label: {
      table: {
        defaultValue: { summary: '"Divider"' },
        type: {
          summary: 'string',
          detail: "// Names the divider's slider for screenreaders",
        },
      },
    },
    'slot="before"': {
      control: false,
      table: {
        type: {
          summary: 'Element',
          detail: "// What it looks like before, on the divider's start side",
        },
      },
      type: { name: 'function', required: true },
    },
    'slot="after"': {
      control: false,
      table: {
        type: {
          summary: 'Element',
          detail: "// What it looks like after, on the divider's end side",
        },
      },
      type: { name: 'function', required: true },
    },
    'slot="handle"': {
      control: false,
      table: {
        type: { summary: 'Element', detail: '// An icon for the handle' },
      },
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
    disabled: {
      table: {
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    orientation: {
      control: { type: 'radio' },
      options: ['horizontal', 'vertical'],
      table: {
        defaultValue: { summary: '"vertical"' },
        type: {
          summary: '"horizontal" | "vertical"',
          detail:
            "// The divider's. A vertical one moves side to side, and a horizontal one up and down.",
        },
      },
    },
    step: {
      table: {
        defaultValue: { summary: '5' },
        type: {
          summary: 'number',
          detail:
            '// How far each arrow key moves the divider, as a percentage',
        },
      },
    },
    value: {
      table: {
        defaultValue: { summary: '50' },
        type: {
          summary: 'number',
          detail: '// Where the divider is, as a percentage',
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
    return html`<style>
        slab-image-compare::part(divider) {
          background-color: white;
          inline-size: 2px;
        }

        slab-image-compare[orientation='horizontal']::part(divider) {
          block-size: 2px;
          inline-size: auto;
        }
      </style>

      <slab-image-compare
        label=${arguments_.label}
        orientation=${arguments_.orientation}
        step=${arguments_.step}
        style="max-inline-size: 30rem"
        value=${arguments_.value}
        ?disabled=${arguments_.disabled}
      >
        <div
          slot="before"
          style="aspect-ratio: 16 / 9; background-color: #ddd; display: grid; place-items: center"
        >
          Before
        </div>
        <div
          slot="after"
          style="aspect-ratio: 16 / 9; background-color: #555; color: white; display: grid; place-items: center"
        >
          After
        </div>
      </slab-image-compare>`;
  },
};

export default meta;

export const ImageCompare: StoryObj = {};
