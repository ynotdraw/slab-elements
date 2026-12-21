import './message-log.js';
import { html } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import type { Meta, StoryObj } from '@storybook/web-components';

const meta: Meta = {
  title: 'Message Log',
  decorators: [
    (story) =>
      html`<script type="ignore">
          import 'slab-elements/message-log.js';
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
    busy: false,
    label: 'Chat with the site lead',
    'latest-label': undefined,
    'slot="default"': '',
    'slot="latest-icon"': '',
    version: '',
  },
  argTypes: {
    busy: {
      table: {
        defaultValue: { summary: 'false' },
        type: {
          summary: 'boolean',
          detail:
            "// A message is still arriving. A screenreader waits until it's unset to read it.",
        },
      },
    },
    label: {
      table: {
        type: { summary: 'string', detail: '// Names the log.' },
      },
      type: { name: 'string', required: true },
    },
    'latest-label': {
      control: 'text',
      table: {
        type: {
          summary: 'string',
          detail:
            '// The text of the button that scrolls to the newest message, and its name when an icon is slotted into `latest-icon`. "Jump to latest" in English when unset.',
        },
      },
    },
    'slot="default"': {
      control: false,
      table: {
        type: {
          summary: 'Element',
          detail: '// The messages, oldest first',
        },
      },
      type: { name: 'function', required: true },
    },
    'slot="latest-icon"': {
      control: false,
      table: {
        type: {
          summary: 'Element',
          detail:
            '// An icon to show in the button that scrolls to the newest message, in place of its text, such as an SVG. The button is still named by its latest-label.',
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
    return html`<slab-message-log
      label=${arguments_.label}
      latest-label=${ifDefined(arguments_['latest-label'])}
      style="block-size: 10rem"
      ?busy=${arguments_.busy}
    >
      <p>Morning. Is the north wall ready for the pour?</p>
      <p>Forms are braced, and the rebar passed inspection yesterday.</p>
      <p>Good. The first truck is booked for 7:00.</p>
      <p>I'll have the pump there by 6:30.</p>
      <p>Cover it tonight if it drops below 40 °F.</p>
      <p>Blankets are on site.</p>
    </slab-message-log>`;
  },
};

export default meta;

export const MessageLog: StoryObj = {};
