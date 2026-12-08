import './timer.js';
import { html, nothing } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components';

const meta: Meta = {
  title: 'Timer',
  decorators: [
    (story) =>
      html`<script type="ignore">
          import 'slab-elements/timer.js';
        </script>

        ${story()}`,
  ],
  args: {
    autoplay: true,
    countdown: false,
    duration: '',
    'format-options': '',
    version: '',
  },
  argTypes: {
    duration: {
      table: {
        type: {
          summary: 'number',
          detail:
            '// Seconds. It counts up for as long as it plays when unset.',
        },
      },
    },
    'format-options': {
      table: {
        type: {
          summary: 'Intl.DurationFormatOptions',
          detail:
            '// As JSON. `{ "style": "digital", "hoursDisplay": "auto" }` when unset.',
        },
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
    return html`<slab-timer
      ?autoplay=${arguments_.autoplay}
      ?countdown=${arguments_.countdown}
      duration=${arguments_.duration || nothing}
      format-options=${arguments_['format-options'] || nothing}
    ></slab-timer>`;
  },
};

export default meta;

export const Timer: StoryObj = {};
