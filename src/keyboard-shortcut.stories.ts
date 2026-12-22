import './keyboard-shortcut.js';
import { html } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import type { Meta, StoryObj } from '@storybook/web-components';

const meta: Meta = {
  title: 'Keyboard Shortcut',
  decorators: [
    (story) =>
      html`<script type="ignore">
          import 'slab-elements/keyboard-shortcut.js';
        </script>

        ${story()}`,
  ],
  args: {
    disabled: false,
    for: '',
    keys: 'Mod+S',
    'slot="default"': '',
    version: '',
  },
  argTypes: {
    'slot="default"': {
      table: {
        type: { summary: 'Element | string' },
      },
    },
    disabled: {
      table: {
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    for: {
      table: {
        type: { summary: 'string' },
      },
    },
    keys: {
      table: {
        defaultValue: { summary: '""' },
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
    return html`<button type="button">
      Save
      <slab-keyboard-shortcut
        ?disabled=${arguments_.disabled}
        for=${ifDefined(arguments_.for ? String(arguments_.for) : undefined)}
        keys=${arguments_.keys}
        >${arguments_['slot="default"']}</slab-keyboard-shortcut
      >
    </button>`;
  },
};

export default meta;

export const KeyboardShortcut: StoryObj = {};
