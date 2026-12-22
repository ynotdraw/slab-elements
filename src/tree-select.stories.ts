import './tree-select.js';
import './tree.item.js';
import { html } from 'lit';
import { withActions } from 'storybook/actions/decorator';
import type { Meta, StoryObj } from '@storybook/web-components';

const meta: Meta = {
  title: 'Tree Select',
  decorators: [
    withActions,
    (story) =>
      html`<script type="ignore">
          import 'slab-elements/tree-select.js';
          import 'slab-elements/tree.item.js';
        </script>

        ${story()}`,
  ],
  parameters: {
    actions: {
      handles: ['change', 'input', 'toggle'],
    },
    docs: {
      story: {
        autoplay: true,
      },
    },
  },
  args: {
    label: 'Label',
    'slot="default"': '',
    disabled: false,
    multiple: false,
    name: '',
    placeholder: 'Choose one',
    required: false,
    version: '',
  },
  argTypes: {
    label: {
      table: {
        type: {
          summary: 'string',
          detail:
            "// Names it. It's the accessible name, and the visible label where there is one.",
        },
      },
      type: { name: 'string', required: true },
    },
    'slot="default"': {
      control: false,
      table: {
        type: {
          summary: 'TreeItem',
          detail:
            '// Nest Tree Items for their children. Only Tree Items without children can be selected.',
        },
      },
      type: { name: 'function', required: true },
    },
    disabled: {
      table: {
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    multiple: {
      table: {
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    name: {
      table: {
        defaultValue: { summary: "''" },
        type: { summary: 'string' },
      },
    },
    placeholder: {
      table: {
        type: { summary: 'string' },
      },
    },
    required: {
      table: {
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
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
    return html`<slab-tree-select
      label=${arguments_.label}
      name=${arguments_.name}
      placeholder=${arguments_.placeholder}
      ?disabled=${arguments_.disabled}
      ?multiple=${arguments_.multiple}
      ?required=${arguments_.required}
    >
      <slab-tree-item>
        One
        <slab-tree-item>Two</slab-tree-item>
        <slab-tree-item>
          Three
          <slab-tree-item>Four</slab-tree-item>
        </slab-tree-item>
      </slab-tree-item>
      <slab-tree-item>Five</slab-tree-item>
    </slab-tree-select>`;
  },
};

export default meta;

export const TreeSelect: StoryObj = {};

export const Multiple: StoryObj = {
  args: { multiple: true },
};
