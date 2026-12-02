import './draggable.js';
import './drop-zone.js';
import { html } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { withActions } from 'storybook/actions/decorator';
import type { Meta, StoryObj } from '@storybook/web-components';

const meta: Meta = {
  title: 'Draggable',
  decorators: [
    withActions,
    (story) =>
      html`<script type="ignore">
          import 'slab-elements/draggable.js';
          import 'slab-elements/drop-zone.js';
        </script>

        ${story()}`,
  ],
  parameters: {
    actions: {
      handles: ['dragstart', 'dragend'],
    },
    docs: {
      story: {
        autoplay: true,
      },
    },
  },
  args: {
    label: 'Pour footings',
    disabled: false,
    'slot="default"': '',
    'addEventListener(event, handler)': '',
    version: '',
  },
  argTypes: {
    label: {
      table: {
        type: { summary: 'string', detail: '// Names it.' },
      },
      type: { name: 'string', required: true },
    },
    disabled: {
      table: {
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    'handle-label': {
      table: {
        type: {
          summary: 'string',
          detail: '// Names the handle. "Drag" and `label` when unset.',
        },
      },
    },
    'instructions-label': {
      table: {
        type: {
          summary: 'string',
          detail:
            '// Describes the handle to screenreaders. "Press Space to pick it up…" when unset.',
        },
      },
    },
    'slot="default"': {
      control: false,
      table: {
        type: { summary: 'Element | string', detail: '// Its content.' },
      },
      type: { name: 'function', required: true },
    },
    'addEventListener(event, handler)': {
      control: false,
      table: {
        type: {
          summary: 'method',
          detail:
            '(event: "dragstart" | "dragend", handler: (event: DragEvent) => void): void',
        },
      },
      type: { name: 'function' },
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
    return html`<div style="display: flex; gap: 1rem">
      <slab-drop-zone label="To do" style="flex: 1; min-block-size: 8rem">
        <slab-draggable
          handle-label=${ifDefined(arguments_['handle-label'])}
          instructions-label=${ifDefined(arguments_['instructions-label'])}
          label=${arguments_.label}
          ?disabled=${arguments_.disabled}
        >
          <span slot="handle">⠿</span>
          ${arguments_.label}
        </slab-draggable>
      </slab-drop-zone>
      <slab-drop-zone
        label="Done"
        style="flex: 1; min-block-size: 8rem"
        @drop=${(event: DragEvent) => {
          const draggable = document.querySelector('slab-draggable');

          if (draggable && event.currentTarget instanceof Element) {
            event.currentTarget.append(draggable);
          }
        }}
      ></slab-drop-zone>
    </div>`;
  },
};

export default meta;

export const Draggable: StoryObj = {};
